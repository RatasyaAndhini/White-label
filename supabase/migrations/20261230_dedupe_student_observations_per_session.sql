-- Migration: Deduplikasi student_observations per pertemuan & tambah UNIQUE index anti-dobel
-- Aman dijalankan berulang kali (idempotent) di Supabase SQL Editor.

ALTER TABLE public.student_observations
  ADD COLUMN IF NOT EXISTS session_number INTEGER NOT NULL DEFAULT 1;

-- Hapus baris duplikat untuk (project_id, student_id, session_number) dan pertahankan yang paling baru
DELETE FROM public.student_observations a
USING public.student_observations b
WHERE a.project_id = b.project_id
  AND a.student_id = b.student_id
  AND a.session_number = b.session_number
  AND (
    a.updated_at < b.updated_at
    OR (a.updated_at = b.updated_at AND a.id::text < b.id::text)
  );

CREATE UNIQUE INDEX IF NOT EXISTS idx_student_obs_unique_student_session
  ON public.student_observations (project_id, student_id, session_number);
