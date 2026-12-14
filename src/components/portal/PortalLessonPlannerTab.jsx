import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useLanguage } from '../../context/LanguageContext';
import { getLocalDateString } from '../../utils/date';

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

export default function PortalLessonPlannerTab({
  projectId,
  themeColor,
  classes = [],
  missions = [],
  lessonPlans = [],
  selectedClass = 'ALL',
  authorId,
  authorName,
  onPlanAdded,
  onPlanDeleted,
}) {
  const { lang, t } = useLanguage();
  const isEn = lang === 'EN';
  const locale = isEn ? 'en-US' : 'id-ID';

  const [todayDate] = useState(() => new Date());
  const tomorrowDate = useMemo(() => {
    const d = new Date(todayDate);
    d.setDate(todayDate.getDate() + 1);
    return d;
  }, [todayDate]);

  const todayKey = getLocalDateString(todayDate);
  const tomorrowKey = getLocalDateString(tomorrowDate);

  const [scheduleScope, setScheduleScope] = useState('ALL');
  const [viewMode, setViewMode] = useState('Month'); // Day | Week | Month | Year
  const [currentDate, setCurrentDate] = useState(() => new Date());

  const [showAddModal, setShowAddModal] = useState(false);
  const [newDateKey, setNewDateKey] = useState(() => getLocalDateString());
  const [newTime, setNewTime] = useState('09:00');
  const [newTitle, setNewTitle] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newClass, setNewClass] = useState(
    selectedClass !== 'ALL'
      ? selectedClass
      : classes[0]?.class_name || 'Explorer A'
  );
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const availableMissionsForClass = useMemo(() => {
    const targetCls = classes.find((c) => c.class_name === newClass);
    if (!targetCls) return missions;
    const filtered = missions.filter((m) => m.class_id === targetCls.id);
    return filtered.length > 0 ? filtered : missions;
  }, [classes, missions, newClass]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysOfWeek = isEn ? DAYS_OF_WEEK_EN : DAYS_OF_WEEK_ID;
  const monthNames = isEn ? MONTHS_EN : MONTHS_ID;

  // Normalisasi seluruh jadwal dari Supabase
  const normalizedEvents = useMemo(() => {
    return (lessonPlans || []).map((p) => ({
      id: p.id,
      dateKey: String(p.plan_date || '').slice(0, 10),
      time: p.plan_time || '09:00',
      title: p.title || '',
      notes: p.notes || '',
      className: p.class_name || 'All Classes',
      createdById: p.created_by_id,
      createdByName: p.created_by_name || '',
    }));
  }, [lessonPlans]);

  const visibleEvents = useMemo(() => {
    const scoped =
      scheduleScope === 'ALL'
        ? normalizedEvents
        : normalizedEvents.filter((ev) =>
            authorId ? ev.createdById === authorId : true
          );
    if (selectedClass === 'ALL') return scoped;
    return scoped.filter(
      (ev) => ev.className === selectedClass || ev.className === 'All Classes'
    );
  }, [normalizedEvents, scheduleScope, selectedClass, authorId]);

  const todayEvents = useMemo(
    () =>
      visibleEvents
        .filter((ev) => ev.dateKey === todayKey)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [visibleEvents, todayKey]
  );

  const tomorrowEvents = useMemo(
    () =>
      visibleEvents
        .filter((ev) => ev.dateKey === tomorrowKey)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [visibleEvents, tomorrowKey]
  );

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
  }, [viewMode, currentDate, weekDays, year, isEn, locale]);

  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const openAddForDate = (dateObj) => {
    setFormError('');
    setNewDateKey(getLocalDateString(dateObj));
    if (selectedClass !== 'ALL') {
      setNewClass(selectedClass);
    } else if (classes.length > 0) {
      setNewClass(classes[0].class_name);
    }
    setShowAddModal(true);
  };

  // Simpan permanen ke tabel Supabase `lesson_plans`
  const handleAddEvent = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!newTitle.trim() || !newDateKey) {
      setFormError('Tanggal dan nama misi/aktivitas wajib diisi.');
      return;
    }

    setSaving(true);
    const matchedClass = classes.find((c) => c.class_name === newClass);
    const payload = {
      project_id: projectId,
      class_id:
        matchedClass?.id && !String(matchedClass.id).startsWith('local-')
          ? matchedClass.id
          : null,
      class_name: newClass.trim() || 'All Classes',
      plan_date: newDateKey,
      plan_time: newTime || '09:00',
      title: newTitle.trim(),
      notes: newNotes.trim(),
      created_by_id:
        authorId && !String(authorId).startsWith('local-') ? authorId : null,
      created_by_name: authorName || '',
    };

    const { data, error } = await supabase
      .from('lesson_plans')
      .insert(payload)
      .select()
      .single();

    setSaving(false);

    if (error) {
      setFormError(`Gagal menyimpan ke Supabase: ${error.message}`);
      return;
    }

    onPlanAdded?.(data);
    setNewTitle('');
    setNewNotes('');
    setShowAddModal(false);
  };

  const handleDeleteEvent = async (e, eventId) => {
    e.stopPropagation();
    const { error } = await supabase
      .from('lesson_plans')
      .delete()
      .eq('id', eventId);
    if (!error) {
      onPlanDeleted?.(eventId);
    }
  };

  const currentDayKey = getLocalDateString(currentDate);
  const currentDayEvents = visibleEvents.filter(
    (ev) => ev.dateKey === currentDayKey
  );

  const todayDisplay = todayDate.toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const tomorrowDisplay = tomorrowDate.toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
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

      {/* Ringkasan Khusus: Jadwal Mengajar Terdekat (Hari Ini & Besok) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Sparkles className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">
            {isEn ? 'Upcoming Teaching Schedule' : 'Jadwal Mengajar Terdekat'}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Kolom Kiri: HARI INI */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center rounded-full bg-emerald-100 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  Hari Ini
                </span>
                <p className="text-xs font-medium text-slate-500 mt-1 capitalize">
                  {todayDisplay}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openAddForDate(todayDate)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Plus className="w-3 h-3" />
                Tambah
              </button>
            </div>

            {todayEvents.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-4 text-center bg-white rounded-xl border border-dashed border-slate-200">
                Tidak ada jadwal mengajar hari ini
              </p>
            ) : (
              <div className="space-y-2">
                {todayEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl bg-white border border-slate-200 p-3 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="rounded px-2 py-0.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: themeColor }}
                        >
                          {ev.className}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {ev.time} WIB
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900 mt-1">
                        {ev.title}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteEvent(e, ev.id)}
                      className="p-1 rounded-md text-rose-500 hover:bg-rose-50 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Kolom Kanan: BESOK (Highlight Badge Aksen Khusus) */}
          <div
            className="rounded-xl border-2 p-4 space-y-3"
            style={{
              borderColor: `${themeColor}55`,
              backgroundColor: `${themeColor}08`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <span
                  className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs"
                  style={{ backgroundColor: themeColor }}
                >
                  Besok
                </span>
                <p className="text-xs font-medium text-slate-600 mt-1 capitalize">
                  {tomorrowDisplay}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openAddForDate(tomorrowDate)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Plus className="w-3 h-3" />
                Tambah
              </button>
            </div>

            {tomorrowEvents.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-4 text-center bg-white rounded-xl border border-dashed border-slate-200">
                Belum ada jadwal mengajar untuk besok
              </p>
            ) : (
              <div className="space-y-2">
                {tomorrowEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl bg-white border border-slate-200 p-3 flex items-start justify-between gap-2 shadow-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="rounded px-2 py-0.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: themeColor }}
                        >
                          {ev.className}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {ev.time} WIB
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900 mt-1">
                        {ev.title}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteEvent(e, ev.id)}
                      className="p-1 rounded-md text-rose-500 hover:bg-rose-50 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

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
              onClick={() => setCurrentDate(new Date(todayDate))}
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
                  {isEn ? 'Add Mission Today' : 'Tambah Jadwal Tanggal Ini'}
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
                          {ev.className} • {ev.time} WIB
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteEvent(e, ev.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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
              const key = getLocalDateString(dayObj);
              const dayEvents = visibleEvents.filter((ev) => ev.dateKey === key);
              const isToday = key === todayKey;
              const isTomorrow = key === tomorrowKey;

              return (
                <div
                  key={key}
                  onClick={() => openAddForDate(dayObj)}
                  className={`min-h-[170px] p-3 hover:bg-slate-50 cursor-pointer transition flex flex-col gap-2 ${
                    isToday
                      ? 'bg-emerald-50/40'
                      : isTomorrow
                        ? 'bg-indigo-50/40'
                        : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex flex-col">
                      <span className="text-[11px] font-bold uppercase text-slate-400">
                        {dayObj.toLocaleDateString(locale, {
                          weekday: 'short',
                        })}
                      </span>
                      {isToday && (
                        <span className="text-[9px] font-bold text-emerald-700">
                          Hari Ini
                        </span>
                      )}
                      {isTomorrow && (
                        <span
                          className="text-[9px] font-bold"
                          style={{ color: themeColor }}
                        >
                          Besok
                        </span>
                      )}
                    </div>
                    <span
                      className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                        isToday || isTomorrow ? 'text-white' : 'text-slate-700'
                      }`}
                      style={
                        isToday
                          ? { backgroundColor: '#059669' }
                          : isTomorrow
                            ? { backgroundColor: themeColor }
                            : undefined
                      }
                    >
                      {dayObj.getDate()}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {dayEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-lg p-2 text-[11px] font-semibold text-white group relative"
                        style={{ backgroundColor: themeColor }}
                      >
                        <p className="truncate pr-4">{ev.title}</p>
                        <p className="text-[10px] opacity-80 mt-0.5">
                          {ev.time} • {ev.className}
                        </p>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteEvent(e, ev.id)}
                          className="absolute top-1 right-1 opacity-70 hover:opacity-100"
                        >
                          <X className="w-3 h-3" />
                        </button>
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
                const cellKey = getLocalDateString(cellDate);
                const isToday = cellKey === todayKey;
                const isTomorrow = cellKey === tomorrowKey;
                const dayEvents = visibleEvents.filter(
                  (ev) => ev.dateKey === cellKey
                );

                return (
                  <div
                    key={day}
                    onClick={() => openAddForDate(cellDate)}
                    className={`min-h-[96px] p-2 hover:bg-slate-50 cursor-pointer transition flex flex-col gap-1 ${
                      isToday
                        ? 'bg-emerald-50/40'
                        : isTomorrow
                          ? 'bg-indigo-50/30'
                          : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-slate-700">
                        {day}
                      </span>
                      {isToday && (
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
                          Hari Ini
                        </span>
                      )}
                      {isTomorrow && (
                        <span
                          className="rounded px-1.5 py-0.5 text-[9px] font-bold text-white"
                          style={{ backgroundColor: themeColor }}
                        >
                          Besok
                        </span>
                      )}
                    </div>
                    {dayEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-md px-1.5 py-1 text-[10px] font-semibold text-white truncate"
                        style={{ backgroundColor: themeColor }}
                        title={`${ev.title} (${ev.className} • ${ev.time})`}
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

            {formError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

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
              {classes.length > 0 ? (
                <select
                  value={newClass}
                  onChange={(e) => setNewClass(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.class_name}>
                      {cls.class_name}
                    </option>
                  ))}
                  <option value="All Classes">All Classes</option>
                </select>
              ) : (
                <input
                  type="text"
                  value={newClass}
                  onChange={(e) => setNewClass(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              )}
            </div>

            {availableMissionsForClass.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pilih dari Kurikulum Kelas (Opsional)
                </label>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) setNewTitle(e.target.value);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                >
                  <option value="">— Pilih materi misi —</option>
                  {availableMissionsForClass.map((m) => (
                    <option
                      key={m.id}
                      value={`${m.mission_number}: ${m.title}`}
                    >
                      {m.mission_number}: {m.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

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

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Catatan (Opsional)
              </label>
              <input
                type="text"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Catatan perlengkapan atau persiapan..."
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
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                style={{ backgroundColor: themeColor }}
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Simpan Jadwal
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
