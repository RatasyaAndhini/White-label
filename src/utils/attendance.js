import { toTitleCase } from './text';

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

const DEFAULT_NOTES_ID = {
  Hadir: 'Peserta hadir dan mengikuti pembelajaran hari ini.',
  Sakit: 'Peserta tidak dapat mengikuti pembelajaran ini karena sakit.',
  Izin: 'Peserta tidak dapat mengikuti pembelajaran ini karena izin.',
  Alpha: 'Peserta tidak dapat mengikuti pembelajaran ini tanpa keterangan.',
};

const DEFAULT_NOTES_EN = {
  Hadir: "Student attended and participated in today's learning session.",
  Sakit: 'Student was unable to attend this session due to illness.',
  Izin: 'Student was unable to attend this session with permission.',
  Alpha: 'Student was absent from this session without prior notice.',
};

export function getDefaultAttendanceNote(rawStatus, isEn = false) {
  const canonical = normalizeAttendanceStatus(rawStatus);
  return isEn ? DEFAULT_NOTES_EN[canonical] : DEFAULT_NOTES_ID[canonical];
}

const ALL_DEFAULT_NOTES = new Set([
  ...Object.values(DEFAULT_NOTES_ID),
  ...Object.values(DEFAULT_NOTES_EN),
]);

export function isDefaultAttendanceNote(text = '') {
  const trimmed = String(text || '').trim();
  if (!trimmed) return true;
  return ALL_DEFAULT_NOTES.has(trimmed);
}

/**
 * Cleans repeated prefixes/uppercase noise in mission titles, e.g.:
 * "Misi Rinjani: MISI RINJANI: MENJAGA JALUR RUSA" -> "Misi Rinjani: Menjaga Jalur Rusa"
 */
export function normalizeMissionTitleForNote(rawMission = '') {
  const raw = String(rawMission || '').trim();
  if (!raw) return '';
  const segments = raw
    .split(':')
    .map((part) => toTitleCase(part))
    .filter(Boolean);
  const deduped = [];
  const seen = new Set();
  for (const seg of segments) {
    const key = seg.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(seg);
  }
  return deduped.join(': ');
}

/**
 * Generates a locked, read-only attendance summary sentence including
 * student name and normalized active mission title (ID / EN).
 */
export function getLockedAttendanceSummary(
  rawStatus,
  studentName = '',
  missionTitle = '',
  isEn = false
) {
  const canonical = normalizeAttendanceStatus(rawStatus);
  const name =
    toTitleCase(studentName) || (isEn ? 'Student' : 'Peserta');
  const mission = normalizeMissionTitleForNote(missionTitle);

  if (isEn) {
    if (canonical === 'Hadir') {
      return mission
        ? `${name} attended and enthusiastically participated in mission ${mission} today.`
        : `${name} attended and enthusiastically participated in today's learning session.`;
    }
    if (canonical === 'Sakit') {
      return mission
        ? `${name} was unable to join mission ${mission} today due to illness. Wishing a speedy recovery.`
        : `${name} was unable to join today's learning session due to illness. Wishing a speedy recovery.`;
    }
    if (canonical === 'Izin') {
      return mission
        ? `${name} was unable to join mission ${mission} today with permission.`
        : `${name} was unable to join today's learning session with permission.`;
    }
    return mission
      ? `${name} did not attend mission ${mission} today without prior notice.`
      : `${name} did not attend today's learning session without prior notice.`;
  }

  if (canonical === 'Hadir') {
    return mission
      ? `${name} hadir dan mengikuti pembelajaran pada misi ${mission} dengan antusias hari ini.`
      : `${name} hadir dan mengikuti pembelajaran dengan antusias hari ini.`;
  }
  if (canonical === 'Sakit') {
    return mission
      ? `${name} tidak dapat mengikuti pembelajaran pada misi ${mission} hari ini karena sakit. Semoga lekas pulih.`
      : `${name} tidak dapat mengikuti pembelajaran hari ini karena sakit. Semoga lekas pulih.`;
  }
  if (canonical === 'Izin') {
    return mission
      ? `${name} tidak dapat mengikuti pembelajaran pada misi ${mission} hari ini karena izin.`
      : `${name} tidak dapat mengikuti pembelajaran hari ini karena izin.`;
  }
  return mission
    ? `${name} tidak mengikuti pembelajaran pada misi ${mission} hari ini tanpa keterangan.`
    : `${name} tidak mengikuti pembelajaran hari ini tanpa keterangan.`;
}
