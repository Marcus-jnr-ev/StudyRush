-- Limit study-material storage access to the authenticated tournament host.

DROP POLICY IF EXISTS "StudyRush hosts can read tournament materials" ON storage.objects;
CREATE POLICY "StudyRush hosts can read tournament materials"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'study-materials'
    AND (storage.foldername(name))[1] = 'tournament_materials'
    AND EXISTS (
      SELECT 1
      FROM public.tournaments t
      WHERE t.id = CASE
        WHEN (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          THEN ((storage.foldername(name))[2])::UUID
        ELSE NULL
      END
      AND t.host_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "StudyRush hosts can upload tournament materials" ON storage.objects;
CREATE POLICY "StudyRush hosts can upload tournament materials"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'study-materials'
    AND (storage.foldername(name))[1] = 'tournament_materials'
    AND EXISTS (
      SELECT 1
      FROM public.tournaments t
      WHERE t.id = CASE
        WHEN (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          THEN ((storage.foldername(name))[2])::UUID
        ELSE NULL
      END
      AND t.host_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "StudyRush hosts can update tournament materials" ON storage.objects;
CREATE POLICY "StudyRush hosts can update tournament materials"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'study-materials'
    AND (storage.foldername(name))[1] = 'tournament_materials'
    AND EXISTS (
      SELECT 1
      FROM public.tournaments t
      WHERE t.id = CASE
        WHEN (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          THEN ((storage.foldername(name))[2])::UUID
        ELSE NULL
      END
      AND t.host_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    bucket_id = 'study-materials'
    AND (storage.foldername(name))[1] = 'tournament_materials'
    AND EXISTS (
      SELECT 1
      FROM public.tournaments t
      WHERE t.id = CASE
        WHEN (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          THEN ((storage.foldername(name))[2])::UUID
        ELSE NULL
      END
      AND t.host_id = (SELECT auth.uid())
    )
  );
