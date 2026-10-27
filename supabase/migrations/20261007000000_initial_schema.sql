-- Migration: 20261007000000_initial_schema.sql
-- Description: Core schema, security policies, and server-authoritative RPCs for StudyRush

-- Enable UUID extension if not present
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. TABLES & CONSTRAINTS
-- ============================================================================

-- Tournaments Table
CREATE TABLE IF NOT EXISTS public.tournaments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(6) UNIQUE NOT NULL CHECK (code ~ '^[A-Z0-9]{6}$'),
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 100),
  host_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'lobby', 'active', 'completed')),
  current_question_position INTEGER DEFAULT 0 CHECK (current_question_position >= 0),
  current_question_starts_at TIMESTAMPTZ,
  current_question_ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Index for room code lookup
CREATE INDEX IF NOT EXISTS idx_tournaments_code ON public.tournaments(code);

-- Players Table
CREATE TABLE IF NOT EXISTS public.players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  nickname TEXT NOT NULL CHECK (char_length(trim(nickname)) BETWEEN 1 AND 25),
  score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0),
  is_host BOOLEAN NOT NULL DEFAULT false,
  joined_at TIMESTAMPTZ DEFAULT now(),
  last_seen_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uk_tournament_user UNIQUE(tournament_id, user_id)
);

-- Unique index to prevent duplicate case-insensitive nicknames in a tournament
CREATE UNIQUE INDEX IF NOT EXISTS idx_players_unique_nickname 
  ON public.players(tournament_id, lower(trim(nickname)));

-- Questions Table (Public readable question details)
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position >= 1),
  question_text TEXT NOT NULL CHECK (char_length(trim(question_text)) > 0),
  options JSONB NOT NULL CHECK (jsonb_typeof(options) = 'array' AND jsonb_array_length(options) = 4),
  created_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uk_tournament_position UNIQUE(tournament_id, position)
);

-- Question Secrets Table (Restricted correct answer storage)
CREATE TABLE IF NOT EXISTS public.question_secrets (
  question_id UUID PRIMARY KEY REFERENCES public.questions(id) ON DELETE CASCADE,
  correct_option_index INTEGER NOT NULL CHECK (correct_option_index BETWEEN 0 AND 3)
);

-- Player Answers Table
CREATE TABLE IF NOT EXISTS public.player_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  selected_option_index INTEGER NOT NULL CHECK (selected_option_index BETWEEN 0 AND 3),
  submitted_at TIMESTAMPTZ DEFAULT now(),
  is_correct BOOLEAN NOT NULL,
  points_awarded INTEGER NOT NULL DEFAULT 0 CHECK (points_awarded >= 0),
  CONSTRAINT uk_question_player UNIQUE(question_id, player_id)
);

-- ============================================================================
-- 2. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_answers ENABLE ROW LEVEL SECURITY;

-- Tournaments Policies
CREATE POLICY "Allow authenticated players & hosts to read tournaments"
  ON public.tournaments FOR SELECT
  TO authenticated
  USING (
    host_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.players p 
      WHERE p.tournament_id = tournaments.id AND p.user_id = auth.uid()
    ) OR
    status IN ('lobby', 'active')
  );

-- No direct client INSERT/UPDATE/DELETE on tournaments (RPC only)

-- Players Policies
CREATE POLICY "Allow tournament participants to view players in their tournament"
  ON public.players FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.players p2
      WHERE p2.tournament_id = players.tournament_id AND p2.user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM public.tournaments t
      WHERE t.id = players.tournament_id AND t.host_id = auth.uid()
    )
  );

-- No direct client INSERT/UPDATE/DELETE on players (RPC only)

-- Questions Policies
CREATE POLICY "Allow tournament participants to view questions"
  ON public.questions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.players p 
      WHERE p.tournament_id = questions.tournament_id AND p.user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM public.tournaments t
      WHERE t.id = questions.tournament_id AND t.host_id = auth.uid()
    )
  );

-- No direct client INSERT/UPDATE/DELETE on questions (RPC only)

-- Question Secrets Policies: NO PERMISSIONS GRANTED TO CLIENT ROLES!
-- Strictly accessible via SECURITY DEFINER functions.

-- Player Answers Policies
CREATE POLICY "Allow players to read their own answers or tournament participants to read revealed answers"
  ON public.player_answers FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.players p 
      WHERE p.id = player_answers.player_id AND p.user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM public.tournaments t 
      WHERE t.id = player_answers.tournament_id AND (t.host_id = auth.uid() OR t.status = 'completed')
    )
  );

-- No direct client INSERT/UPDATE/DELETE on player_answers (RPC only)

-- ============================================================================
-- 3. HELPER UTILITIES & SECURE RPC FUNCTIONS
-- ============================================================================

-- Function to generate a random 6-character uppercase room code
CREATE OR REPLACE FUNCTION public.generate_tournament_code()
RETURNS TEXT
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- Exclude ambiguous chars O,0,I,1
  result TEXT := '';
  i INTEGER := 0;
BEGIN
  FOR i IN 1..6 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$;

-- Create Tournament RPC
CREATE OR REPLACE FUNCTION public.create_tournament(
  p_name TEXT,
  p_host_nickname TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_code TEXT;
  v_tournament_id UUID;
  v_player_id UUID;
  v_attempts INTEGER := 0;
  v_trimmed_name TEXT;
  v_trimmed_nickname TEXT;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to create a tournament.';
  END IF;

  v_trimmed_name := trim(p_name);
  v_trimmed_nickname := trim(p_host_nickname);

  IF char_length(v_trimmed_name) NOT BETWEEN 1 AND 100 THEN
    RAISE EXCEPTION 'Tournament name must be between 1 and 100 characters.';
  END IF;

  IF char_length(v_trimmed_nickname) NOT BETWEEN 1 AND 25 THEN
    RAISE EXCEPTION 'Host nickname must be between 1 and 25 characters.';
  END IF;

  -- Generate unique room code
  LOOP
    v_code := public.generate_tournament_code();
    BEGIN
      INSERT INTO public.tournaments (code, name, host_id, status)
      VALUES (v_code, v_trimmed_name, v_user_id, 'lobby')
      RETURNING id INTO v_tournament_id;
      EXIT; -- Exit loop if insert succeeded
    EXCEPTION WHEN unique_violation THEN
      v_attempts := v_attempts + 1;
      IF v_attempts > 10 THEN
        RAISE EXCEPTION 'Failed to generate unique room code. Please try again.';
      END IF;
    END;
  END LOOP;

  -- Create host player entry
  INSERT INTO public.players (tournament_id, user_id, nickname, is_host, score)
  VALUES (v_tournament_id, v_user_id, v_trimmed_nickname, true, 0)
  RETURNING id INTO v_player_id;

  RETURN jsonb_build_object(
    'tournament_id', v_tournament_id,
    'code', v_code,
    'player_id', v_player_id
  );
END;
$$;

-- Join Tournament RPC
CREATE OR REPLACE FUNCTION public.join_tournament(
  p_code TEXT,
  p_nickname TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_tournament RECORD;
  v_player_id UUID;
  v_count INTEGER;
  v_trimmed_code TEXT;
  v_trimmed_nickname TEXT;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to join a tournament.';
  END IF;

  v_trimmed_code := upper(trim(p_code));
  v_trimmed_nickname := trim(p_nickname);

  IF char_length(v_trimmed_nickname) NOT BETWEEN 1 AND 25 THEN
    RAISE EXCEPTION 'Nickname must be between 1 and 25 characters.';
  END IF;

  -- Find tournament
  SELECT * INTO v_tournament 
  FROM public.tournaments 
  WHERE code = v_trimmed_code;

  IF v_tournament IS NULL THEN
    RAISE EXCEPTION 'Tournament with code % not found.', v_trimmed_code;
  END IF;

  IF v_tournament.status NOT IN ('lobby', 'active') THEN
    RAISE EXCEPTION 'Tournament is not open for joining.';
  END IF;

  -- Check if user is already in tournament
  SELECT id INTO v_player_id 
  FROM public.players 
  WHERE tournament_id = v_tournament.id AND user_id = v_user_id;

  IF v_player_id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'tournament_id', v_tournament.id,
      'code', v_tournament.code,
      'player_id', v_player_id,
      'reconnected', true
    );
  END IF;

  -- Check player limit (max 10 players)
  SELECT count(*) INTO v_count 
  FROM public.players 
  WHERE tournament_id = v_tournament.id;

  IF v_count >= 10 THEN
    RAISE EXCEPTION 'Tournament is full (maximum 10 players).';
  END IF;

  -- Insert new player securely
  INSERT INTO public.players (tournament_id, user_id, nickname, is_host, score)
  VALUES (
    v_tournament.id,
    v_user_id,
    v_trimmed_nickname,
    (v_user_id = v_tournament.host_id),
    0
  )
  RETURNING id INTO v_player_id;

  RETURN jsonb_build_object(
    'tournament_id', v_tournament.id,
    'code', v_tournament.code,
    'player_id', v_player_id,
    'reconnected', false
  );
END;
$$;

-- Submit Player Answer RPC
CREATE OR REPLACE FUNCTION public.submit_player_answer(
  p_tournament_id UUID,
  p_question_id UUID,
  p_selected_option_index INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_player RECORD;
  v_tournament RECORD;
  v_question RECORD;
  v_correct_option INTEGER;
  v_is_correct BOOLEAN;
  v_points INTEGER := 0;
  v_answer_id UUID;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to submit an answer.';
  END IF;

  -- Validate option range
  IF p_selected_option_index NOT BETWEEN 0 AND 3 THEN
    RAISE EXCEPTION 'Invalid option index. Must be between 0 and 3.';
  END IF;

  -- Verify user is a player in this tournament
  SELECT * INTO v_player 
  FROM public.players 
  WHERE tournament_id = p_tournament_id AND user_id = v_user_id;

  IF v_player IS NULL THEN
    RAISE EXCEPTION 'Player does not belong to this tournament.';
  END IF;

  -- Verify tournament status
  SELECT * INTO v_tournament 
  FROM public.tournaments 
  WHERE id = p_tournament_id;

  IF v_tournament IS NULL OR v_tournament.status != 'active' THEN
    RAISE EXCEPTION 'Tournament is not currently active.';
  END IF;

  -- Verify question belongs to tournament and matches current_question_position
  SELECT * INTO v_question 
  FROM public.questions 
  WHERE id = p_question_id AND tournament_id = p_tournament_id;

  IF v_question IS NULL OR v_question.position != v_tournament.current_question_position THEN
    RAISE EXCEPTION 'Question is not the active question for this tournament.';
  END IF;

  -- Check if player already submitted an answer for this question
  IF EXISTS (
    SELECT 1 FROM public.player_answers 
    WHERE question_id = p_question_id AND player_id = v_player.id
  ) THEN
    RAISE EXCEPTION 'Answer has already been submitted for this question.';
  END IF;

  -- Check question timing (with 2-second grace period for network latency)
  IF v_tournament.current_question_ends_at IS NOT NULL AND now() > (v_tournament.current_question_ends_at + interval '2 seconds') THEN
    RAISE EXCEPTION 'Time expired for this question.';
  END IF;

  -- Retrieve correct answer securely from question_secrets
  SELECT correct_option_index INTO v_correct_option 
  FROM public.question_secrets 
  WHERE question_id = p_question_id;

  IF v_correct_option IS NULL THEN
    RAISE EXCEPTION 'Question configuration error.';
  END IF;

  v_is_correct := (p_selected_option_index = v_correct_option);

  IF v_is_correct THEN
    v_points := 100;
  END IF;

  -- Insert player answer securely
  INSERT INTO public.player_answers (
    tournament_id,
    question_id,
    player_id,
    selected_option_index,
    is_correct,
    points_awarded
  )
  VALUES (
    p_tournament_id,
    p_question_id,
    v_player.id,
    p_selected_option_index,
    v_is_correct,
    v_points
  )
  RETURNING id INTO v_answer_id;

  -- Update player score if correct
  IF v_is_correct THEN
    UPDATE public.players 
    SET score = score + v_points, last_seen_at = now() 
    WHERE id = v_player.id;
  END IF;

  RETURN jsonb_build_object(
    'answer_id', v_answer_id,
    'submitted', true,
    'is_correct', v_is_correct
  );
END;
$$;
