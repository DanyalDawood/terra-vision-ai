CREATE TABLE IF NOT EXISTS public.image_feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  image_id UUID,
  image_url TEXT NOT NULL,
  prompt TEXT,
  feedback TEXT NOT NULL CHECK (feedback IN ('like', 'dislike')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.image_feedback ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'image_feedback' AND policyname = 'Users view own feedback'
  ) THEN
    CREATE POLICY "Users view own feedback" ON public.image_feedback
      FOR SELECT USING (auth.uid() = user_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'image_feedback' AND policyname = 'Users insert own feedback'
  ) THEN
    CREATE POLICY "Users insert own feedback" ON public.image_feedback
      FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'image_feedback' AND policyname = 'Users update own feedback'
  ) THEN
    CREATE POLICY "Users update own feedback" ON public.image_feedback
      FOR UPDATE USING (auth.uid() = user_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'image_feedback' AND policyname = 'Users delete own feedback'
  ) THEN
    CREATE POLICY "Users delete own feedback" ON public.image_feedback
      FOR DELETE USING (auth.uid() = user_id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_image_feedback_user ON public.image_feedback(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_image_feedback_user_url ON public.image_feedback(user_id, image_url);
