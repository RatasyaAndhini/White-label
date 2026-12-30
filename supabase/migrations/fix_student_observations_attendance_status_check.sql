-- Safe, idempotent migration for public.student_observations.attendance_status
-- 1. Inspect existing check constraints on public.student_observations
SELECT conname, pg_get_constraintdef(oid) AS constraint_def
FROM pg_constraint
WHERE conrelid = 'public.student_observations'::regclass
  AND contype = 'c';

-- 2. Drop ALL check constraints referencing attendance_status (including duplicates)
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

-- 3. Normalize existing rows cleanly
UPDATE public.student_observations
SET attendance_status = CASE
  WHEN lower(trim(attendance_status)) IN ('hadir', 'present') THEN 'Hadir'
  WHEN lower(trim(attendance_status)) IN ('sakit', 'sick') THEN 'Sakit'
  WHEN lower(trim(attendance_status)) IN ('izin', 'excused') THEN 'Izin'
  WHEN lower(trim(attendance_status)) IN ('alpha', 'alfa', 'absent') THEN 'Alpha'
  ELSE 'Hadir'
END
WHERE attendance_status IS NOT NULL;

-- 4. Re-add unified check constraint allowing NULL and ID/EN variants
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
