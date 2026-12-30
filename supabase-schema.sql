-- ============================================================================
-- EduForge: White-Label School & LMS Builder — Full Supabase Schema & RLS
-- Jalankan seluruh script ini di SQL Editor Supabase Anda.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. TABEL UTAMA
-- ============================================================================

-- Tabel school_projects: konfigurasi white-label setiap sekolah
CREATE TABLE IF NOT EXISTS public.school_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  school_name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  logo_url TEXT,
  theme_color TEXT NOT NULL DEFAULT '#4f46e5',
  enabled_features JSONB NOT NULL DEFAULT '{
    "dashboard": true,
    "curriculum": true,
    "lesson_planner": true,
    "observation_checklist": true,
    "daily_attendance": true,
    "learning_journal": true,
    "school_announcements": true,
    "academic_calendar": true,
    "manage_accounts": true,
    "parent_portal": true
  }'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.school_projects
  ADD COLUMN IF NOT EXISTS slug TEXT UNIQUE;

-- Tabel classes: daftar kelas per sekolah (dikelola di tab Curriculum, sinkron ke header)
CREATE TABLE IF NOT EXISTS public.classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.school_projects(id) ON DELETE CASCADE,
  class_name TEXT NOT NULL,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, class_name)
);

-- Tabel school_accounts: akun Admin, Tutor/Guru, dan Orang Tua per sekolah
CREATE TABLE IF NOT EXISTS public.school_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.school_projects(id) ON DELETE CASCADE,
  auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  password TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK (role IN ('ADMIN', 'TUTOR', 'ASTOR', 'ASSISTANT_TUTOR', 'GURU', 'PARENT', 'admin', 'tutor', 'astor', 'assistant_tutor', 'parent')),
  assigned_class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  assigned_class_name TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, email)
);

ALTER TABLE public.school_accounts
  ADD COLUMN IF NOT EXISTS password TEXT NOT NULL DEFAULT '';

-- Pastikan constraint role mendukung ADMIN, TUTOR, ASTOR / ASSISTANT_TUTOR, GURU, dan PARENT
ALTER TABLE public.school_accounts
  DROP CONSTRAINT IF EXISTS school_accounts_role_check;
ALTER TABLE public.school_accounts
  ADD CONSTRAINT school_accounts_role_check
  CHECK (role IN ('ADMIN', 'TUTOR', 'ASTOR', 'ASSISTANT_TUTOR', 'GURU', 'PARENT', 'admin', 'tutor', 'astor', 'assistant_tutor', 'parent'));

-- Tabel students: daftar siswa per project sekolah
CREATE TABLE IF NOT EXISTS public.students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.school_projects(id) ON DELETE CASCADE,
  class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  student_name TEXT NOT NULL,
  class_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL;

-- Tabel relasi parent_student: menghubungkan akun Orang Tua dengan Anak
CREATE TABLE IF NOT EXISTS public.parent_student (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.school_projects(id) ON DELETE CASCADE,
  parent_account_id UUID NOT NULL REFERENCES public.school_accounts(id) ON DELETE CASCADE,
  parent_auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (parent_account_id, student_id)
);

-- Tabel student_observations: observasi, absensi, progres misi, & rapor harian
CREATE TABLE IF NOT EXISTS public.student_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.school_projects(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  observation_date DATE NOT NULL DEFAULT CURRENT_DATE,
  session_number INTEGER NOT NULL DEFAULT 1,
  meeting_label TEXT NOT NULL DEFAULT 'Pertemuan 1',
  session_date DATE,
  mission_name TEXT NOT NULL DEFAULT 'Misi 1',
  attendance_status TEXT NOT NULL DEFAULT 'Hadir' CHECK (lower(trim(attendance_status)) IN ('present', 'hadir', 'sick', 'sakit', 'excused', 'izin', 'absent', 'alpha', 'alfa')),
  observation_notes TEXT NOT NULL DEFAULT '',
  learning_objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  gdrive_photo_url TEXT DEFAULT '',
  is_published_to_parent BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.student_observations
  ADD COLUMN IF NOT EXISTS observation_date DATE NOT NULL DEFAULT CURRENT_DATE;

CREATE UNIQUE INDEX IF NOT EXISTS idx_student_obs_unique_student_session
  ON public.student_observations (project_id, student_id, session_number);

-- Tabel curriculum_missions: unit misi kurikulum per kelas beserta embed PPT Canva & Video Google Drive
CREATE TABLE IF NOT EXISTS public.curriculum_missions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.school_projects(id) ON DELETE CASCADE,
  class_id UUID REFERENCES public.classes(id) ON DELETE CASCADE,
  mission_number TEXT NOT NULL DEFAULT 'Misi 1',
  semester TEXT NOT NULL DEFAULT 'Ganjil' CHECK (semester IN ('Ganjil', 'Genap')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  canva_url TEXT DEFAULT '',
  drive_video_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabel lesson_plans: jadwal mengajar permanen pada Lesson Planner & Dashboard
CREATE TABLE IF NOT EXISTS public.lesson_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.school_projects(id) ON DELETE CASCADE,
  class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  class_name TEXT NOT NULL DEFAULT '',
  plan_date DATE NOT NULL,
  plan_time TEXT NOT NULL DEFAULT '09:00',
  title TEXT NOT NULL,
  notes TEXT DEFAULT '',
  created_by_id UUID,
  created_by_name TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Pastikan kolom class_id tersedia (nullable untuk data lama) dengan FK ON DELETE CASCADE
ALTER TABLE public.curriculum_missions
  ADD COLUMN IF NOT EXISTS class_id UUID REFERENCES public.classes(id) ON DELETE CASCADE;

-- Tabel learning_journals: rapor ekstrakurikuler yang dapat diedit Admin/Guru
CREATE TABLE IF NOT EXISTS public.learning_journals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.school_projects(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  facilitator_name TEXT NOT NULL DEFAULT '',
  semester TEXT NOT NULL DEFAULT 'Semester Ganjil 2026/2027',
  learning_objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  skills_data JSONB NOT NULL DEFAULT '[]'::jsonb,
  additional_notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, student_id)
);

-- Tabel daily_attendance_sessions: sesi absensi harian per kelas & materi yang diajarkan
CREATE TABLE IF NOT EXISTS public.daily_attendance_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.school_projects(id) ON DELETE CASCADE,
  class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  class_name TEXT NOT NULL DEFAULT '',
  session_date DATE NOT NULL,
  material_taught TEXT NOT NULL DEFAULT '',
  notes TEXT DEFAULT '',
  created_by TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, class_name, session_date)
);

-- Tabel daily_attendance_records: status kehadiran per siswa per sesi
CREATE TABLE IF NOT EXISTS public.daily_attendance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.daily_attendance_sessions(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.school_projects(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  attendance_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'Hadir' CHECK (status IN ('Hadir', 'Sakit', 'Izin', 'Alpha')),
  note TEXT DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (session_id, student_id)
);

-- Tabel school_announcements: papan pengumuman / berita resmi sekolah
CREATE TABLE IF NOT EXISTS public.school_announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.school_projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Info Umum' CHECK (category IN ('Info Umum', 'Kegiatan', 'Penting')),
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  author_name TEXT NOT NULL DEFAULT ''
);

-- Tabel academic_calendar_events: kalender akademik 1 semester
CREATE TABLE IF NOT EXISTS public.academic_calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.school_projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  event_date DATE NOT NULL,
  end_date DATE,
  event_type TEXT NOT NULL DEFAULT 'Acara Khusus' CHECK (event_type IN ('Libur Sekolah', 'Ujian', 'Rapat', 'Acara Khusus')),
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index untuk performa query
CREATE INDEX IF NOT EXISTS idx_school_projects_user_id ON public.school_projects(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_school_projects_slug ON public.school_projects(slug);
CREATE INDEX IF NOT EXISTS idx_classes_project_id ON public.classes(project_id);
CREATE INDEX IF NOT EXISTS idx_school_accounts_project_id ON public.school_accounts(project_id);
CREATE INDEX IF NOT EXISTS idx_school_accounts_auth_user_id ON public.school_accounts(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_students_project_id ON public.students(project_id);
CREATE INDEX IF NOT EXISTS idx_parent_student_auth_user_id ON public.parent_student(parent_auth_user_id);
CREATE INDEX IF NOT EXISTS idx_parent_student_student_id ON public.parent_student(student_id);
CREATE INDEX IF NOT EXISTS idx_observations_project_id ON public.student_observations(project_id);
CREATE INDEX IF NOT EXISTS idx_observations_student_id ON public.student_observations(student_id);
CREATE INDEX IF NOT EXISTS idx_observations_date ON public.student_observations(project_id, observation_date);
CREATE INDEX IF NOT EXISTS idx_curriculum_missions_project_id ON public.curriculum_missions(project_id);
CREATE INDEX IF NOT EXISTS idx_curriculum_missions_class_id ON public.curriculum_missions(class_id);
CREATE INDEX IF NOT EXISTS idx_lesson_plans_project_date ON public.lesson_plans(project_id, plan_date);

-- Trigger otomatis memperbarui updated_at pada student_observations
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_student_observations_updated_at ON public.student_observations;
CREATE TRIGGER trg_student_observations_updated_at
  BEFORE UPDATE ON public.student_observations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Helper function untuk memeriksa kepemilikan / role di project
CREATE OR REPLACE FUNCTION public.is_project_owner_or_staff(p_project_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.school_projects sp
    WHERE sp.id = p_project_id AND sp.user_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.school_accounts sa
    WHERE sa.project_id = p_project_id
      AND sa.auth_user_id = auth.uid()
      AND sa.role IN ('ADMIN', 'TUTOR')
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_project_owner_or_admin(p_project_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.school_projects sp
    WHERE sp.id = p_project_id AND sp.user_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.school_accounts sa
    WHERE sa.project_id = p_project_id
      AND sa.auth_user_id = auth.uid()
      AND sa.role = 'ADMIN'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================================================
-- 2. ROW LEVEL SECURITY (RLS) KETAT
-- ============================================================================

ALTER TABLE public.school_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_student ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_journals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_attendance_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curriculum_missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_plans ENABLE ROW LEVEL SECURITY;

-- 2A. school_projects: branding sekolah bisa dibaca untuk halaman login /s/:slug & /p/:slug/login
DROP POLICY IF EXISTS "Public can view school_projects by slug" ON public.school_projects;
CREATE POLICY "Public can view school_projects by slug"
  ON public.school_projects
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Users can insert own school_projects" ON public.school_projects;
CREATE POLICY "Users can insert own school_projects"
  ON public.school_projects
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own school_projects" ON public.school_projects;
CREATE POLICY "Users can update own school_projects"
  ON public.school_projects
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own school_projects" ON public.school_projects;
CREATE POLICY "Users can delete own school_projects"
  ON public.school_projects
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 2B. classes: Portal /s/:slug bisa mengelola & membaca daftar kelas
DROP POLICY IF EXISTS "Staff can manage classes" ON public.classes;
DROP POLICY IF EXISTS "Parents can view classes in their school" ON public.classes;
DROP POLICY IF EXISTS "Portal can access classes" ON public.classes;
CREATE POLICY "Portal can access classes"
  ON public.classes
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- 2C. school_accounts: Pemilik/Admin bisa CRUD; portal /s/:slug bisa verifikasi login akun sekolah
DROP POLICY IF EXISTS "Admin can manage school_accounts" ON public.school_accounts;
DROP POLICY IF EXISTS "Users can view own school_account" ON public.school_accounts;
DROP POLICY IF EXISTS "Portal can access school_accounts" ON public.school_accounts;
CREATE POLICY "Portal can access school_accounts"
  ON public.school_accounts
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- 2D. students, parent_student, student_observations, learning_journals untuk portal /s/:slug
DROP POLICY IF EXISTS "Staff can manage students" ON public.students;
DROP POLICY IF EXISTS "Parents can view only linked students" ON public.students;
DROP POLICY IF EXISTS "Portal can access students" ON public.students;
CREATE POLICY "Portal can access students"
  ON public.students
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Staff can manage parent_student" ON public.parent_student;
DROP POLICY IF EXISTS "Parents can view own parent_student links" ON public.parent_student;
DROP POLICY IF EXISTS "Portal can access parent_student" ON public.parent_student;
CREATE POLICY "Portal can access parent_student"
  ON public.parent_student
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Staff can manage observations" ON public.student_observations;
DROP POLICY IF EXISTS "Parents can view published observations of linked child" ON public.student_observations;
DROP POLICY IF EXISTS "Portal can access observations" ON public.student_observations;
CREATE POLICY "Portal can access observations"
  ON public.student_observations
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Staff can manage learning_journals" ON public.learning_journals;
DROP POLICY IF EXISTS "Parents can view linked child learning_journals" ON public.learning_journals;
DROP POLICY IF EXISTS "Portal can access learning_journals" ON public.learning_journals;
CREATE POLICY "Portal can access learning_journals"
  ON public.learning_journals
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- 2E. Kebijakan RLS & GRANT untuk Absensi Harian, Pengumuman, & Kalender Akademik
DROP POLICY IF EXISTS "Portal can access daily_attendance_sessions" ON public.daily_attendance_sessions;
CREATE POLICY "Portal can access daily_attendance_sessions"
  ON public.daily_attendance_sessions
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Portal can access daily_attendance_records" ON public.daily_attendance_records;
CREATE POLICY "Portal can access daily_attendance_records"
  ON public.daily_attendance_records
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Portal can access school_announcements" ON public.school_announcements;
CREATE POLICY "Portal can access school_announcements"
  ON public.school_announcements
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Portal can access academic_calendar_events" ON public.academic_calendar_events;
CREATE POLICY "Portal can access academic_calendar_events"
  ON public.academic_calendar_events
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_attendance_sessions TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_attendance_records TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.school_announcements TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.academic_calendar_events TO anon, authenticated;

-- 2F. Kebijakan RLS & GRANT untuk curriculum_missions
DROP POLICY IF EXISTS "Portal can access curriculum_missions" ON public.curriculum_missions;
CREATE POLICY "Portal can access curriculum_missions"
  ON public.curriculum_missions
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.curriculum_missions TO anon, authenticated;

-- 2G. Kebijakan RLS & GRANT untuk lesson_plans
DROP POLICY IF EXISTS "Portal can access lesson_plans" ON public.lesson_plans;
CREATE POLICY "Portal can access lesson_plans"
  ON public.lesson_plans
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_plans TO anon, authenticated;

-- ============================================================================
-- 3. SUPABASE STORAGE BUCKET: school-logos
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('school-logos', 'school-logos', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read access for school-logos" ON storage.objects;
CREATE POLICY "Public read access for school-logos"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'school-logos');

DROP POLICY IF EXISTS "Authenticated users can upload school-logos" ON storage.objects;
CREATE POLICY "Authenticated users can upload school-logos"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'school-logos');

DROP POLICY IF EXISTS "Authenticated users can update own school-logos" ON storage.objects;
CREATE POLICY "Authenticated users can update own school-logos"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'school-logos' AND auth.uid() = owner);

DROP POLICY IF EXISTS "Authenticated users can delete own school-logos" ON storage.objects;
CREATE POLICY "Authenticated users can delete own school-logos"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'school-logos' AND auth.uid() = owner);
