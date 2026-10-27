-- Secure tournament material writes and generated question persistence.

CREATE OR REPLACE FUNCTION public.register_tournament_material(
  p_tournament_id UUID,
  p_storage_path TEXT,
  p_original_filename TEXT,
  p_file_size INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to upload tournament material.';
  END IF;

  IF p_tournament_id IS NULL
    OR p_file_size IS NULL
    OR p_file_size < 1
    OR p_file_size > 15728640
    OR p_original_filename IS NULL
    OR char_length(trim(p_original_filename)) NOT BETWEEN 1 AND 255
  THEN
    RAISE EXCEPTION 'Invalid tournament material details.';
  END IF;

  IF p_storage_path IS NULL
    OR split_part(p_storage_path, '/', 1) <> 'tournament_materials'
    OR split_part(p_storage_path, '/', 2) <> p_tournament_id::TEXT
  THEN
    RAISE EXCEPTION 'Invalid tournament material storage path.';
  END IF;

  PERFORM 1
  FROM public.tournaments
  WHERE id = p_tournament_id AND host_id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only the tournament host can upload material.';
  END IF;

  INSERT INTO public.tournament_materials (
    tournament_id,
    storage_path,
    original_filename,
    file_size,
    mime_type,
    generation_status,
    error_message
  )
  VALUES (
    p_tournament_id,
    p_storage_path,
    trim(p_original_filename),
    p_file_size,
    'application/pdf',
    'uploaded',
    NULL
  )
  ON CONFLICT (tournament_id) DO UPDATE
  SET storage_path = EXCLUDED.storage_path,
      original_filename = EXCLUDED.original_filename,
      file_size = EXCLUDED.file_size,
      mime_type = EXCLUDED.mime_type,
      generation_status = 'uploaded',
      error_message = NULL,
      updated_at = now();

  RETURN jsonb_build_object('success', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.set_tournament_material_status(
  p_tournament_id UUID,
  p_generation_status TEXT,
  p_error_message TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to update tournament material.';
  END IF;

  IF p_generation_status IS NULL
    OR p_generation_status NOT IN ('uploaded', 'processing', 'ready', 'failed')
  THEN
    RAISE EXCEPTION 'Invalid tournament material status.';
  END IF;

  PERFORM 1
  FROM public.tournaments
  WHERE id = p_tournament_id AND host_id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only the tournament host can update material status.';
  END IF;

  UPDATE public.tournament_materials
  SET generation_status = p_generation_status,
      error_message = p_error_message,
      updated_at = now()
  WHERE tournament_id = p_tournament_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tournament material not found.';
  END IF;

  RETURN jsonb_build_object('success', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.replace_generated_tournament_questions(
  p_tournament_id UUID,
  p_questions JSONB
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_tournament_status TEXT;
  v_question JSONB;
  v_options JSONB;
  v_option JSONB;
  v_question_text TEXT;
  v_correct_index_text TEXT;
  v_correct_index INTEGER;
  v_question_id UUID;
  v_position INTEGER := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to save generated questions.';
  END IF;

  SELECT status::TEXT INTO v_tournament_status
  FROM public.tournaments
  WHERE id = p_tournament_id AND host_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only the tournament host can save generated questions.';
  END IF;

  IF v_tournament_status <> 'lobby' THEN
    RAISE EXCEPTION 'Questions can only be generated before the tournament starts.';
  END IF;

  IF p_questions IS NULL OR jsonb_typeof(p_questions) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Generated questions must be an array.';
  END IF;

  IF jsonb_array_length(p_questions) <> 10 THEN
    RAISE EXCEPTION 'Exactly 10 generated questions are required.';
  END IF;

  DELETE FROM public.questions WHERE tournament_id = p_tournament_id;

  FOR v_question IN SELECT value FROM jsonb_array_elements(p_questions) AS items(value)
  LOOP
    v_question_text := trim(COALESCE(v_question ->> 'question_text', ''));
    v_options := v_question -> 'options';
    v_correct_index_text := v_question ->> 'correct_option_index';

    IF char_length(v_question_text) < 5
      OR jsonb_typeof(v_options) IS DISTINCT FROM 'array'
      OR jsonb_typeof(v_question -> 'correct_option_index') IS DISTINCT FROM 'number'
      OR v_correct_index_text !~ '^[0-3]$'
    THEN
      RAISE EXCEPTION 'A generated question has invalid fields.';
    END IF;

    IF jsonb_array_length(v_options) <> 4 THEN
      RAISE EXCEPTION 'Each generated question must have exactly four options.';
    END IF;

    FOR v_option IN SELECT value FROM jsonb_array_elements(v_options) AS options(value)
    LOOP
      IF jsonb_typeof(v_option) IS DISTINCT FROM 'string'
        OR char_length(trim(v_option #>> '{}')) = 0
      THEN
        RAISE EXCEPTION 'Generated answer options must be non-empty strings.';
      END IF;
    END LOOP;

    v_correct_index := v_correct_index_text::INTEGER;
    v_position := v_position + 1;

    INSERT INTO public.questions (tournament_id, position, question_text, options)
    VALUES (p_tournament_id, v_position, v_question_text, v_options)
    RETURNING id INTO v_question_id;

    INSERT INTO public.question_secrets (question_id, correct_option_index)
    VALUES (v_question_id, v_correct_index);
  END LOOP;

  RETURN v_position;
END;
$$;

REVOKE ALL ON FUNCTION public.register_tournament_material(UUID, TEXT, TEXT, INTEGER) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.set_tournament_material_status(UUID, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.replace_generated_tournament_questions(UUID, JSONB) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.register_tournament_material(UUID, TEXT, TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_tournament_material_status(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.replace_generated_tournament_questions(UUID, JSONB) TO authenticated;