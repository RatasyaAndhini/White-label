import { normalizeSemesterLabel } from './missions';

/**
 * Menghasilkan aksen warna pastel yang elegan & tidak mencolok
 * berdasarkan kata kunci warna pada nama kelas (case-insensitive).
 */
export function getClassAccent(className) {
  const name = String(className || '').toLowerCase();

  if (name.includes('red') || name.includes('merah')) {
    return {
      borderLeftClass: 'border-l-4 border-l-rose-400',
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
      dotClass: 'bg-rose-500',
    };
  }
  if (name.includes('purple') || name.includes('ungu') || name.includes('violet')) {
    return {
      borderLeftClass: 'border-l-4 border-l-purple-400',
      badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
      dotClass: 'bg-purple-500',
    };
  }
  if (name.includes('yellow') || name.includes('kuning') || name.includes('amber')) {
    return {
      borderLeftClass: 'border-l-4 border-l-amber-400',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
      dotClass: 'bg-amber-500',
    };
  }
  if (name.includes('blue') || name.includes('biru') || name.includes('sky')) {
    return {
      borderLeftClass: 'border-l-4 border-l-sky-400',
      badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
      dotClass: 'bg-sky-500',
    };
  }
  if (name.includes('green') || name.includes('hijau') || name.includes('emerald')) {
    return {
      borderLeftClass: 'border-l-4 border-l-emerald-400',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dotClass: 'bg-emerald-500',
    };
  }
  if (name.includes('orange') || name.includes('oranye') || name.includes('jingga')) {
    return {
      borderLeftClass: 'border-l-4 border-l-orange-400',
      badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
      dotClass: 'bg-orange-500',
    };
  }

  return {
    borderLeftClass: 'border-l-4 border-l-slate-300',
    badgeClass: 'bg-slate-50 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-400',
  };
}

/**
 * Palet pastel lembut & profesional untuk membedakan Semester 1 & Semester 2.
 */
export function getSemesterStyle(rawSemester) {
  const sem = normalizeSemesterLabel(rawSemester);
  if (sem === 'Semester 2') {
    return {
      label: 'Semester 2',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      borderTopClass: 'border-t-2 border-t-emerald-300',
      activeFilterClass: 'bg-emerald-600 text-white shadow-xs',
      dotClass: 'bg-emerald-500',
    };
  }
  if (sem === 'Semester 1') {
    return {
      label: 'Semester 1',
      badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
      borderTopClass: 'border-t-2 border-t-sky-300',
      activeFilterClass: 'bg-sky-600 text-white shadow-xs',
      dotClass: 'bg-sky-500',
    };
  }
  return {
    label: rawSemester || '-',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    borderTopClass: '',
    activeFilterClass: 'bg-white text-slate-900 shadow-xs',
    dotClass: 'bg-slate-400',
  };
}
