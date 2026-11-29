export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type TournamentStatus = 'draft' | 'lobby' | 'active' | 'completed';

export interface Database {
  public: {
    Tables: {
      tournaments: {
        Row: {
          id: string;
          code: string;
          name: string;
          host_id: string;
          status: TournamentStatus;
          current_question_position: number;
          current_question_starts_at: string | null;
          current_question_ends_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          name: string;
          host_id: string;
          status?: TournamentStatus;
          current_question_position?: number;
          current_question_starts_at?: string | null;
          current_question_ends_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          name?: string;
          host_id?: string;
          status?: TournamentStatus;
          current_question_position?: number;
          current_question_starts_at?: string | null;
          current_question_ends_at?: string | null;
          updated_at?: string;
        };
      };
      players: {
        Row: {
          id: string;
          tournament_id: string;
          user_id: string;
          nickname: string;
          score: number;
          is_host: boolean;
          joined_at: string;
          last_seen_at: string;
        };
        Insert: {
          id?: string;
          tournament_id: string;
          user_id: string;
          nickname: string;
          score?: number;
          is_host?: boolean;
          joined_at?: string;
          last_seen_at?: string;
        };
        Update: {
          nickname?: string;
          last_seen_at?: string;
        };
      };
      questions: {
        Row: {
          id: string;
          tournament_id: string;
          position: number;
          question_text: string;
          options: string[];
          created_at: string;
        };
        Insert: {
          id?: string;
          tournament_id: string;
          position: number;
          question_text: string;
          options: string[];
          created_at?: string;
        };
        Update: {
          position?: number;
          question_text?: string;
          options?: string[];
        };
      };
      question_secrets: {
        Row: {
          question_id: string;
          correct_option_index: number;
        };
        Insert: {
          question_id: string;
          correct_option_index: number;
        };
        Update: {
          correct_option_index?: number;
        };
      };
      player_answers: {
        Row: {
          id: string;
          tournament_id: string;
          question_id: string;
          player_id: string;
          selected_option_index: number;
          submitted_at: string;
          is_correct: boolean;
          points_awarded: number;
        };
        Insert: {
          id?: string;
          tournament_id: string;
          question_id: string;
          player_id: string;
          selected_option_index: number;
          submitted_at?: string;
          is_correct: boolean;
          points_awarded?: number;
        };
        Update: Record<string, never>;
      };
      user_wallets: {
        Row: {
          id: string;
          user_id: string;
          coin_balance: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          coin_balance?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          coin_balance?: number;
          updated_at?: string;
        };
      };
      coin_transactions: {
        Row: {
          id: string;
          user_id: string;
          kind: 'bonus' | 'purchase' | 'spent' | 'refund';
          reason: string;
          amount: number;
          balance_after: number;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          kind: 'bonus' | 'purchase' | 'spent' | 'refund';
          reason: string;
          amount: number;
          balance_after: number;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          reason?: string;
          amount?: number;
          balance_after?: number;
          metadata?: Json;
        };
      };
    };
    Functions: {
      create_tournament: {
        Args: { p_name: string; p_host_nickname: string };
        Returns: { tournament_id: string; code: string; player_id: string };
      };
      join_tournament: {
        Args: { p_code: string; p_nickname: string };
        Returns: { tournament_id: string; code: string; player_id: string; reconnected: boolean };
      };
      start_tournament: {
        Args: { p_tournament_id: string };
        Returns: { success: boolean };
      };
      submit_player_answer: {
        Args: { p_tournament_id: string; p_question_id: string; p_selected_option_index: number };
        Returns: { answer_id: string; submitted: boolean; is_correct: boolean; points_awarded: number };
      };
      advance_tournament_question: {
        Args: { p_tournament_id: string };
        Returns: { success: boolean; status: TournamentStatus; current_question_position: number };
      };
      ensure_user_wallet: {
        Args: Record<PropertyKey, never>;
        Returns: { balance: number };
      };
      get_user_coin_balance: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      coin_purchase_credit_ready: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      credit_verified_coin_pack: {
        Args: { p_user_id: string; p_pack_key: string; p_reference: string; p_amount_kobo: number };
        Returns: { balance: number; already_processed: boolean };
      };
      deduct_coins: {
        Args: { p_amount: number; p_reason: string };
        Returns: { balance: number };
      };
    };
  };
}
