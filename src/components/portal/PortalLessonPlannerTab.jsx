import { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Printer,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const INITIAL_EVENTS = [
  { id: 'ev-1', monthOffset: 0, day: 3, time: '08:30', title: 'Misi 1: Balance Tower', className: 'Explorer A', owner: 'me' },
  { id: 'ev-2', monthOffset: 0, day: 5, time: '10:00', title: 'Misi 3: Gear Ratios', className: 'Explorer B', owner: 'other' },
  { id: 'ev-3', monthOffset: 0, day: 10, time: '08:30', title: 'Misi 4: Wind Cart', className: 'Explorer A', owner: 'me' },
  { id: 'ev-4', monthOffset: 0, day: 12, time: '13:30', title: 'Misi 5: Smart Sensor', className: 'Pioneer C', owner: 'me' },
  { id: 'ev-5', monthOffset: 0, day: 17, time: '10:00', title: 'Misi 6: Eco-City', className: 'Explorer B', owner: 'other' },
  { id: 'ev-6', monthOffset: 0, day: 21, time: '09:00', title: 'STEM Showcase Prep', className: 'All Classes', owner: 'me' },
  { id: 'ev-7', monthOffset: 0, day: 25, time: '14:00', title: 'Parent Report Sync', className: 'All Classes', owner: 'me' },
];

const DAYS_OF_WEEK_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const DAYS_OF_WEEK_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const MONTHS_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function PortalLessonPlannerTab({ themeColor }) {
  const { lang, t } = useLanguage();
  const isEn = lang === 'EN';

  const [baseDate] = useState(() => new Date());
  const [events, setEvents] = useState(() => {
    const y = new Date().getFullYear();
    const m = new Date().getMonth();
    return INITIAL_EVENTS.map((ev) => ({
      ...ev,
      dateKey: formatDateKey(new Date(y, m + ev.monthOffset, ev.day)),
    }));
  });

  const [scheduleScope, setScheduleScope] = useState('ALL');
  const [viewMode, setViewMode] = useState('Month'); // Day | Week | Month | Year
  const [currentDate, setCurrentDate] = useState(() => new Date());

  const [showAddModal, setShowAddModal] = useState(false);
  const [newDateKey, setNewDateKey] = useState(() => formatDateKey(new Date()));
  const [newTime, setNewTime] = useState('09:00');
  const [newTitle, setNewTitle] = useState('');
  const [newClass, setNewClass] = useState('Explorer A');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysOfWeek = isEn ? DAYS_OF_WEEK_EN : DAYS_OF_WEEK_ID;
  const monthNames = isEn ? MONTHS_EN : MONTHS_ID;

  const visibleEvents = useMemo(
    () =>
      scheduleScope === 'ALL'
        ? events
        : events.filter((ev) => ev.owner === 'me'),
    [events, scheduleScope]
  );

  // Navigation handlers per viewMode
  const handlePrev = () => {
    if (viewMode === 'Day') {
      setCurrentDate(new Date(year, month, currentDate.getDate() - 1));
    } else if (viewMode === 'Week') {
      setCurrentDate(new Date(year, month, currentDate.getDate() - 7));
    } else if (viewMode === 'Month') {
      setCurrentDate(new Date(year, month - 1, 1));
    } else {
      setCurrentDate(new Date(year - 1, month, 1));
    }
  };

  const handleNext = () => {
    if (viewMode === 'Day') {
      setCurrentDate(new Date(year, month, currentDate.getDate() + 1));
    } else if (viewMode === 'Week') {
      setCurrentDate(new Date(year, month, currentDate.getDate() + 7));
    } else if (viewMode === 'Month') {
      setCurrentDate(new Date(year, month + 1, 1));
    } else {
      setCurrentDate(new Date(year + 1, month, 1));
    }
  };

  // Compute Week (Monday - Sunday) around currentDate
  const weekDays = useMemo(() => {
    const dayOfWeek = currentDate.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(year, month, currentDate.getDate() + diffToMonday);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  }, [currentDate, year, month]);

  const headerTitle = useMemo(() => {
    const locale = isEn ? 'en-US' : 'id-ID';
    if (viewMode === 'Day') {
      return currentDate.toLocaleDateString(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    }
    if (viewMode === 'Week') {
      const start = weekDays[0].toLocaleDateString(locale, {
        day: 'numeric',
        month: 'short',
      });
      const end = weekDays[6].toLocaleDateString(locale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
      return `${start} – ${end}`;
    }
    if (viewMode === 'Year') {
      return `${isEn ? 'Year' : 'Tahun'} ${year}`;
    }
    return currentDate.toLocaleDateString(locale, {
      month: 'long',
      year: 'numeric',
    });
  }, [viewMode, currentDate, weekDays, year, isEn]);

  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const openAddForDate = (dateObj) => {
    setNewDateKey(formatDateKey(dateObj));
    setShowAddModal(true);
  };

  const handleAddEvent = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setEvents((prev) => [
      ...prev,
      {
        id: `ev-${Date.now()}`,
        dateKey: newDateKey,
        time: newTime || '09:00',
        title: newTitle.trim(),
        className: newClass.trim() || 'Explorer A',
        owner: 'me',
      },
    ]);
    setNewTitle('');
    setShowAddModal(false);
  };

  const currentDayKey = formatDateKey(currentDate);
  const currentDayEvents = visibleEvents.filter(
    (ev) => ev.dateKey === currentDayKey
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {t('plannerTitle')}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">{t('plannerSubtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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
              {t('allSchedules')}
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
              {t('mySchedule')}
            </button>
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {['Day', 'Week', 'Month', 'Year'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  viewMode === mode
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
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
            {t('printPdf')}
          </button>

          <button
            type="button"
            onClick={() => openAddForDate(currentDate)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white shadow-xs"
            style={{ backgroundColor: themeColor }}
          >
            <Plus className="w-3.5 h-3.5" />
            {t('addScheduleBtn')}
          </button>
        </div>
      </div>

      {/* Calendar Card */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900 capitalize">
              {headerTitle}
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentDate(new Date(baseDate))}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              {isEn ? 'Today' : 'Hari Ini'}
            </button>
            <button
              type="button"
              onClick={handlePrev}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
            >
              <ChevronLeft className="w-4 h-4 text-slate-600" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
            >
              <ChevronRight className="w-4 h-4 text-slate-600" />
            </button>
          </div>
        </div>

        {/* 1. DAY VIEW */}
        {viewMode === 'Day' && (
          <div className="p-5 space-y-4">
            {currentDayEvents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center space-y-2">
                <p className="text-sm text-slate-500">
                  {isEn
                    ? 'No missions scheduled for this date.'
                    : 'Belum ada jadwal misi pada tanggal ini.'}
                </p>
                <button
                  type="button"
                  onClick={() => openAddForDate(currentDate)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
                  style={{ backgroundColor: themeColor }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isEn ? 'Add Mission Today' : 'Tambah Jadwal Hari Ini'}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {currentDayEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0"
                        style={{ backgroundColor: themeColor }}
                      >
                        <Clock className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {ev.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {ev.className} • {ev.time || '09:00'} WIB
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 2. WEEK VIEW (Senin - Minggu) */}
        {viewMode === 'Week' && (
          <div className="grid grid-cols-1 sm:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
            {weekDays.map((dayObj) => {
              const key = formatDateKey(dayObj);
              const dayEvents = visibleEvents.filter((ev) => ev.dateKey === key);
              const isToday = key === formatDateKey(baseDate);
              return (
                <div
                  key={key}
                  onClick={() => openAddForDate(dayObj)}
                  className="min-h-[160px] p-3 hover:bg-slate-50 cursor-pointer transition flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-slate-400">
                      {dayObj.toLocaleDateString(isEn ? 'en-US' : 'id-ID', {
                        weekday: 'short',
                      })}
                    </span>
                    <span
                      className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                        isToday ? 'text-white' : 'text-slate-700'
                      }`}
                      style={isToday ? { backgroundColor: themeColor } : undefined}
                    >
                      {dayObj.getDate()}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {dayEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-lg p-2 text-[11px] font-semibold text-white"
                        style={{ backgroundColor: themeColor }}
                      >
                        <p className="truncate">{ev.title}</p>
                        <p className="text-[10px] opacity-80 mt-0.5">
                          {ev.time} • {ev.className}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 3. MONTH VIEW */}
        {viewMode === 'Month' && (
          <>
            <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50">
              {daysOfWeek.map((d) => (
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
                const cellDate = new Date(year, month, day);
                const cellKey = formatDateKey(cellDate);
                const dayEvents = visibleEvents.filter(
                  (ev) => ev.dateKey === cellKey
                );
                return (
                  <div
                    key={day}
                    onClick={() => openAddForDate(cellDate)}
                    className="min-h-[96px] p-2 hover:bg-slate-50 cursor-pointer transition flex flex-col gap-1"
                  >
                    <span className="text-xs font-semibold text-slate-700">
                      {day}
                    </span>
                    {dayEvents.map((ev) => (
                      <div
                        key={ev.id}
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
          </>
        )}

        {/* 4. YEAR VIEW (12 Bulan Interaktif) */}
        {viewMode === 'Year' && (
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {monthNames.map((mName, mIndex) => {
              const monthPrefix = `${year}-${String(mIndex + 1).padStart(2, '0')}`;
              const monthEvents = visibleEvents.filter((ev) =>
                ev.dateKey.startsWith(monthPrefix)
              );

              return (
                <button
                  key={mName}
                  type="button"
                  onClick={() => {
                    setCurrentDate(new Date(year, mIndex, 1));
                    setViewMode('Month');
                  }}
                  className="text-left rounded-2xl border border-slate-200 bg-slate-50/70 p-4 hover:border-indigo-300 hover:bg-white hover:shadow-sm transition flex flex-col justify-between min-h-[116px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {mName}
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                      style={{
                        backgroundColor:
                          monthEvents.length > 0 ? themeColor : '#94a3b8',
                      }}
                    >
                      {monthEvents.length} {isEn ? 'events' : 'jadwal'}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1">
                    {monthEvents.length === 0 ? (
                      <p className="text-[11px] text-slate-400">
                        {isEn ? 'Click to view month' : 'Klik untuk buka bulan'}
                      </p>
                    ) : (
                      monthEvents.slice(0, 2).map((ev) => (
                        <p
                          key={ev.id}
                          className="text-[11px] text-slate-600 truncate"
                        >
                          • {ev.title}
                        </p>
                      ))
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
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
                {t('addScheduleModalTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tanggal
                </label>
                <input
                  type="date"
                  required
                  value={newDateKey}
                  onChange={(e) => setNewDateKey(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Waktu
                </label>
                <input
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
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
                {t('cancel')}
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
