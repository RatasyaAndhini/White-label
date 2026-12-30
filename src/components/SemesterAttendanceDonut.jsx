import { useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { getObservationDateString } from '../utils/date';
import { formatMissionLabel } from '../utils/missions';
import { normalizeAttendanceStatus } from '../utils/attendance';

function normalizeSemesterFromText(raw) {
  const val = String(raw || '').trim().toLowerCase();
  if (!val) return null;
  if (val.includes('1') || val.includes('ganjil') || val.includes('odd')) {
    return 1;
  }
  if (val.includes('2') || val.includes('genap') || val.includes('even')) {
    return 2;
  }
  return null;
}

function getSemesterFromDateStr(dateStr) {
  const parts = String(dateStr || '').split('-');
  const month = Number(parts[1]);
  if (!month || Number.isNaN(month)) return 1;
  // Juli–Desember => Semester 1, Januari–Juni => Semester 2
  return month >= 7 ? 1 : 2;
}

function getInitialSemester() {
  const month = new Date().getMonth() + 1;
  return month >= 7 ? 1 : 2;
}

export default function SemesterAttendanceDonut({
  observations = [],
  attendanceRecords = [],
  missions = [],
  studentId,
  size = 132,
  showSwitcher = true,
  initialSemester,
}) {
  const { t } = useLanguage();
  const [selectedSemester, setSelectedSemester] = useState(
    () => initialSemester || getInitialSemester()
  );

  // Hitung rekap per semester (deduped per tanggal)
  const semesterStats = useMemo(() => {
    const bySem = {
      1: new Map(), // date -> status
      2: new Map(),
    };

    const resolveSemesterForObs = (obs) => {
      if (obs.project_id && obs.id) {
        try {
          const savedSem = localStorage.getItem(
            `obs_sem_${obs.project_id}_${obs.id}`
          );
          const fromSaved = normalizeSemesterFromText(savedSem);
          if (fromSaved) return fromSaved;
        } catch {
          // ignore storage errors
        }
      }
      const mName = String(obs.mission_name || '').trim().toLowerCase();
      if (mName && missions.length > 0) {
        const matched = missions.find((m) => {
          const full = formatMissionLabel(m).toLowerCase();
          const title = String(m.title || '').trim().toLowerCase();
          const num = String(m.mission_number || '').trim().toLowerCase();
          return (
            mName === full ||
            (title && mName.includes(title)) ||
            (num && (mName === num || mName.startsWith(`${num}:`)))
          );
        });
        const fromMission = normalizeSemesterFromText(matched?.semester);
        if (fromMission) return fromMission;
      }
      if (mName.includes('semester 1') || mName.includes('ganjil')) return 1;
      if (mName.includes('semester 2') || mName.includes('genap')) return 2;
      return getSemesterFromDateStr(getObservationDateString(obs));
    };

    // 1. Dari daily_attendance_records
    for (const r of attendanceRecords ?? []) {
      if (studentId && r?.student_id !== studentId) continue;
      const d = String(r?.attendance_date || '').slice(0, 10);
      if (!d || !r?.status) continue;
      const sem = getSemesterFromDateStr(d);
      bySem[sem].set(`date:${d}`, normalizeAttendanceStatus(r.status));
    }

    // 2. Dari student_observations (urutkan dari terlama ke terbaru, dedup per pertemuan unik)
    const sortedObs = [...(observations ?? [])].sort(
      (a, b) =>
        new Date(a?.updated_at || a?.observation_date || 0).getTime() -
        new Date(b?.updated_at || b?.observation_date || 0).getTime()
    );
    for (const o of sortedObs) {
      if (studentId && o?.student_id !== studentId) continue;
      const d = getObservationDateString(o);
      if (!d || !o?.attendance_status) continue;
      const sem = resolveSemesterForObs(o);
      const sessionKey = o?.session_number
        ? `session:${o.session_number}`
        : `date:${d}`;
      bySem[sem].set(sessionKey, normalizeAttendanceStatus(o.attendance_status));
    }

    const summarize = (dateMap) => {
      const counts = { Hadir: 0, Sakit: 0, Izin: 0, Alpha: 0 };
      for (const st of dateMap.values()) {
        if (counts[st] !== undefined) counts[st] += 1;
      }
      const total = counts.Hadir + counts.Sakit + counts.Izin + counts.Alpha;
      return { counts, total };
    };

    return {
      1: summarize(bySem[1]),
      2: summarize(bySem[2]),
    };
  }, [observations, attendanceRecords, missions, studentId]);

  const active = semesterStats[selectedSemester];
  const { counts, total } = active;

  const pct = (val) => (total > 0 ? Math.round((val / total) * 100) : 0);

  const segments = [
    { key: 'Hadir', label: t('statusHadir'), value: counts.Hadir, color: '#059669' },
    { key: 'Sakit', label: t('statusSakit'), value: counts.Sakit, color: '#0284c7' },
    { key: 'Izin', label: t('statusIzin'), value: counts.Izin, color: '#d97706' },
    { key: 'Alpha', label: t('statusAlpha'), value: counts.Alpha, color: '#e11d48' },
  ];

  const strokeWidth = Math.max(12, Math.round(size * 0.13));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Hitung dashoffset kumulatif untuk tiap segmen
  const arcData = useMemo(() => {
    let offset = 0;
    return [
      { key: 'Hadir', value: counts.Hadir, color: '#059669' },
      { key: 'Sakit', value: counts.Sakit, color: '#0284c7' },
      { key: 'Izin', value: counts.Izin, color: '#d97706' },
      { key: 'Alpha', value: counts.Alpha, color: '#e11d48' },
    ].map((seg) => {
      const length = total > 0 ? (seg.value / total) * circumference : 0;
      const currentOffset = offset;
      offset += length;
      return { ...seg, length, offset: currentOffset };
    });
  }, [counts.Hadir, counts.Sakit, counts.Izin, counts.Alpha, total, circumference]);

  const hadirPct = pct(counts.Hadir);

  return (
    <div className="space-y-4">
      {showSwitcher && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
            {t('attendancePercentage')}
          </p>
          <div className="inline-flex rounded-xl bg-slate-100 p-0.5">
            {[1, 2].map((sem) => {
              const activeSem = selectedSemester === sem;
              return (
                <button
                  key={sem}
                  type="button"
                  onClick={() => setSelectedSemester(sem)}
                  className={`btn-tactile rounded-lg px-3 py-1 text-xs font-semibold ${
                    activeSem
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {sem === 1 ? t('semester1') : t('semester2')}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center gap-5">
        {/* SVG Donut Chart */}
        <div
          className="relative shrink-0 flex items-center justify-center"
          style={{ width: size, height: size }}
        >
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90"
          >
            {/* Neutral Track */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth={strokeWidth}
            />
            {total > 0 &&
              arcData.map((seg) =>
                seg.value > 0 ? (
                  <circle
                    key={seg.key}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={strokeWidth}
                    strokeLinecap="butt"
                    strokeDasharray={`${seg.length} ${circumference}`}
                    strokeDashoffset={-seg.offset}
                    style={{
                      transition:
                        'stroke-dasharray 0.7s cubic-bezier(0.16, 1, 0.3, 1), stroke-dashoffset 0.7s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  />
                ) : null
              )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xl font-extrabold text-slate-900 leading-none">
              {hadirPct}%
            </span>
            <span className="text-[10px] font-semibold text-slate-500 mt-1">
              {t('statusHadir')}
            </span>
          </div>
        </div>

        {/* Legenda & Rincian Lengkap (Selalu tampil ke-4 status) */}
        <div className="flex-1 w-full space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {segments.map((seg) => (
              <div
                key={seg.key}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="font-semibold text-slate-700 truncate">
                    {seg.label}
                  </span>
                </div>
                <span className="font-bold text-slate-900 shrink-0 tabular-nums">
                  {pct(seg.value)}% ({seg.value}x)
                </span>
              </div>
            ))}
          </div>
          {total === 0 && (
            <p className="text-[11px] text-slate-400 italic text-center sm:text-left">
              {t('noAttendanceInSemester')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
