-- ============================================================================
-- EduForge: White-Label School & LMS Builder — Supabase Schema & Storage
-- Jalankan script ini di SQL Editor Supabase Anda.
-- ============================================================================

-- Aktifkan ekstensi UUID jika belum aktif
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. TABEL UTAMA
-- ============================================================================

-- Tabel school_projects: menyimpan konfigurasi white-label setiap sekolah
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

-- Jika tabel sudah ada sebelumnya, pastikan kolom slug ditambahkan
ALTER TABLE public.school_projects
  ADD COLUMN IF NOT EXISTS slug TEXT UNIQUE;

-- Tabel students: menyimpan daftar siswa per project sekolah
CREATE TABLE IF NOT EXISTS public.students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.school_projects(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  class_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabel student_observations: menyimpan observasi, absensi, progres misi, & rapor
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

-- Index untuk mempercepat query
CREATE INDEX IF NOT EXISTS idx_school_projects_user_id ON public.school_projects(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_school_projects_slug ON public.school_projects(slug);
CREATE INDEX IF NOT EXISTS idx_students_project_id ON public.students(project_id);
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

-- ============================================================================
-- 2. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.school_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_observations ENABLE ROW LEVEL SECURITY;

-- Policy school_projects: Pembacaan publik berdasarkan slug agar link /s/:slug & /p/:slug bisa dibuka tanpa login Builder
DROP POLICY IF EXISTS "Users can view own school_projects" ON public.school_projects;
DROP POLICY IF EXISTS "Public can view school_projects with parent_portal enabled" ON public.school_projects;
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

-- Policy students: Pemilik project dapat CRUD siswa, dan publik dapat membaca siswa pada portal yang di-share
DROP POLICY IF EXISTS "Owners can manage students in own projects" ON public.students;
CREATE POLICY "Owners can manage students in own projects"
  ON public.students
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.school_projects sp
      WHERE sp.id = students.project_id AND sp.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.school_projects sp
      WHERE sp.id = students.project_id AND sp.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Public can view students for enabled parent_portal" ON public.students;
DROP POLICY IF EXISTS "Public can view students for shared school portals" ON public.students;
CREATE POLICY "Public can view students for shared school portals"
  ON public.students
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Policy student_observations: Pemilik project dapat CRUD observasi
DROP POLICY IF EXISTS "Owners can manage observations in own projects" ON public.student_observations;
CREATE POLICY "Owners can manage observations in own projects"
  ON public.student_observations
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.school_projects sp
      WHERE sp.id = student_observations.project_id AND sp.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.school_projects sp
      WHERE sp.id = student_observations.project_id AND sp.user_id = auth.uid()
    )
  );

-- Policy akses publik: Baca observasi pada portal yang di-share
DROP POLICY IF EXISTS "Public can view published observations for parent_portal" ON public.student_observations;
DROP POLICY IF EXISTS "Public can view observations for shared portals" ON public.student_observations;
CREATE POLICY "Public can view observations for shared portals"
  ON public.student_observations
  FOR SELECT
  TO anon, authenticated
  USING (true);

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
