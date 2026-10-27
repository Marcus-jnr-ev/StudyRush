-- Migration: 20261007000001_game_engine.sql
-- Description: Fake question seeder, flat 100-pt scoring RPC, strict deadline check, auto-advance RPC

-- ============================================================================
-- 1. FAKE QUESTION SEEDER FUNCTION
-- ============================================================================

CREATE OR REPLACE FUNCTION public.seed_tournament_questions(
  p_tournament_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_q1_id UUID;
  v_q2_id UUID;
  v_q3_id UUID;
  v_q4_id UUID;
  v_q5_id UUID;
  v_q6_id UUID;
  v_q7_id UUID;
  v_q8_id UUID;
  v_q9_id UUID;
  v_q10_id UUID;
BEGIN
  -- Question 1
  INSERT INTO public.questions (tournament_id, position, question_text, options)
  VALUES (
    p_tournament_id, 1,
    'Which planet is known as the Red Planet?',
    '["Earth", "Mars", "Jupiter", "Venus"]'::jsonb
  ) RETURNING id INTO v_q1_id;
  INSERT INTO public.question_secrets (question_id, correct_option_index) VALUES (v_q1_id, 1);

  -- Question 2
  INSERT INTO public.questions (tournament_id, position, question_text, options)
  VALUES (
    p_tournament_id, 2,
    'What is the capital city of France?',
    '["Berlin", "Madrid", "Paris", "Rome"]'::jsonb
  ) RETURNING id INTO v_q2_id;
  INSERT INTO public.question_secrets (question_id, correct_option_index) VALUES (v_q2_id, 2);

  -- Question 3
  INSERT INTO public.questions (tournament_id, position, question_text, options)
  VALUES (
    p_tournament_id, 3,
    'What is 12 multiplied by 8?',
    '["84", "96", "104", "88"]'::jsonb
  ) RETURNING id INTO v_q3_id;
  INSERT INTO public.question_secrets (question_id, correct_option_index) VALUES (v_q3_id, 1);

  -- Question 4
  INSERT INTO public.questions (tournament_id, position, question_text, options)
  VALUES (
    p_tournament_id, 4,
    'Which element has the chemical symbol "O"?',
    '["Gold", "Oxygen", "Osmium", "Silver"]'::jsonb
  ) RETURNING id INTO v_q4_id;
  INSERT INTO public.question_secrets (question_id, correct_option_index) VALUES (v_q4_id, 1);

  -- Question 5
  INSERT INTO public.questions (tournament_id, position, question_text, options)
  VALUES (
    p_tournament_id, 5,
    'How many continents are there on Earth?',
    '["5", "6", "7", "8"]'::jsonb
  ) RETURNING id INTO v_q5_id;
  INSERT INTO public.question_secrets (question_id, correct_option_index) VALUES (v_q5_id, 2);

  -- Question 6
  INSERT INTO public.questions (tournament_id, position, question_text, options)
  VALUES (
    p_tournament_id, 6,
    'What is the largest mammal in the world?',
    '["African Elephant", "Blue Whale", "Giraffe", "Hippopotamus"]'::jsonb
  ) RETURNING id INTO v_q6_id;
  INSERT INTO public.question_secrets (question_id, correct_option_index) VALUES (v_q6_id, 1);

  -- Question 7
  INSERT INTO public.questions (tournament_id, position, question_text, options)
  VALUES (
    p_tournament_id, 7,
    'In what year did Apollo 11 land on the moon?',
    '["1965", "1969", "1971", "1975"]'::jsonb
  ) RETURNING id INTO v_q7_id;
  INSERT INTO public.question_secrets (question_id, correct_option_index) VALUES (v_q7_id, 1);

  -- Question 8
  INSERT INTO public.questions (tournament_id, position, question_text, options)
  VALUES (
    p_tournament_id, 8,
    'Which gas do plants absorb during photosynthesis?',
    '["Oxygen", "Nitrogen", "Carbon Dioxide", "Hydrogen"]'::jsonb
  ) RETURNING id INTO v_q8_id;
  INSERT INTO public.question_secrets (question_id, correct_option_index) VALUES (v_q8_id, 2);

  -- Question 9
  INSERT INTO public.questions (tournament_id, position, question_text, options)
  VALUES (
    p_tournament_id, 9,
    'What is the hardest natural mineral on Earth?',
    '["Diamond", "Titanium", "Quartz", "Granite"]'::jsonb
  ) RETURNING id INTO v_q9_id;
  INSERT INTO public.question_secrets (question_id, correct_option_index) VALUES (v_q9_id, 0);

  -- Question 10
  INSERT INTO public.questions (tournament_id, position, question_text, options)
  VALUES (
    p_tournament_id, 10,
    'How many sides does a hexagon have?',
    '["5", "6", "7", "8"]'::jsonb
  ) RETURNING id INTO v_q10_id;
  INSERT INTO public.question_secrets (question_id, correct_option_index) VALUES (v_q10_id, 1);
END;
$$;

-- ============================================================================
-- 2. UPDATED CREATE TOURNAMENT RPC (WITH QUESTION SEEDING)
-- ============================================================================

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

  -- Seed 10 fake questions for Stage 2
  PERFORM public.seed_tournament_questions(v_tournament_id);

  RETURN jsonb_build_object(
    'tournament_id', v_tournament_id,
    'code', v_code,
    'player_id', v_player_id
  );
END;
$$;

-- ============================================================================
-- 3. START TOURNAMENT RPC
-- ============================================================================

CREATE OR REPLACE FUNCTION public.start_tournament(
  p_tournament_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_tournament RECORD;
  v_question_count INTEGER;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to start a tournament.';
  END IF;

  SELECT * INTO v_tournament 
  FROM public.tournaments 
  WHERE id = p_tournament_id;

  IF v_tournament IS NULL THEN
    RAISE EXCEPTION 'Tournament not found.';
  END IF;

  IF v_tournament.host_id != v_user_id THEN
    RAISE EXCEPTION 'Only the tournament host can start the tournament.';
  END IF;

  IF v_tournament.status != 'lobby' THEN
    RAISE EXCEPTION 'Tournament is not in lobby state.';
  END IF;

  SELECT count(*) INTO v_question_count 
  FROM public.questions 
  WHERE tournament_id = p_tournament_id;

  IF v_question_count = 0 THEN
    RAISE EXCEPTION 'Cannot start a tournament with no questions.';
  END IF;

  -- Activate tournament with 15-second first question timer
  UPDATE public.tournaments
  SET
    status = 'active',
    current_question_position = 1,
    current_question_starts_at = now(),
    current_question_ends_at = now() + interval '15 seconds',
    updated_at = now()
  WHERE id = p_tournament_id;

  RETURN jsonb_build_object('success', true);
END;
$$;

-- ============================================================================
-- 4. SUBMIT PLAYER ANSWER RPC (FLAT 100 PTS / STRICT DEADLINE)
-- ============================================================================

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

  -- Validate option index
  IF p_selected_option_index NOT BETWEEN 0 AND 3 THEN
    RAISE EXCEPTION 'Invalid option index. Must be between 0 and 3.';
  END IF;

  -- Verify user belongs to tournament
  SELECT * INTO v_player 
  FROM public.players 
  WHERE tournament_id = p_tournament_id AND user_id = v_user_id;

  IF v_player IS NULL THEN
    RAISE EXCEPTION 'Player does not belong to this tournament.';
  END IF;

  -- Verify tournament state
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

  -- Strict deadline check: server time must be <= current_question_ends_at
  IF v_tournament.current_question_ends_at IS NOT NULL AND now() > v_tournament.current_question_ends_at THEN
    RAISE EXCEPTION 'Time expired for this question.';
  END IF;

  -- Duplicate submission check
  IF EXISTS (
    SELECT 1 FROM public.player_answers 
    WHERE question_id = p_question_id AND player_id = v_player.id
  ) THEN
    RAISE EXCEPTION 'Answer has already been submitted for this question.';
  END IF;

  -- Fetch correct option index from question_secrets
  SELECT correct_option_index INTO v_correct_option 
  FROM public.question_secrets 
  WHERE question_id = p_question_id;

  IF v_correct_option IS NULL THEN
    RAISE EXCEPTION 'Question answer key configuration error.';
  END IF;

  v_is_correct := (p_selected_option_index = v_correct_option);

  -- Flat scoring rule: 100 points for correct answer, 0 for wrong answer
  IF v_is_correct THEN
    v_points := 100;
  ELSE
    v_points := 0;
  END IF;

  -- Insert player answer record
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

  -- Update player cumulative score if correct
  IF v_is_correct THEN
    UPDATE public.players 
    SET score = score + v_points, last_seen_at = now() 
    WHERE id = v_player.id;
  END IF;

  RETURN jsonb_build_object(
    'answer_id', v_answer_id,
    'submitted', true,
    'is_correct', v_is_correct,
    'points_awarded', v_points
  );
END;
$$;

-- ============================================================================
-- 5. ADVANCE TOURNAMENT QUESTION RPC (AUTO-ADVANCE / COMPLETE)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.advance_tournament_question(
  p_tournament_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_tournament RECORD;
  v_total_questions INTEGER;
  v_next_position INTEGER;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to advance tournament.';
  END IF;

  SELECT * INTO v_tournament 
  FROM public.tournaments 
  WHERE id = p_tournament_id;

  IF v_tournament IS NULL THEN
    RAISE EXCEPTION 'Tournament not found.';
  END IF;

  IF v_tournament.host_id != v_user_id THEN
    RAISE EXCEPTION 'Only the host can advance the tournament.';
  END IF;

  IF v_tournament.status != 'active' THEN
    RAISE EXCEPTION 'Tournament is not active.';
  END IF;

  SELECT count(*) INTO v_total_questions 
  FROM public.questions 
  WHERE tournament_id = p_tournament_id;

  v_next_position := v_tournament.current_question_position + 1;

  IF v_next_position <= v_total_questions THEN
    -- Advance to next question with 15-second timer
    UPDATE public.tournaments
    SET
      current_question_position = v_next_position,
      current_question_starts_at = now(),
      current_question_ends_at = now() + interval '15 seconds',
      updated_at = now()
    WHERE id = p_tournament_id;

    RETURN jsonb_build_object(
      'success', true,
      'status', 'active',
      'current_question_position', v_next_position
    );
  ELSE
    -- Finish tournament
    UPDATE public.tournaments
    SET
      status = 'completed',
      updated_at = now()
    WHERE id = p_tournament_id;

    RETURN jsonb_build_object(
      'success', true,
      'status', 'completed',
      'current_question_position', v_tournament.current_question_position
    );
  END IF;
END;
$$;
