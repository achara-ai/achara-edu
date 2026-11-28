CREATE POLICY "Users can update their own study music files"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'study-music' AND auth.uid()::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'study-music' AND auth.uid()::text = (storage.foldername(name))[1]);