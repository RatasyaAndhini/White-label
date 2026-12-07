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
    "learning_journal": true,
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
  role TEXT NOT NULL CHECK (role IN ('ADMIN', 'TUTOR', 'PARENT')),
  assigned_class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  assigned_class_name TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, email)
);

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

-- Tabel student_observations: observasi, absensi, progres misi, & rapor
CREATE TABLE IF NOT EXISTS public.student_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.school_projects(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  mission_name TEXT NOT NULL DEFAULT 'Misi 1',
  attendance_status TEXT NOT NULL DEFAULT 'Hadir' CHECK (attendance_status IN ('Hadir', 'Izin', 'Sakit')),
  observation_notes TEXT NOT NULL DEFAULT '',
  gdrive_photo_url TEXT DEFAULT '',
  is_published_to_parent BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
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

-- 2B. classes: Pemilik/Admin/Tutor bisa kelola kelas; Parent bisa lihat kelas di sekolahnya
DROP POLICY IF EXISTS "Staff can manage classes" ON public.classes;
CREATE POLICY "Staff can manage classes"
  ON public.classes
  FOR ALL
  TO authenticated
  USING (public.is_project_owner_or_staff(project_id))
  WITH CHECK (public.is_project_owner_or_staff(project_id));

DROP POLICY IF EXISTS "Parents can view classes in their school" ON public.classes;
CREATE POLICY "Parents can view classes in their school"
  ON public.classes
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.school_accounts sa
      WHERE sa.project_id = classes.project_id
        AND sa.auth_user_id = auth.uid()
    )
  );

-- 2C. school_accounts: Pemilik/Admin bisa CRUD akun; user bisa lihat akun miliknya sendiri
DROP POLICY IF EXISTS "Admin can manage school_accounts" ON public.school_accounts;
CREATE POLICY "Admin can manage school_accounts"
  ON public.school_accounts
  FOR ALL
  TO authenticated
  USING (public.is_project_owner_or_admin(project_id))
  WITH CHECK (public.is_project_owner_or_admin(project_id));

DROP POLICY IF EXISTS "Users can view own school_account" ON public.school_accounts;
CREATE POLICY "Users can view own school_account"
  ON public.school_accounts
  FOR SELECT
  TO authenticated
  USING (auth_user_id = auth.uid());

-- 2D. students: Pemilik/Admin/Tutor bisa CRUD siswa; Parent HANYA bisa melihat anak miliknya
DROP POLICY IF EXISTS "Owners can manage students in own projects" ON public.students;
DROP POLICY IF EXISTS "Public can view students for shared school portals" ON public.students;
DROP POLICY IF EXISTS "Staff can manage students" ON public.students;
CREATE POLICY "Staff can manage students"
  ON public.students
  FOR ALL
  TO authenticated
  USING (public.is_project_owner_or_staff(project_id))
  WITH CHECK (public.is_project_owner_or_staff(project_id));

DROP POLICY IF EXISTS "Parents can view only linked students" ON public.students;
CREATE POLICY "Parents can view only linked students"
  ON public.students
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.parent_student ps
      WHERE ps.student_id = students.id
        AND ps.parent_auth_user_id = auth.uid()
    )
  );

-- 2E. parent_student: Staff bisa kelola relasi; Parent bisa baca relasi miliknya
DROP POLICY IF EXISTS "Staff can manage parent_student" ON public.parent_student;
CREATE POLICY "Staff can manage parent_student"
  ON public.parent_student
  FOR ALL
  TO authenticated
  USING (public.is_project_owner_or_staff(project_id))
  WITH CHECK (public.is_project_owner_or_staff(project_id));

DROP POLICY IF EXISTS "Parents can view own parent_student links" ON public.parent_student;
CREATE POLICY "Parents can view own parent_student links"
  ON public.parent_student
  FOR SELECT
  TO authenticated
  USING (parent_auth_user_id = auth.uid());

-- 2F. student_observations: Staff bisa CRUD; Parent HANYA bisa melihat observasi yang published untuk anaknya
DROP POLICY IF EXISTS "Owners can manage observations in own projects" ON public.student_observations;
DROP POLICY IF EXISTS "Public can view observations for shared portals" ON public.student_observations;
DROP POLICY IF EXISTS "Staff can manage observations" ON public.student_observations;
CREATE POLICY "Staff can manage observations"
  ON public.student_observations
  FOR ALL
  TO authenticated
  USING (public.is_project_owner_or_staff(project_id))
  WITH CHECK (public.is_project_owner_or_staff(project_id));

DROP POLICY IF EXISTS "Parents can view published observations of linked child" ON public.student_observations;
CREATE POLICY "Parents can view published observations of linked child"
  ON public.student_observations
  FOR SELECT
  TO authenticated
  USING (
    is_published_to_parent = true
    AND EXISTS (
      SELECT 1 FROM public.parent_student ps
      WHERE ps.student_id = student_observations.student_id
        AND ps.parent_auth_user_id = auth.uid()
    )
  );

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
