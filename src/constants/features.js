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
      'Kurikulum & manajemen kelas yang sinkron otomatis ke dropdown header.',
    iconName: 'BookOpen',
  },
  {
    key: 'lesson_planner',
    label: 'Lesson Planner',
    shortLabel: 'Lesson Planner',
    description:
      'Kalender jadwal misi/aktivitas harian, mingguan, bulanan, tahunan, dan cetak PDF.',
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
    key: 'daily_attendance',
    label: 'Absensi Harian & Rekap Kehadiran',
    shortLabel: 'Absensi Harian',
    description:
      'Guru menginput kehadiran harian & materi per kelas; otomatis ter-update di Portal Orang Tua.',
    iconName: 'CalendarCheck2',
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
    key: 'info_calendar',
    label: 'Info & Kalender Sekolah',
    shortLabel: 'Info & Kalender',
    description:
      'Modul terpadu Papan Pengumuman & Kalender Akademik 1 Semester (Admin kelola; Guru & Orang Tua pantau).',
    iconName: 'CalendarRange',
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
    label: 'Parent Portal',
    shortLabel: 'Parent Portal',
    description:
      'Tampilan khusus Orang Tua berisi Child Portfolio, Kehadiran Harian, Learning Garden, & Rapor.',
    iconName: 'Globe',
  },
];

export const DEFAULT_ENABLED_FEATURES = {
  dashboard: true,
  curriculum: true,
  lesson_planner: true,
  observation_checklist: true,
  daily_attendance: true,
  learning_journal: true,
  info_calendar: true,
  manage_accounts: true,
  parent_portal: true,
};

export function isInfoCalendarEnabled(features = {}) {
  if (!features) return true;
  if (features.info_calendar !== undefined) {
    return Boolean(features.info_calendar);
  }
  // Backward-compatible untuk project lama yang menyimpan key terpisah
  return (
    features.school_announcements !== false ||
    features.academic_calendar !== false
  );
}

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

export const DAILY_ATTENDANCE_STATUSES = ['Hadir', 'Sakit', 'Izin', 'Alpha'];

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
  return FEATURE_MODULES.filter((mod) => {
    if (mod.key === 'info_calendar') {
      return isInfoCalendarEnabled(enabledFeatures);
    }
    return Boolean(enabledFeatures?.[mod.key]);
  }).length;
}
