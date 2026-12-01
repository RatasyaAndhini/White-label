import {
  BookOpen,
  Calendar,
  CalendarPlus,
  ClipboardList,
  Clock,
  FileCheck2,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react';

const TODAY_SCHEDULES = [
  {
    id: 'ts-1',
    time: '08:30 - 09:45',
    className: 'Explorer A',
    mission: 'Misi 4: Simple Machines & Gear Ratios',
    facilitator: 'Kak Dinda',
  },
  {
    id: 'ts-2',
    time: '10:15 - 11:30',
    className: 'Explorer B',
    mission: 'Misi 5: Smart Sensor Challenge',
    facilitator: 'Kak Bagas',
  },
  {
    id: 'ts-3',
    time: '13:30 - 14:45',
    className: 'Pioneer C',
    mission: 'Misi 6: Eco-City Prototype Showcase',
    facilitator: 'Kak Dinda',
  },
];

export default function PortalDashboardTab({
  lang,
  role,
  schoolName,
  themeColor,
  students,
  observations,
  selectedClass,
  onNavigateTab,
  onQuickLogStudent,
}) {
  const isEn = lang === 'EN';
  const greetingName =
    role === 'ADMIN' ? `${schoolName} Admin` : 'Tutor / Fasilitator';

  const visibleStudents =
    selectedClass === 'ALL'
      ? students
      : students.filter((s) => s.class_name === selectedClass);

  const observedStudentIds = new Set(
    observations
      .filter((o) => o.observation_notes && o.observation_notes.trim().length > 0)
      .map((o) => o.student_id)
  );

  const needsObservationList = visibleStudents.filter(
    (s) => !observedStudentIds.has(s.id)
  );

  const stats = [
    {
      label: isEn ? 'Children in Class' : 'Siswa di Kelas',
      value: visibleStudents.length,
      icon: Users,
      accent: 'text-indigo-600 bg-indigo-50',
    },
    {
      label: isEn ? 'Weekly Lessons' : 'Sesi Mingguan',
      value: 12,
      icon: BookOpen,
      accent: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: isEn ? 'Observations Logged' : 'Observasi Tercatat',
      value: observedStudentIds.size,
      icon: FileCheck2,
      accent: 'text-sky-600 bg-sky-50',
    },
    {
      label: isEn ? 'Needs Observation' : 'Perlu Observasi',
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
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              {selectedClass === 'ALL'
                ? isEn
                  ? 'All Classes Overview'
                  : 'Ringkasan Semua Kelas'
                : selectedClass}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {isEn ? `Good morning, ${greetingName}!` : `Selamat pagi, ${greetingName}!`}
            </h2>
            <p className="mt-1.5 text-sm text-white/80 max-w-xl">
              {isEn
                ? 'Track STEM exploration schedules, log student mission observations, and publish reports to Parent Portal.'
                : 'Pantau jadwal eksplorasi STEM hari ini, catat observasi misi siswa, dan publikasikan rapor ke Parent Portal.'}
            </p>
          </div>

          {/* 4 Quick Action Buttons */}
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigateTab('planner')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white text-slate-900 px-3.5 py-2 text-xs font-semibold shadow-xs hover:bg-slate-100 transition"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              + Schedule Today
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('observation')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 border border-white/25 text-white px-3.5 py-2 text-xs font-semibold hover:bg-white/25 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              + Log Observation
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('planner')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 border border-white/25 text-white px-3.5 py-2 text-xs font-semibold hover:bg-white/25 transition"
            >
              <Calendar className="w-3.5 h-3.5" />
              Open Planner
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('journal')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 border border-white/25 text-white px-3.5 py-2 text-xs font-semibold hover:bg-white/25 transition"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Learning Journal
            </button>
          </div>
        </div>
      </div>

      {/* 4 Kartu Statistik */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 flex items-center justify-between shadow-xs"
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
        {/* Kiri: Today's Exploration Schedule */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600" />
              {isEn
                ? "Today's Exploration Schedule"
                : 'Jadwal Eksplorasi Hari Ini'}
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('planner')}
              className="text-xs font-semibold hover:underline"
              style={{ color: themeColor }}
            >
              {isEn ? 'View Calendar' : 'Lihat Kalender'}
            </button>
          </div>

          <div className="space-y-3">
            {TODAY_SCHEDULES.map((item) => (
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
                      {item.className}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {item.time}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-slate-900">
                    {item.mission}
                  </p>
                </div>
                <span className="text-xs text-slate-500 shrink-0">
                  {item.facilitator}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Kanan: Needs Observation */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-amber-600" />
              {isEn ? 'Needs Observation' : 'Perlu Observasi'}
            </h3>
            <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
              {needsObservationList.length}
            </span>
          </div>

          {needsObservationList.length === 0 ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-6 text-center text-xs font-medium text-emerald-800">
              {isEn
                ? 'All students in this view have logged observations!'
                : 'Semua siswa pada kelas ini sudah memiliki catatan observasi!'}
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
                    Log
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
