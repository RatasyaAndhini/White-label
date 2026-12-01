export const FEATURE_MODULES = [
  {
    key: 'kanal_rapat',
    label: 'Kanal Rapat & Pengumuman',
    shortLabel: 'Kanal Rapat',
    description:
      'Ruang koordinasi guru/staf, agenda rapat, dan papan pengumuman internal sekolah.',
    iconName: 'Megaphone',
  },
  {
    key: 'observasi_rapor',
    label: 'Observasi & Rapor Siswa (LMS)',
    shortLabel: 'Observasi & Rapor',
    description:
      'Input perkembangan misi/modul siswa, absensi, catatan observasi, dan integrasi foto kegiatan.',
    iconName: 'ClipboardCheck',
  },
  {
    key: 'parent_portal',
    label: 'Parent Portal (Portal Orang Tua)',
    shortLabel: 'Parent Portal',
    description:
      'Halaman akses khusus orang tua untuk melihat hasil akhir/rapor anak di pusat aktivitas tanpa akses admin.',
    iconName: 'Users',
  },
  {
    key: 'manajemen_kelas',
    label: 'Manajemen Kelas & Siswa',
    shortLabel: 'Manajemen Kelas',
    description:
      'Data kelas, daftar siswa aktif, dan penugasan guru/tutor per kelompok belajar.',
    iconName: 'GraduationCap',
  },
  {
    key: 'jadwal_materi',
    label: 'Bank Materi & Jadwal',
    shortLabel: 'Materi & Jadwal',
    description:
      'Distribusi materi pembelajaran, modul PDF/video, dan jadwal kegiatan harian.',
    iconName: 'BookOpen',
  },
];

export const DEFAULT_ENABLED_FEATURES = {
  kanal_rapat: true,
  observasi_rapor: true,
  parent_portal: true,
  manajemen_kelas: true,
  jadwal_materi: true,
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
  if (!url || !url.trim()) return true; // opsional jika kosong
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
