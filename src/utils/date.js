/**
 * Mengembalikan tanggal lokal saat ini dalam format YYYY-MM-DD (zona waktu lokal / WIB).
 */
export function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Mengembalikan true jika hari ini adalah hari kerja reguler (Senin-Jumat).
 */
export function isWorkday(date = new Date()) {
  const day = date.getDay(); // 0 = Minggu, 6 = Sabtu
  return day >= 1 && day <= 5;
}

/**
 * Mengambil tanggal observasi (YYYY-MM-DD) dari record student_observations.
 */
export function getObservationDateString(obs) {
  if (!obs) return '';
  if (obs.observation_date) return String(obs.observation_date).slice(0, 10);
  if (obs.updated_at) return getLocalDateString(new Date(obs.updated_at));
  return '';
}
