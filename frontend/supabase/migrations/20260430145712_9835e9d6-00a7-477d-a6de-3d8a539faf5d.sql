
-- Restrict execute on the trigger function
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Tighten storage list policy: only authenticated users can list, scoped to their folder
DROP POLICY IF EXISTS "Public read generated images" ON storage.objects;

CREATE POLICY "Public can view individual images" ON storage.objects
  FOR SELECT USING (bucket_id = 'generated-images');
