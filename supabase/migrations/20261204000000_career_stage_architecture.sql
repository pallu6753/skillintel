-- ============================================================================
-- SkillIntel Unified Career Intelligence Architecture Migration
-- Separates authentication role (app_role) from career journey stage (career_stage).
-- Preserves all institutional roles, RLS isolation, and existing 30-student roster.
-- ============================================================================

-- 1. Extend app_role safely to support public job seekers
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'job_seeker';

-- 2. Introduce independent career_stage enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'career_stage') THEN
    CREATE TYPE public.career_stage AS ENUM ('student', 'fresher', 'professional');
  END IF;
END
$$;

-- 3. Career Profiles (strictly owner-scoped; supports independent freshers & professionals
--    and optional career-stage metadata for students without polluting institutional roster)
CREATE TABLE IF NOT EXISTS public.career_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  career_stage public.career_stage NOT NULL DEFAULT 'fresher',
  full_name TEXT NOT NULL,
  phone TEXT,
  location TEXT,
  headline TEXT,
  -- Fresher / Education fields
  graduation_degree TEXT,
  college_or_university TEXT,
  graduation_year INTEGER,
  specialization TEXT,
  -- Professional fields
  employment_status TEXT,
  current_company TEXT,
  current_designation TEXT,
  industry TEXT,
  total_experience_years NUMERIC(4,1) DEFAULT 0,
  career_goals TEXT,
  -- Shared portfolio & skills
  technical_skills TEXT[] NOT NULL DEFAULT '{}',
  soft_skills TEXT[] NOT NULL DEFAULT '{}',
  projects JSONB NOT NULL DEFAULT '[]'::jsonb,
  certifications TEXT[] NOT NULL DEFAULT '{}',
  achievements TEXT[] NOT NULL DEFAULT '{}',
  internship_experience JSONB NOT NULL DEFAULT '[]'::jsonb,
  resume_text TEXT,
  resume_file_name TEXT,
  ats_score INTEGER CHECK (ats_score IS NULL OR (ats_score >= 0 AND ats_score <= 100)),
  assessment_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_career_profiles_user_id ON public.career_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_career_profiles_stage ON public.career_profiles(career_stage);

ALTER TABLE public.career_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own career profile" ON public.career_profiles;
CREATE POLICY "Users can manage own career profile"
  ON public.career_profiles FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

REVOKE SELECT, INSERT, UPDATE, DELETE ON public.career_profiles FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.career_profiles TO authenticated;
GRANT ALL ON public.career_profiles TO service_role;

CREATE TRIGGER update_career_profiles_updated_at
  BEFORE UPDATE ON public.career_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 4. Career Preferences (owner-scoped)
CREATE TABLE IF NOT EXISTS public.career_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  preferred_roles TEXT[] NOT NULL DEFAULT '{}',
  preferred_locations TEXT[] NOT NULL DEFAULT '{}',
  preferred_industries TEXT[] NOT NULL DEFAULT '{}',
  employment_types TEXT[] NOT NULL DEFAULT '{}',
  work_arrangements TEXT[] NOT NULL DEFAULT '{}',
  expected_salary_min NUMERIC,
  expected_salary_max NUMERIC,
  salary_currency TEXT DEFAULT 'INR',
  notice_period_days INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_career_preferences_user_id ON public.career_preferences(user_id);

ALTER TABLE public.career_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own career preferences" ON public.career_preferences;
CREATE POLICY "Users can manage own career preferences"
  ON public.career_preferences FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

REVOKE SELECT, INSERT, UPDATE, DELETE ON public.career_preferences FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.career_preferences TO authenticated;
GRANT ALL ON public.career_preferences TO service_role;

CREATE TRIGGER update_career_preferences_updated_at
  BEFORE UPDATE ON public.career_preferences
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 5. Education Records (owner-scoped)
CREATE TABLE IF NOT EXISTS public.education_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  degree TEXT NOT NULL,
  institution TEXT NOT NULL,
  field_of_study TEXT,
  start_year INTEGER,
  end_year INTEGER,
  grade TEXT,
  is_current BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_education_records_user_id ON public.education_records(user_id);

ALTER TABLE public.education_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own education records" ON public.education_records;
CREATE POLICY "Users can manage own education records"
  ON public.education_records FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

REVOKE SELECT, INSERT, UPDATE, DELETE ON public.education_records FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.education_records TO authenticated;
GRANT ALL ON public.education_records TO service_role;

-- 6. Professional Experience (owner-scoped)
CREATE TABLE IF NOT EXISTS public.professional_experience (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company TEXT,
  designation TEXT NOT NULL,
  industry TEXT,
  employment_type TEXT DEFAULT 'Full-time',
  start_date TEXT,
  end_date TEXT,
  is_current BOOLEAN NOT NULL DEFAULT false,
  responsibilities TEXT,
  achievements TEXT[] NOT NULL DEFAULT '{}',
  skills_used TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_professional_experience_user_id ON public.professional_experience(user_id);

ALTER TABLE public.professional_experience ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own professional experience" ON public.professional_experience;
CREATE POLICY "Users can manage own professional experience"
  ON public.professional_experience FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

REVOKE SELECT, INSERT, UPDATE, DELETE ON public.professional_experience FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.professional_experience TO authenticated;
GRANT ALL ON public.professional_experience TO service_role;

-- 7. Career Assessments (owner-scoped, preserves pending vs assessed breakdown)
CREATE TABLE IF NOT EXISTS public.career_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  career_stage public.career_stage NOT NULL,
  assessment_type TEXT NOT NULL DEFAULT 'readiness_snapshot',
  score NUMERIC(5,2) NOT NULL DEFAULT 0,
  max_score NUMERIC(5,2) NOT NULL DEFAULT 100,
  breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  assessed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_career_assessments_user_stage ON public.career_assessments(user_id, career_stage, assessed_at DESC);

ALTER TABLE public.career_assessments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own career assessments" ON public.career_assessments;
CREATE POLICY "Users can manage own career assessments"
  ON public.career_assessments FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

REVOKE SELECT, INSERT, UPDATE, DELETE ON public.career_assessments FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.career_assessments TO authenticated;
GRANT ALL ON public.career_assessments TO service_role;

-- 8. Learning Roadmaps (owner-scoped)
CREATE TABLE IF NOT EXISTS public.learning_roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  career_stage public.career_stage NOT NULL,
  target_role TEXT NOT NULL,
  missing_skills TEXT[] NOT NULL DEFAULT '{}',
  milestones JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_learning_roadmaps_user_id ON public.learning_roadmaps(user_id);

ALTER TABLE public.learning_roadmaps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own learning roadmaps" ON public.learning_roadmaps;
CREATE POLICY "Users can manage own learning roadmaps"
  ON public.learning_roadmaps FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

REVOKE SELECT, INSERT, UPDATE, DELETE ON public.learning_roadmaps FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_roadmaps TO authenticated;
GRANT ALL ON public.learning_roadmaps TO service_role;

CREATE TRIGGER update_learning_roadmaps_updated_at
  BEFORE UPDATE ON public.learning_roadmaps
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 9. Update applications & resume_versions FK so both institutional students AND public job_seekers
--    can persist applications scoped by auth.uid() = user_id without needing an institutional profiles row.
ALTER TABLE public.resume_versions DROP CONSTRAINT IF EXISTS resume_versions_user_id_fkey;
ALTER TABLE public.resume_versions
  ADD CONSTRAINT resume_versions_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.applications DROP CONSTRAINT IF EXISTS applications_user_id_fkey;
ALTER TABLE public.applications
  ADD CONSTRAINT applications_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- Track external redirect timestamp vs user-confirmed submission separately
ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS external_redirected_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS external_portal_name TEXT,
  ADD COLUMN IF NOT EXISTS submission_confirmed_by_user BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS career_stage public.career_stage;

-- 10. Harden signup trigger:
--     - If raw_user_meta_data->>'account_type' = 'job_seeker' or career_stage IN ('fresher', 'professional'):
--       assign 'job_seeker' role + create career_profiles row; NEVER insert into institutional profiles.
--     - Otherwise preserve institutional profile creation and default 'student' role.
--     - Elevated roles (faculty, placement, admin) can NEVER be self-assigned via signup metadata.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_account_type TEXT := COALESCE(NEW.raw_user_meta_data->>'account_type', 'institutional');
  v_stage_raw TEXT := COALESCE(NEW.raw_user_meta_data->>'career_stage', 'student');
  v_full_name TEXT := COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));
  v_stage public.career_stage;
BEGIN
  IF v_account_type = 'job_seeker' OR v_stage_raw IN ('fresher', 'professional') THEN
    v_stage := CASE
      WHEN v_stage_raw = 'professional' THEN 'professional'::public.career_stage
      ELSE 'fresher'::public.career_stage
    END;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'job_seeker'::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;

    INSERT INTO public.career_profiles (user_id, career_stage, full_name)
    VALUES (NEW.id, v_stage, v_full_name)
    ON CONFLICT (user_id) DO NOTHING;
  ELSE
    INSERT INTO public.profiles (user_id, full_name)
    VALUES (NEW.id, v_full_name)
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'student'::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Hide new tables from pg_graphql discovery consistently with earlier security migrations
COMMENT ON TABLE public.career_profiles IS E'@graphql({"skip": true})';
COMMENT ON TABLE public.career_preferences IS E'@graphql({"skip": true})';
COMMENT ON TABLE public.education_records IS E'@graphql({"skip": true})';
COMMENT ON TABLE public.professional_experience IS E'@graphql({"skip": true})';
COMMENT ON TABLE public.career_assessments IS E'@graphql({"skip": true})';
COMMENT ON TABLE public.learning_roadmaps IS E'@graphql({"skip": true})';
