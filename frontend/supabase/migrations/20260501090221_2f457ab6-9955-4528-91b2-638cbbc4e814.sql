CREATE TABLE public.image_feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  image_id UUID,
  image_url TEXT NOT NULL,
  prompt TEXT,
  feedback TEXT NOT NULL CHECK (feedback IN ('like','dislike')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.image_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own feedback" ON public.image_feedback
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users insert own feedback" ON public.image_feedback
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own feedback" ON public.image_feedback
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users delete own feedback" ON public.image_feedback
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX idx_image_feedback_user ON public.image_feedback(user_id);
CREATE UNIQUE INDEX uq_image_feedback_user_url ON public.image_feedback(user_id, image_url);