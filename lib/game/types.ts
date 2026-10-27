import { TournamentStatus } from '../types/database';

export type GameState = 'lobby' | 'active_question' | 'question_reveal' | 'completed';

export interface Tournament {
  id: string;
  code: string;
  name: string;
  host_id: string;
  status: TournamentStatus;
  current_question_position: number;
  current_question_starts_at: string | null;
  current_question_ends_at: string | null;
  created_at: string;
}

export interface Player {
  id: string;
  tournament_id: string;
  user_id: string;
  nickname: string;
  score: number;
  is_host: boolean;
  joined_at: string;
  last_seen_at: string;
}

export interface PublicQuestion {
  id: string;
  tournament_id: string;
  position: number;
  question_text: string;
  options: [string, string, string, string];
}

export interface PlayerAnswerRecord {
  id: string;
  tournament_id: string;
  question_id: string;
  player_id: string;
  selected_option_index: number;
  submitted_at: string;
  is_correct: boolean;
  points_awarded: number;
}

export interface LeaderboardEntry {
  playerId: string;
  nickname: string;
  score: number;
  isHost: boolean;
  lastRoundPoints: number;
  isCorrect: boolean | null;
}

export interface ITournamentEngine {
  createTournament(name: string, hostNickname: string): Promise<{ tournamentId: string; code: string; playerId: string }>;
  joinTournament(code: string, nickname: string): Promise<{ tournamentId: string; code: string; playerId: string; reconnected: boolean }>;
  startTournament(tournamentId: string): Promise<{ success: boolean }>;
  submitAnswer(tournamentId: string, questionId: string, selectedOptionIndex: number): Promise<{ answerId: string; submitted: boolean; is_correct: boolean; points_awarded: number }>;
  advanceQuestion(tournamentId: string): Promise<{ success: boolean; status: TournamentStatus; current_question_position: number }>;
}
