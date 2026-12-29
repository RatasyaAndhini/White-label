/**
 * Normalizes any attendance status input (ID/EN/typos) into canonical DB value:
 * 'Hadir' | 'Sakit' | 'Izin' | 'Alpha'
 */
export function normalizeAttendanceStatus(rawStatus, fallback = 'Hadir') {
  const val = String(rawStatus ?? '')
    .trim()
    .toLowerCase();
  if (!val) return fallback;
  if (val === 'hadir' || val === 'present') return 'Hadir';
  if (val === 'sakit' || val === 'sick') return 'Sakit';
  if (val === 'izin' || val === 'excused') return 'Izin';
  if (val === 'alpha' || val === 'alfa' || val === 'absent') return 'Alpha';
  return fallback;
}
