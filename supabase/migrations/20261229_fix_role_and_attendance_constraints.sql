-- Safe migration: normalize existing rows & update CHECK constraints for
-- public.school_accounts (role) and public.student_observations (attendance_status)

-- 1. Fix school_accounts_role_check
ALTER TABLE public.school_accounts
  DROP CONSTRAINT IF EXISTS school_accounts_role_check;

UPDATE public.school_accounts
SET role = CASE
  WHEN lower(trim(role)) IN ('admin', 'administrator') THEN 'ADMIN'
  WHEN lower(trim(role)) IN ('astor', 'asisten_tutor', 'assistant_tutor') THEN 'ASTOR'
  WHEN lower(trim(role)) IN ('tutor', 'guru', 'teacher', 'facilitator') THEN 'TUTOR'
  WHEN lower(trim(role)) IN ('parent', 'orang_tua', 'orang tua', 'wali') THEN 'PARENT'
  ELSE 'TUTOR'
END
WHERE role IS NOT NULL;

ALTER TABLE public.school_accounts
  ADD CONSTRAINT school_accounts_role_check
  CHECK (
    role IN (
      'ADMIN', 'TUTOR', 'ASTOR', 'ASSISTANT_TUTOR', 'GURU', 'PARENT',
      'admin', 'tutor', 'astor', 'assistant_tutor', 'parent'
    )
  );

-- 2. Fix student_observations_attendance_status_check
ALTER TABLE public.student_observations
  DROP CONSTRAINT IF EXISTS student_observations_attendance_status_check;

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
    attendance_status IN (
      'Hadir', 'Sakit', 'Izin', 'Alpha',
      'present', 'hadir', 'sick', 'sakit', 'excused', 'izin', 'absent', 'alpha', 'alfa'
    )
  );
