-- Migration: 20261007000002_pdf_materials.sql
-- Description: PDF materials table, generation status tracking, and create_tournament_shell RPC

-- ============================================================================
-- 1. TOURNAMENT MATERIALS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.tournament_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID UNIQUE NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  original_filename TEXT NOT NULL,
  file_size INTEGER NOT NULL CHECK (file_size > 0),
  mime_type TEXT NOT NULL DEFAULT 'application/pdf' CHECK (mime_type = 'application/pdf'),
  generation_status TEXT NOT NULL DEFAULT 'uploaded' CHECK (generation_status IN ('uploaded', 'processing', 'ready', 'failed')),
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on tournament_materials
ALTER TABLE public.tournament_materials ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Tournament host & participants can view material info
CREATE POLICY "Allow tournament participants to read material info"
  ON public.tournament_materials FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.tournaments t
      WHERE t.id = tournament_materials.tournament_id AND (
        t.host_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM public.players p
          WHERE p.tournament_id = t.id AND p.user_id = auth.uid()
        )
      )
    )
  );

-- No direct client INSERT/UPDATE/DELETE on tournament_materials (RPC / server-side only)

-- ============================================================================
-- 2. CREATE TOURNAMENT SHELL RPC (NO FAKE QUESTIONS SEEDED)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.create_tournament_shell(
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
