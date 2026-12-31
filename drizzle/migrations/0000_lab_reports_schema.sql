CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text,
  email text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile select" ON public.profiles FOR SELECT TO authenticated USING ((select auth.uid()) = id);
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = id);
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING ((select auth.uid()) = id) WITH CHECK ((select auth.uid()) = id);

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email,'@',1)), NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  report_name text NOT NULL,
  file_path text,
  status text NOT NULL DEFAULT 'pending',
  error_message text,
  total_parameters int NOT NULL DEFAULT 0,
  summary text,
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reports TO authenticated;
GRANT ALL ON public.reports TO service_role;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
CREATE INDEX reports_user_idx ON public.reports (user_id, created_at DESC);
CREATE POLICY "own reports select" ON public.reports FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "own reports insert" ON public.reports FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own reports update" ON public.reports FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own reports delete" ON public.reports FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

CREATE TABLE public.lab_parameters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  name text NOT NULL,
  value text,
  unit text,
  reference_range text,
  range_source text NOT NULL DEFAULT 'report',
  status text NOT NULL DEFAULT 'normal',
  what_it_measures text,
  explanation text,
  next_steps text,
  recommendations jsonb NOT NULL DEFAULT '{}'::jsonb,
  see_doctor boolean NOT NULL DEFAULT false,
  position int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lab_parameters TO authenticated;
GRANT ALL ON public.lab_parameters TO service_role;
ALTER TABLE public.lab_parameters ENABLE ROW LEVEL SECURITY;
CREATE INDEX lab_parameters_report_idx ON public.lab_parameters (report_id, position);
CREATE INDEX lab_parameters_user_idx ON public.lab_parameters (user_id);
CREATE POLICY "own params select" ON public.lab_parameters FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "own params insert" ON public.lab_parameters FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own params delete" ON public.lab_parameters FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

CREATE TABLE public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.chat_messages TO authenticated;
GRANT ALL ON public.chat_messages TO service_role;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
CREATE INDEX chat_messages_report_idx ON public.chat_messages (report_id, created_at);
CREATE INDEX chat_messages_user_idx ON public.chat_messages (user_id);
CREATE POLICY "own chat select" ON public.chat_messages FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "own chat insert" ON public.chat_messages FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own chat delete" ON public.chat_messages FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);