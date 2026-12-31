import {
  BookOpen,
  Calendar,
  CalendarRange,
  ClipboardCheck,
  ClipboardList,
  Clock,
  FileCheck2,
  FileSpreadsheet,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import {
  getLocalDateString,
  getObservationDateString,
  isWorkday,
} from '../../utils/date';
import {
  getSemesterFromDateStr,
  resolveObservationSemesterNumber,
} from '../../utils/missions';

export default function PortalDashboardTab({
  role,
  schoolName,
  themeColor,
  students,
  observations,
  missions = [],
  lessonPlans = [],
  selectedClass,
  activeSemester = 1,
  onNavigateTab,
  onQuickLogStudent,
}) {
  const { lang, t } = useLanguage();
  const isEn = lang === 'EN';
  const greetingName =
    role === 'ADMIN'
      ? `${schoolName} Admin`
      : isEn
        ? 'Tutor / Facilitator'
        : 'Tutor / Fasilitator';

  const todayStr = getLocalDateString();
  const workday = isWorkday();

  const semesterLessonPlans = (lessonPlans ?? []).filter((p) => {
    const d = String(p?.plan_date || '').slice(0, 10);
    if (!d) return true;
    return getSemesterFromDateStr(d) === activeSemester;
  });

  const semesterObservations = (observations ?? []).filter(
    (o) => resolveObservationSemesterNumber(o, missions) === activeSemester
  );

  // Hitung jadwal hari ini langsung dari tabel lesson_plans Supabase (sesuai semester aktif)
  const todaySchedules = semesterLessonPlans
    .filter((p) => {
      const planDateStr = String(p.plan_date || '').slice(0, 10);
      if (planDateStr !== todayStr) return false;
      if (selectedClass !== 'ALL' && p.class_name !== selectedClass) {
        return false;
      }
      return true;
    })
    .sort((a, b) =>
      String(a.plan_time || '').localeCompare(String(b.plan_time || ''))
    );

  // Hitung jumlah jadwal minggu berjalan (Senin-Minggu)
  const now = new Date();
  const dayOfWeek = now.getDay();
  const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() + diffToMon);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  const weekStartStr = getLocalDateString(weekStart);
  const weekEndStr = getLocalDateString(weekEnd);
  const weeklyLessonCount = semesterLessonPlans.filter((p) => {
    const d = String(p.plan_date || '').slice(0, 10);
    if (d < weekStartStr || d > weekEndStr) return false;
    if (selectedClass !== 'ALL' && p.class_name !== selectedClass) return false;
    return true;
  }).length;

  const visibleStudents =
    selectedClass === 'ALL'
      ? students
      : students.filter((s) => s.class_name === selectedClass);

  // Hitung siswa yang sudah diobservasi HARI INI (sesuai semester aktif)
  const observedTodayStudentIds = new Set(
    semesterObservations
      .filter(
        (o) =>
          getObservationDateString(o) === todayStr &&
          o.observation_notes &&
          o.observation_notes.trim().length > 0
      )
      .map((o) => o.student_id)
  );

  const needsObservationList = visibleStudents.filter(
    (s) => !observedTodayStudentIds.has(s.id)
  );

  const stats = [
    {
      label: t('childrenInClass'),
      value: visibleStudents.length,
      icon: Users,
      accent: 'text-indigo-600 bg-indigo-50',
    },
    {
      label: t('weeklyLessons'),
      value: weeklyLessonCount,
      icon: BookOpen,
      accent: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: t('observationsLogged'),
      value: observedTodayStudentIds.size,
      icon: FileCheck2,
      accent: 'text-sky-600 bg-sky-50',
    },
    {
      label: t('needsObservation'),
      value: needsObservationList.length,
      icon: ClipboardList,
      accent: 'text-amber-600 bg-amber-50',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Banner Sapaan */}
      <div
        className="rounded-2xl p-6 sm:p-7 text-white shadow-sm relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${themeColor} 0%, #1e293b 100%)`,
        }}
      >
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
                <Sparkles className="w-3.5 h-3.5" />
                {selectedClass === 'ALL' ? t('allClassesOverview') : selectedClass}
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
                <Calendar className="w-3.5 h-3.5" />
                {activeSemester === 1 ? t('semester1') : t('semester2')}
              </div>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {t('goodMorning')}, {greetingName}!
            </h2>
            <p className="mt-1.5 text-sm text-white/80 max-w-xl">
              {t('dashSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full lg:w-auto lg:min-w-[460px] shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('curriculum')}
              className="w-full h-10 px-4 rounded-xl text-[13px] font-medium bg-white text-slate-900 shadow-sm hover:bg-slate-50 inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all duration-200 active:scale-[0.97]"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>{t('ctaManageMissions')}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('planner')}
              className="w-full h-10 px-4 rounded-xl text-[13px] font-medium bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 hover:border-white/30 text-white inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all duration-200 active:scale-[0.97]"
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <span>{t('ctaPlanLessons')}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('observation')}
              className="w-full h-10 px-4 rounded-xl text-[13px] font-medium bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 hover:border-white/30 text-white inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all duration-200 active:scale-[0.97]"
            >
              <ClipboardCheck className="w-4 h-4 shrink-0" />
              <span>{t('ctaLogObservation')}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('journal')}
              className="w-full h-10 px-4 rounded-xl text-[13px] font-medium bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 hover:border-white/30 text-white inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all duration-200 active:scale-[0.97]"
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              <span>{t('ctaCreateReport')}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('info_calendar')}
              className="w-full h-10 px-4 rounded-xl text-[13px] font-medium bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 hover:border-white/30 text-white inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all duration-200 active:scale-[0.97]"
            >
              <CalendarRange className="w-4 h-4 shrink-0" />
              <span>{t('ctaManageEvents')}</span>
            </button>
            {role === 'ADMIN' && (
              <button
                type="button"
                onClick={() => onNavigateTab('accounts')}
                className="w-full h-10 px-4 rounded-xl text-[13px] font-medium bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 hover:border-white/30 text-white inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all duration-200 active:scale-[0.97]"
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>{t('ctaAddAccount')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4 Kartu Statistik */}
      <div className="stagger-children grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="card-lift rounded-2xl border border-slate-200 bg-white p-5 flex items-center justify-between shadow-xs"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {stat.label}
                </p>
                <p className="mt-1.5 text-2xl font-bold text-slate-900">
                  {stat.value}
                </p>
              </div>
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center ${stat.accent}`}
              >
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* 2 Kolom Bawah */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-600" />
                {t('tabPlanner')}
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {t('todaySchedule')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('planner')}
              className="text-xs font-semibold hover:underline"
              style={{ color: themeColor }}
            >
              {t('viewCalendar')}
            </button>
          </div>

          {todaySchedules.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center space-y-1.5">
              <p className="text-xs font-semibold text-slate-600">
                {t('noScheduleToday')}
              </p>
              <p className="text-[11px] text-slate-400">
                {isEn
                  ? 'Add a new schedule in the Lesson Planner tab to display it here.'
                  : 'Tambahkan jadwal baru melalui tab Lesson Planner agar tampil di sini.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {todaySchedules.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded-md px-2 py-0.5 text-[11px] font-semibold text-white"
                        style={{ backgroundColor: themeColor }}
                      >
                        {item.class_name || 'Umum'}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {item.plan_time || '-'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-slate-900">
                      {item.title}
                    </p>
                  </div>
                  <span className="text-xs text-slate-500 shrink-0">
                    {item.created_by_name || '-'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-amber-600" />
                {t('tabObservation')}
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {t('needsObservation')} •{' '}
                {workday
                  ? isEn
                    ? `Date: ${todayStr} (Mon–Fri)`
                    : `Tanggal: ${todayStr} (Senin–Jumat)`
                  : isEn
                    ? `Weekend (${todayStr}) — Outside regular schedule`
                    : `Akhir Pekan (${todayStr}) — Di luar jadwal reguler`}
              </p>
            </div>
            <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
              {needsObservationList.length}
            </span>
          </div>

          {visibleStudents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center space-y-1.5">
              <p className="text-xs font-semibold text-slate-600">
                {isEn ? 'No students yet' : 'Belum ada siswa'}
              </p>
              <p className="text-[11px] text-slate-400">
                {isEn
                  ? 'Add students in the Attendance & Observation tab to start tracking.'
                  : 'Tambahkan siswa melalui tab Absensi & Observasi untuk mulai mencatat.'}
              </p>
            </div>
          ) : needsObservationList.length === 0 ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-6 text-center text-xs font-medium text-emerald-800">
              {t('allObserved')}
            </div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {needsObservationList.map((student) => (
                <div
                  key={student.id}
                  className="rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3 hover:border-slate-300 transition"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {student.student_name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {student.class_name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onQuickLogStudent(student.id)}
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-white shrink-0 hover:opacity-90 transition"
                    style={{ backgroundColor: themeColor }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {t('logBtn')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
