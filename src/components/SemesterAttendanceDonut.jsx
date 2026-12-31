import { useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { getObservationDateString } from '../utils/date';
import {
  getSemesterFromDateStr,
  resolveObservationSemesterNumber,
} from '../utils/missions';
import { normalizeAttendanceStatus } from '../utils/attendance';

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
  showSwitcher = false,
  semester,
  initialSemester,
}) {
  const { t } = useLanguage();
  const [internalSemester, setInternalSemester] = useState(
    () => initialSemester || getInitialSemester()
  );
  const selectedSemester =
    semester === 1 || semester === 2 ? semester : internalSemester;

  // Hitung rekap per semester (deduped per tanggal)
  const semesterStats = useMemo(() => {
    const bySem = {
      1: new Map(), // session/date -> status
      2: new Map(),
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
      const sem = resolveObservationSemesterNumber(o, missions);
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
    {
      key: 'Hadir',
      label: t('statusHadir'),
      value: counts.Hadir,
      color: '#059669',
      cardCls: 'border-emerald-200/80 bg-emerald-50/60 text-emerald-900',
      pctCls: 'text-emerald-700',
    },
    {
      key: 'Sakit',
      label: t('statusSakit'),
      value: counts.Sakit,
      color: '#0284c7',
      cardCls: 'border-sky-200/80 bg-sky-50/60 text-sky-900',
      pctCls: 'text-sky-700',
    },
    {
      key: 'Izin',
      label: t('statusIzin'),
      value: counts.Izin,
      color: '#d97706',
      cardCls: 'border-amber-200/80 bg-amber-50/60 text-amber-900',
      pctCls: 'text-amber-700',
    },
    {
      key: 'Alpha',
      label: t('statusAlpha'),
      value: counts.Alpha,
      color: '#e11d48',
      cardCls: 'border-rose-200/80 bg-rose-50/60 text-rose-900',
      pctCls: 'text-rose-700',
    },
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
          {t('attendancePercentage')} — {selectedSemester === 1 ? t('semester1') : t('semester2')}
        </p>
        {showSwitcher && !(semester === 1 || semester === 2) && (
          <div className="inline-flex rounded-xl bg-slate-100 p-0.5">
            {[1, 2].map((sem) => {
              const activeSem = selectedSemester === sem;
              return (
                <button
                  key={sem}
                  type="button"
                  onClick={() => setInternalSemester(sem)}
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
        )}
      </div>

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

        {/* Legenda & Rincian Lengkap (Selalu tampil ke-4 status dengan hierarki 0x & 0% jelas) */}
        <div className="flex-1 w-full space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            {segments.map((seg) => (
              <div
                key={seg.key}
                className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 ${seg.cardCls}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="text-xs font-semibold truncate">
                    {seg.label}
                  </span>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <p className="text-sm font-extrabold leading-tight">
                    {seg.value}x
                  </p>
                  <p className={`text-[11px] font-semibold leading-tight ${seg.pctCls}`}>
                    {pct(seg.value)}%
                  </p>
                </div>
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
