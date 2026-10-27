CREATE OR REPLACE FUNCTION public.get_my_dashboard_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_result JSONB;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to view dashboard stats.';
  END IF;

  WITH own_games AS (
    SELECT
      p.tournament_id,
      p.score,
      t.name,
      t.code,
      t.status,
      t.created_at
    FROM public.players p
    JOIN public.tournaments t ON t.id = p.tournament_id
    WHERE p.user_id = v_user_id
  ),
  scored_games AS (
    SELECT
      own_games.*,
      COALESCE((
        SELECT MAX(other_player.score)
        FROM public.players other_player
        WHERE other_player.tournament_id = own_games.tournament_id
      ), 0) AS winning_score
    FROM own_games
  ),
  answer_stats AS (
    SELECT
      COUNT(*)::INTEGER AS answered_count,
      COUNT(*) FILTER (WHERE pa.is_correct)::INTEGER AS correct_count
    FROM public.player_answers pa
    JOIN public.players p ON p.id = pa.player_id
    WHERE p.user_id = v_user_id
  )
  SELECT jsonb_build_object(
    'total_tournaments', (SELECT COUNT(*)::INTEGER FROM own_games),
    'total_points', COALESCE((SELECT SUM(score)::INTEGER FROM own_games), 0),
    'questions_answered', (SELECT answered_count FROM answer_stats),
    'correct_answers', (SELECT correct_count FROM answer_stats),
    'accuracy', CASE
      WHEN (SELECT answered_count FROM answer_stats) = 0 THEN 0
      ELSE ROUND(
        (SELECT correct_count::NUMERIC * 100 / answered_count FROM answer_stats)
      )::INTEGER
    END,
    'completed_tournaments', (
      SELECT COUNT(*)::INTEGER FROM scored_games WHERE status = 'completed'
    ),
    'wins', (
      SELECT COUNT(*)::INTEGER
      FROM scored_games
      WHERE status = 'completed' AND score = winning_score
    ),
    'win_rate', CASE
      WHEN (SELECT COUNT(*) FROM scored_games WHERE status = 'completed') = 0 THEN 0
      ELSE ROUND(
        (SELECT COUNT(*)::NUMERIC
         FROM scored_games
         WHERE status = 'completed' AND score = winning_score) * 100 /
        (SELECT COUNT(*) FROM scored_games WHERE status = 'completed')
      )::INTEGER
    END,
    'wallet_balance', COALESCE((
      SELECT coin_balance FROM public.user_wallets WHERE user_id = v_user_id
    ), 0),
    'upcoming_tournaments', COALESCE((
      SELECT jsonb_agg(to_jsonb(upcoming))
      FROM (
        SELECT tournament_id, name, code, status, created_at
        FROM own_games
        WHERE status IN ('lobby', 'active')
        ORDER BY created_at DESC
        LIMIT 4
      ) AS upcoming
    ), '[]'::JSONB),
    'recent_games', COALESCE((
      SELECT jsonb_agg(to_jsonb(recent))
      FROM (
        SELECT tournament_id, name, code, status, score, created_at
        FROM own_games
        WHERE status = 'completed'
        ORDER BY created_at DESC
        LIMIT 5
      ) AS recent
    ), '[]'::JSONB)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_dashboard_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_dashboard_stats() TO authenticated;