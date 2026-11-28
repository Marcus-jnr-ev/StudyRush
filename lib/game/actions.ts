'use server';

import { createClient } from '@/lib/supabase/server';
import { TournamentStatus } from '../types/database';
import { ITournamentEngine } from './types';

function getErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

function sanitizePdfFileName(fileName: string): string {
  const baseName = fileName.split(/[/\\]/).pop() || 'study-material.pdf';
  const cleaned = baseName.replace(/[^a-zA-Z0-9._-]/g, '_');
  return cleaned.length > 0 ? cleaned.slice(0, 120) : 'study-material.pdf';
}

export const createTournamentAction: ITournamentEngine['createTournament'] = async (name, hostNickname) => {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('create_tournament', {
    p_name: name,
    p_host_nickname: hostNickname,
  });

  if (error) {
    console.error('Failed to create tournament:', error);
    throw new Error(error.message || 'Failed to create tournament.');
  }

  const result = data as { tournament_id: string; code: string; player_id: string };

  return {
    tournamentId: result.tournament_id,
    code: result.code,
    playerId: result.player_id,
  };
};

export const joinTournamentAction: ITournamentEngine['joinTournament'] = async (code, nickname) => {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('join_tournament', {
    p_code: code.toUpperCase(),
    p_nickname: nickname,
  });

  if (error) {
    console.error('Failed to join tournament:', error);
    throw new Error(error.message || 'Failed to join tournament.');
  }

  const result = data as { tournament_id: string; code: string; player_id: string; reconnected: boolean };

  return {
    tournamentId: result.tournament_id,
    code: result.code,
    playerId: result.player_id,
    reconnected: result.reconnected,
  };
};

export const startTournamentAction: ITournamentEngine['startTournament'] = async (tournamentId) => {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('start_tournament', {
    p_tournament_id: tournamentId,
  });

  if (error) {
    console.error('Failed to start tournament:', error);
    throw new Error(error.message || 'Failed to start tournament.');
  }

  return data as { success: boolean };
};

export const submitAnswerAction: ITournamentEngine['submitAnswer'] = async (tournamentId, questionId, selectedOptionIndex) => {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('submit_player_answer', {
    p_tournament_id: tournamentId,
    p_question_id: questionId,
    p_selected_option_index: selectedOptionIndex,
  });

  if (error) {
    console.error('Failed to submit answer:', error);
    throw new Error(error.message || 'Failed to submit answer.');
  }

  const result = data as { answer_id: string; submitted: boolean; is_correct: boolean; points_awarded: number };

  return {
    answerId: result.answer_id,
    submitted: result.submitted,
    is_correct: result.is_correct,
    points_awarded: result.points_awarded,
  };
};

export const advanceQuestionAction: ITournamentEngine['advanceQuestion'] = async (tournamentId) => {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('advance_tournament_question', {
    p_tournament_id: tournamentId,
  });

  if (error) {
    console.error('Failed to advance question:', error);
    throw new Error(error.message || 'Failed to advance question.');
  }

  const result = data as { success: boolean; status: TournamentStatus; current_question_position: number };

  return {
    success: result.success,
    status: result.status,
    current_question_position: result.current_question_position,
  };
};

/** Creates a tournament shell (without seeded questions) and returns its IDs. */
export const createTournamentShellAction = async (name: string, hostNickname: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('create_tournament_shell', {
    p_name: name,
    p_host_nickname: hostNickname,
  });
  if (error) {
    console.error('Failed to create tournament shell:', error);
    throw new Error(error.message || 'Failed to create tournament shell.');
  }
  const result = data as { tournament_id: string; code: string; player_id: string };
  return {
    tournamentId: result.tournament_id,
    code: result.code,
    playerId: result.player_id,
  };
};

/** Generates a signed upload URL for a PDF file belonging to a tournament. */
export const getSignedUploadUrlAction = async (
  tournamentId: string,
  originalFileName: string,
  fileSize: number
) => {
  const supabase = await createClient();
  const safeFileName = sanitizePdfFileName(originalFileName);
  const path = `tournament_materials/${tournamentId}/${Date.now()}_${safeFileName}`;

  const { data, error } = await supabase.storage
    .from('study-materials')
    .createSignedUploadUrl(path);

  if (error || !data) {
    console.error('Failed to create signed upload URL:', error);
    throw new Error(error?.message || 'Unable to obtain signed upload URL.');
  }

  const { error: registerErr } = await supabase.rpc('register_tournament_material', {
    p_tournament_id: tournamentId,
    p_storage_path: path,
    p_original_filename: safeFileName,
    p_file_size: fileSize,
  });

  if (registerErr) {
    console.error('Failed to register tournament material:', registerErr);
    throw new Error(registerErr.message || 'Failed to record tournament material.');
  }

  return { signedUrl: data.signedUrl, path };
};

/** Starts the Gemini question generation pipeline for a given tournament. */
export const startQuestionGenerationAction = async (tournamentId: string) => {
  const supabase = await createClient();

  const { data: material, error: matErr } = await supabase
    .from('tournament_materials')
    .select('storage_path')
    .eq('tournament_id', tournamentId)
    .single();

  if (matErr || !material) {
    console.error('Material record not found for tournament:', matErr);
    throw new Error('Tournament material not found.');
  }

  const { data: fileBlob, error: dlErr } = await supabase.storage
    .from('study-materials')
    .download(material.storage_path);

  if (dlErr || !fileBlob) {
    console.error('Failed to download PDF from storage:', dlErr);
    throw new Error('Unable to retrieve uploaded PDF.');
  }

  const arrayBuffer = await fileBlob.arrayBuffer();
  const pdfBuffer = Buffer.from(arrayBuffer);

  const { error: processingErr } = await supabase.rpc('set_tournament_material_status', {
    p_tournament_id: tournamentId,
    p_generation_status: 'processing',
    p_error_message: null,
  });

  if (processingErr) {
    console.error('Failed to mark material as processing:', processingErr);
    throw new Error(processingErr.message || 'Unable to update generation status.');
  }

  try {
    const { generateQuestionsFromPdfBuffer } = await import('@/lib/gemini/generateQuestions');
    const questions = await generateQuestionsFromPdfBuffer(pdfBuffer, material.storage_path);

    const { data: insertedCount, error: replaceErr } = await supabase.rpc(
      'replace_generated_tournament_questions',
      {
        p_tournament_id: tournamentId,
        p_questions: questions,
      }
    );

    if (replaceErr) {
      console.error('Failed to save generated questions:', replaceErr);
      throw new Error(replaceErr.message || 'Database insertion error for questions.');
    }

    const { error: readyErr } = await supabase.rpc('set_tournament_material_status', {
      p_tournament_id: tournamentId,
      p_generation_status: 'ready',
      p_error_message: null,
    });

    if (readyErr) {
      console.warn('Failed to mark material as ready:', readyErr);
    }

    return { success: true, count: Number(insertedCount ?? questions.length) };
  } catch (genErr: unknown) {
    const message = getErrorMessage(genErr, 'Unknown generation error.');
    console.error('Question generation failed:', genErr);

    await supabase.rpc('set_tournament_material_status', {
      p_tournament_id: tournamentId,
      p_generation_status: 'failed',
      p_error_message: message,
    });

    throw new Error('Failed to generate questions: ' + message);
  }
};
