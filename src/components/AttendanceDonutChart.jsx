import { useLanguage } from '../context/LanguageContext';

export default function AttendanceDonutChart({
  present = 0,
  excused = 0,
  sick = 0,
  absent = 0,
  size = 116,
  label = 'Attendance',
}) {
  const { t } = useLanguage();
  const total = present + excused + sick + absent;
  const radius = 40;
  const circumference = 2 * Math.PI * radius;

  const presentPct = total > 0 ? (present / total) * 100 : 0;
  const excusedPct = total > 0 ? (excused / total) * 100 : 0;
  const sickPct = total > 0 ? (sick / total) * 100 : 0;
  const absentPct = total > 0 ? (absent / total) * 100 : 0;

  const presentLen = (presentPct / 100) * circumference;
  const excusedLen = (excusedPct / 100) * circumference;
  const sickLen = (sickPct / 100) * circumference;
  const absentLen = (absentPct / 100) * circumference;

  return (
    <div className="flex items-center gap-4">
      <div
        className="relative flex items-center justify-center shrink-0"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="transparent"
            stroke="#e2e8f0"
            strokeWidth="12"
          />
          {total > 0 && (
            <>
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="transparent"
                stroke="#10b981"
                strokeWidth="12"
                strokeDasharray={`${presentLen} ${circumference}`}
                strokeDashoffset={0}
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="transparent"
                stroke="#0284c7"
                strokeWidth="12"
                strokeDasharray={`${sickLen} ${circumference}`}
                strokeDashoffset={-presentLen}
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="transparent"
                stroke="#f59e0b"
                strokeWidth="12"
                strokeDasharray={`${excusedLen} ${circumference}`}
                strokeDashoffset={-(presentLen + sickLen)}
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="transparent"
                stroke="#e11d48"
                strokeWidth="12"
                strokeDasharray={`${absentLen} ${circumference}`}
                strokeDashoffset={-(presentLen + sickLen + excusedLen)}
              />
            </>
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-base font-bold text-slate-900">
            {total > 0 ? `${Math.round(presentPct)}%` : '0%'}
          </span>
          <span className="text-[10px] font-medium text-slate-400">
            {label}
          </span>
        </div>
      </div>

      <div className="space-y-1 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
          <span className="text-slate-600">{t('statusHadir')}:</span>
          <span className="font-semibold text-slate-900">
            {present} ({Math.round(presentPct)}%)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-600 shrink-0" />
          <span className="text-slate-600">{t('statusSakit')}:</span>
          <span className="font-semibold text-slate-900">
            {sick} ({Math.round(sickPct)}%)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
          <span className="text-slate-600">{t('statusIzin')}:</span>
          <span className="font-semibold text-slate-900">
            {excused} ({Math.round(excusedPct)}%)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-600 shrink-0" />
          <span className="text-slate-600">{t('statusAlpha')}:</span>
          <span className="font-semibold text-slate-900">
            {absent} ({Math.round(absentPct)}%)
          </span>
        </div>
      </div>
    </div>
  );
}
