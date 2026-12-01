import { useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, Printer, X } from 'lucide-react';

const INITIAL_EVENTS = [
  { day: 3, title: 'Misi 1: Balance Tower', className: 'Explorer A', owner: 'me' },
  { day: 5, title: 'Misi 3: Gear Ratios', className: 'Explorer B', owner: 'other' },
  { day: 10, title: 'Misi 4: Wind Cart', className: 'Explorer A', owner: 'me' },
  { day: 12, title: 'Misi 5: Smart Sensor', className: 'Pioneer C', owner: 'me' },
  { day: 17, title: 'Misi 6: Eco-City', className: 'Explorer B', owner: 'other' },
  { day: 21, title: 'STEM Showcase Prep', className: 'All Classes', owner: 'me' },
  { day: 25, title: 'Parent Report Sync', className: 'All Classes', owner: 'me' },
];

const DAYS_OF_WEEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export default function PortalLessonPlannerTab({ lang, themeColor }) {
  const isEn = lang === 'EN';
  const [events, setEvents] = useState(INITIAL_EVENTS);
  const [scheduleScope, setScheduleScope] = useState('ALL'); // ALL | MINE
  const [viewMode, setViewMode] = useState('Month'); // Day | Week | Month | Year
  const [currentDate, setCurrentDate] = useState(new Date());

  const [showAddModal, setShowAddModal] = useState(false);
  const [newDay, setNewDay] = useState(15);
  const [newTitle, setNewTitle] = useState('');
  const [newClass, setNewClass] = useState('Explorer A');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthLabel = currentDate.toLocaleDateString(isEn ? 'en-US' : 'id-ID', {
    month: 'long',
    year: 'numeric',
  });

  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const visibleEvents =
    scheduleScope === 'ALL' ? events : events.filter((ev) => ev.owner === 'me');

  const handleAddEvent = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setEvents((prev) => [
      ...prev,
      {
        day: Number(newDay) || 1,
        title: newTitle.trim(),
        className: newClass.trim() || 'Explorer A',
        owner: 'me',
      },
    ]);
    setNewTitle('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Lesson Planner
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {isEn
              ? 'Interactive STEM mission calendar and class schedule.'
              : 'Kalender jadwal misi dan aktivitas pembelajaran kelas interaktif.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Toggle All Schedules / My Schedule */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setScheduleScope('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                scheduleScope === 'ALL'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              All Schedules
            </button>
            <button
              type="button"
              onClick={() => setScheduleScope('MINE')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                scheduleScope === 'MINE'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              My Schedule
            </button>
          </div>

          {/* Day / Week / Month / Year */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {['Day', 'Week', 'Month', 'Year'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  viewMode === mode
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="w-3.5 h-3.5" />
            Print PDF
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white shadow-xs"
            style={{ backgroundColor: themeColor }}
          >
            <Plus className="w-3.5 h-3.5" />
            Schedule
          </button>
        </div>
      </div>

      {/* Calendar Card */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900 capitalize">
              {monthLabel} ({viewMode} View)
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
            >
              <ChevronLeft className="w-4 h-4 text-slate-600" />
            </button>
            <button
              type="button"
              onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
            >
              <ChevronRight className="w-4 h-4 text-slate-600" />
            </button>
          </div>
        </div>

        {/* Month Grid */}
        <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50">
          {DAYS_OF_WEEK.map((d) => (
            <div
              key={d}
              className="py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500"
            >
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
          {Array.from({ length: firstDayOffset }).map((_, i) => (
            <div key={`empty-${i}`} className="min-h-[96px] bg-slate-50/40" />
          ))}

          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
            const dayEvents = visibleEvents.filter((ev) => ev.day === day);
            return (
              <div
                key={day}
                onClick={() => {
                  setNewDay(day);
                  setShowAddModal(true);
                }}
                className="min-h-[96px] p-2 hover:bg-slate-50 cursor-pointer transition flex flex-col gap-1"
              >
                <span className="text-xs font-semibold text-slate-700">
                  {day}
                </span>
                {dayEvents.map((ev, idx) => (
                  <div
                    key={`${ev.title}-${idx}`}
                    className="rounded-md px-1.5 py-1 text-[10px] font-semibold text-white truncate"
                    style={{ backgroundColor: themeColor }}
                    title={`${ev.title} (${ev.className})`}
                  >
                    {ev.title}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal Add Schedule */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleAddEvent}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Tambah Jadwal Misi
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tanggal
                </label>
                <input
                  type="number"
                  min={1}
                  max={daysInMonth}
                  value={newDay}
                  onChange={(e) => setNewDay(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kelas
                </label>
                <input
                  type="text"
                  value={newClass}
                  onChange={(e) => setNewClass(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Misi / Aktivitas
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Contoh: Misi 4: Wind Cart"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: themeColor }}
              >
                Simpan Jadwal
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
