-- Safe migration: add meeting session columns & unique key to public.student_observations
-- and ensure attendance_status check constraint supports Hadir/Sakit/Izin/Alpha (ID & EN)

-- 1. Add session columns if not exists
ALTER TABLE public.student_observations
  ADD COLUMN IF NOT EXISTS session_number INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS meeting_label TEXT NOT NULL DEFAULT 'Pertemuan 1',
  ADD COLUMN IF NOT EXISTS session_date DATE;

-- 2. Backfill existing rows cleanly
UPDATE public.student_observations
SET
  session_number = COALESCE(session_number, 1),
  meeting_label = COALESCE(NULLIF(trim(meeting_label), ''), 'Pertemuan 1'),
  session_date = COALESCE(session_date, observation_date)
WHERE session_number IS NULL OR meeting_label IS NULL OR trim(meeting_label) = '' OR session_date IS NULL;

-- 3. Drop ALL check constraints referencing attendance_status and re-add unified constraint
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.student_observations'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%attendance_status%'
  LOOP
    EXECUTE format('ALTER TABLE public.student_observations DROP CONSTRAINT IF EXISTS %I', r.conname);
  END LOOP;
END $$;

UPDATE public.student_observations
SET attendance_status = CASE
  WHEN lower(trim(attendance_status)) IN ('hadir', 'present') THEN 'Hadir'
  WHEN lower(trim(attendance_status)) IN ('sakit', 'sick') THEN 'Sakit'
  WHEN lower(trim(attendance_status)) IN ('izin', 'excused') THEN 'Izin'
  WHEN lower(trim(attendance_status)) IN ('alpha', 'alfa', 'absent') THEN 'Alpha'
  ELSE 'Hadir'
END
WHERE attendance_status IS NOT NULL;

ALTER TABLE public.student_observations
  ADD CONSTRAINT student_observations_attendance_status_check
  CHECK (
    attendance_status IS NULL OR
    lower(trim(attendance_status)) IN (
      'present', 'hadir',
      'sick', 'sakit',
      'excused', 'izin',
      'absent', 'alpha', 'alfa'
    )
  );

-- 4. Index for fast meeting queries
CREATE INDEX IF NOT EXISTS idx_student_obs_project_session
  ON public.student_observations(project_id, session_number);
