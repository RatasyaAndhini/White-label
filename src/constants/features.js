export const FEATURE_MODULES = [
  {
    key: 'dashboard',
    label: 'Dashboard Sekolah',
    shortLabel: 'Dashboard',
    description:
      'Ringkasan harian, jadwal eksplorasi, statistik kelas & siswa yang perlu diobservasi.',
    iconName: 'LayoutDashboard',
  },
  {
    key: 'curriculum',
    label: 'Curriculum & Learning Pathway',
    shortLabel: 'Curriculum',
    description:
      'Kurikulum bertingkat Level 0–3, filter semester, dan unit pembelajaran.',
    iconName: 'BookOpen',
  },
  {
    key: 'lesson_planner',
    label: 'Lesson Planner',
    shortLabel: 'Lesson Planner',
    description:
      'Kalender jadwal misi/aktivitas bulanan, mingguan, dan cetak PDF.',
    iconName: 'Calendar',
  },
  {
    key: 'observation_checklist',
    label: 'Observation & Checklist',
    shortLabel: 'Observation & Checklist',
    description:
      'Evaluasi siswa, absensi, dan input tautan dokumentasi Google Drive langsung per item observasi.',
    iconName: 'ClipboardCheck',
  },
  {
    key: 'learning_journal',
    label: 'Learning Journal (Rapor)',
    shortLabel: 'Learning Journal',
    description:
      'Dokumen rapor ekstrakurikuler resmi lengkap dengan Learning Objectives dan Skills & Abilities.',
    iconName: 'FileSpreadsheet',
  },
  {
    key: 'manage_accounts',
    label: 'Manage Accounts',
    shortLabel: 'Manage Accounts',
    description:
      'Kelola data akun Admin, Tutor/Guru, dan Orang Tua.',
    iconName: 'Users',
  },
  {
    key: 'parent_portal',
    label: 'Parent Portal (/p/:slug)',
    shortLabel: 'Parent Portal',
    description:
      'Link terpisah khusus Orang Tua berisi Child Portfolio, Learning Garden, Attendance, Skill Ladder, dan Learning Journal.',
    iconName: 'Globe',
  },
];

export const DEFAULT_ENABLED_FEATURES = {
  dashboard: true,
  curriculum: true,
  lesson_planner: true,
  observation_checklist: true,
  learning_journal: true,
  manage_accounts: true,
  parent_portal: true,
};

export const THEME_PRESETS = [
  { name: 'Indigo', value: '#4f46e5' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Sky Blue', value: '#0284c7' },
  { name: 'Violet', value: '#7c3aed' },
  { name: 'Rose', value: '#e11d48' },
  { name: 'Amber', value: '#d97706' },
];

export const MISSION_OPTIONS = Array.from(
  { length: 12 },
  (_, index) => `Misi ${index + 1}`
);

export const ATTENDANCE_OPTIONS = ['Hadir', 'Izin', 'Sakit'];

export function isValidGoogleDriveUrl(url) {
  if (!url || !url.trim()) return true;
  try {
    const parsed = new URL(url.trim());
    const validHosts = [
      'drive.google.com',
      'docs.google.com',
      'photos.google.com',
    ];
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      validHosts.some(
        (host) => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`)
      )
    );
  } catch {
    return false;
  }
}

export function countEnabledFeatures(enabledFeatures = {}) {
  return FEATURE_MODULES.filter((mod) => Boolean(enabledFeatures?.[mod.key])).length;
}
