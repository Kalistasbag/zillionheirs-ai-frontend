CREATE TABLE IF NOT EXISTS public.ai_results (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id text REFERENCES public.users(user_id),
  generator_type text NOT NULL,
  prompt text,
  model_used text NOT NULL,
  result_url text,
  status text NOT NULL DEFAULT 'pending',
  metadata jsonb,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS ai_results_user_id_idx ON public.ai_results(user_id);
CREATE INDEX IF NOT EXISTS ai_results_generator_type_idx ON public.ai_results(generator_type);
CREATE INDEX IF NOT EXISTS ai_results_status_idx ON public.ai_results(status);

alter publication supabase_realtime add table ai_results;