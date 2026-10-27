// Clean implementation of game actions (see analysis for full content)
'use server';

import { createClient } from '@/lib/supabase/server';
import { ITournamentEngine } from './types';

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

  const result = data as { success: boolean; status: any; current_question_position: number };

  return {
    success: result.success,
    status: result.status,
    current_question_position: result.current_question_position,
  };
};


// ----- New Stage 3 PDF & Gemini actions -----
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
export const getSignedUploadUrlAction = async (tournamentId: string, originalFileName: string, fileSize?: number) => {
  const supabase = await createClient();
  const path = `tournament_materials/${tournamentId}/${Date.now()}_${originalFileName}`;
  const { data, error } = await supabase.storage.from('study-materials').createSignedUploadUrl(path);
  if (error) {
    console.error('Failed to create signed upload URL:', error);
    throw new Error(error.message || 'Unable to obtain signed upload URL.');
  }
  const { error: insertErr } = await supabase.from('tournament_materials').upsert({
    tournament_id: tournamentId,
    storage_path: path,
    original_filename: originalFileName,
    file_size: fileSize ?? 0,
    mime_type: 'application/pdf',
    generation_status: 'uploaded',
  });
  if (insertErr) {
    console.error('Failed to insert tournament_materials record:', insertErr);
    throw new Error(insertErr.message || 'Failed to record tournament material.');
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
  const { data: fileBlob, error: dlErr } = await supabase.storage.from('study-materials').download(material.storage_path);
  if (dlErr || !fileBlob) {
    console.error('Failed to download PDF from storage:', dlErr);
    throw new Error('Unable to retrieve uploaded PDF.');
  }
  const arrayBuffer = await fileBlob.arrayBuffer();
  const pdfBuffer = Buffer.from(arrayBuffer);
  await supabase.from('tournament_materials').update({ generation_status: 'processing' }).eq('tournament_id', tournamentId);
  try {
    const { generateQuestionsFromPdfBuffer } = await import('@/lib/gemini/generateQuestions');
    const questions = await generateQuestionsFromPdfBuffer(pdfBuffer, material.storage_path);
    const questionInserts = questions.map((q, idx) => ({
      tournament_id: tournamentId,
      question_text: q.question_text,
      options: q.options,
      position: idx + 1,
    }));
    const { data: insertedQuestions, error: insertQErr } = await supabase.from('questions').insert(questionInserts).select('id, correct_option_index');
    if (insertQErr) {
      console.error('Failed to insert questions:', insertQErr);
      throw new Error('Database insertion error for questions.');
    }
    const secretInserts = (insertedQuestions as any[]).map((q) => ({
      question_id: q.id,
      correct_option_index: q.correct_option_index,
    }));
    if (secretInserts.length) {
      const { error: secretErr } = await supabase.from('question_secrets').insert(secretInserts);
      if (secretErr) {
        console.warn('Failed to insert question secrets:', secretErr);
      }
    }
    await supabase.from('tournament_materials').update({ generation_status: 'ready' }).eq('tournament_id', tournamentId);
    return { success: true, count: questions.length };
  } catch (genErr: any) {
    console.error('Question generation failed:', genErr);
    await supabase.from('tournament_materials').update({ generation_status: 'failed', error_message: genErr.message }).eq('tournament_id', tournamentId);
    throw new Error('Failed to generate questions: ' + genErr.message);
  }
};
