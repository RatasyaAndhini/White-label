import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useLanguage } from '../../context/LanguageContext';

const EVENT_TYPES = [
  {
    type: 'Libur Sekolah',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: '#e11d48',
  },
  {
    type: 'Ujian',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    dot: '#d97706',
  },
  {
    type: 'Rapat',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dot: '#4f46e5',
  },
  {
    type: 'Acara Khusus',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: '#059669',
  },
];

const DAYS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function PortalAcademicCalendarTab({
  projectId,
  themeColor,
  events,
  canEdit = false,
  onEventAdded,
  onEventUpdated,
  onEventDeleted,
}) {
  const { lang } = useLanguage();
  const isEn = lang === 'EN';

  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [typeFilter, setTypeFilter] = useState('ALL');

  const [showModal, setShowModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [eventType, setEventType] = useState('Acara Khusus');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthLabel = currentDate.toLocaleDateString(
    isEn ? 'en-US' : 'id-ID',
    { month: 'long', year: 'numeric' }
  );

  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysHeader = isEn ? DAYS_EN : DAYS_ID;

  const filteredEvents = useMemo(() => {
    const list =
      typeFilter === 'ALL'
        ? events
        : events.filter((ev) => ev.event_type === typeFilter);
    return [...list].sort((a, b) => a.event_date.localeCompare(b.event_date));
  }, [events, typeFilter]);

  const openCreateModal = (presetDate = '') => {
    setEditingEvent(null);
    setTitle('');
    setEventDate(presetDate || new Date().toISOString().slice(0, 10));
    setEndDate('');
    setEventType('Acara Khusus');
    setDescription('');
    setError('');
    setShowModal(true);
  };

  const openEditModal = (ev) => {
    setEditingEvent(ev);
    setTitle(ev.title);
    setEventDate(ev.event_date);
    setEndDate(ev.end_date || '');
    setEventType(ev.event_type || 'Acara Khusus');
    setDescription(ev.description || '');
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim() || !eventDate) {
      setError('Judul agenda dan tanggal mulai wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        project_id: projectId,
        title: title.trim(),
        event_date: eventDate,
        end_date: endDate || null,
        event_type: eventType,
        description: description.trim(),
      };

      if (editingEvent) {
        const { data, error: updErr } = await supabase
          .from('academic_calendar_events')
          .update(payload)
          .eq('id', editingEvent.id)
          .select()
          .single();

        if (updErr) throw updErr;
        onEventUpdated?.(data);
      } else {
        const { data, error: insErr } = await supabase
          .from('academic_calendar_events')
          .insert(payload)
          .select()
          .single();

        if (insErr) throw insErr;
        onEventAdded?.(data);
      }
      setShowModal(false);
    } catch (err) {
      setError(err.message || 'Gagal menyimpan agenda kalender.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    const { error: delErr } = await supabase
      .from('academic_calendar_events')
      .delete()
      .eq('id', id);

    if (!delErr) {
      onEventDeleted?.(id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {isEn
              ? 'Academic Calendar (1 Semester)'
              : 'Kalender Akademik 1 Semester'}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {canEdit
              ? 'Kelola jadwal libur sekolah, ujian, rapat orang tua/guru, dan acara khusus.'
              : isEn
                ? 'View school holidays, exams, meetings, and special events.'
                : 'Pantau jadwal libur sekolah, ujian, rapat, dan acara khusus satu semester.'}
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => openCreateModal()}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:opacity-95 shrink-0"
            style={{ backgroundColor: themeColor }}
          >
            <Plus className="w-4 h-4" />
            + Tambah Agenda
          </button>
        )}
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTypeFilter('ALL')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
            typeFilter === 'ALL'
              ? 'text-white border-transparent'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
          style={typeFilter === 'ALL' ? { backgroundColor: themeColor } : undefined}
        >
          {isEn ? 'All Categories' : 'Semua Agenda'}
        </button>
        {EVENT_TYPES.map((et) => (
          <button
            key={et.type}
            type="button"
            onClick={() => setTypeFilter(et.type)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
              typeFilter === et.type
                ? 'text-white border-transparent'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
            style={
              typeFilter === et.type ? { backgroundColor: et.dot } : undefined
            }
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{
                backgroundColor: typeFilter === et.type ? '#fff' : et.dot,
              }}
            />
            {et.type}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kalender Visual Bulanan */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarRange className="w-4 h-4 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900 capitalize">
                {monthLabel}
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

          <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50">
            {daysHeader.map((d) => (
              <div
                key={d}
                className="py-2 text-center text-[11px] font-bold uppercase text-slate-500"
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {Array.from({ length: firstDayOffset }).map((_, i) => (
              <div key={`empty-${i}`} className="min-h-[82px] bg-slate-50/40" />
            ))}

            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
              const dateKey = `${year}-${String(month + 1).padStart(
                2,
                '0'
              )}-${String(day).padStart(2, '0')}`;
              const dayEvents = filteredEvents.filter(
                (ev) => ev.event_date === dateKey
              );

              return (
                <div
                  key={day}
                  onClick={() => canEdit && openCreateModal(dateKey)}
                  className={`min-h-[82px] p-1.5 flex flex-col gap-1 ${
                    canEdit ? 'hover:bg-slate-50 cursor-pointer' : ''
                  }`}
                >
                  <span className="text-xs font-semibold text-slate-700">
                    {day}
                  </span>
                  {dayEvents.map((ev) => {
                    const meta =
                      EVENT_TYPES.find((t) => t.type === ev.event_type) ||
                      EVENT_TYPES[3];
                    return (
                      <div
                        key={ev.id}
                        className="rounded px-1.5 py-0.5 text-[9px] font-semibold text-white truncate"
                        style={{ backgroundColor: meta.dot }}
                        title={ev.title}
                      >
                        {ev.title}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* Daftar Agenda Semester */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
            {isEn ? 'Semester Agenda List' : 'Daftar Agenda 1 Semester'} (
            {filteredEvents.length})
          </h3>

          {filteredEvents.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              Belum ada agenda akademik untuk kategori ini.
            </p>
          ) : (
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {filteredEvents.map((ev) => {
                const meta =
                  EVENT_TYPES.find((t) => t.type === ev.event_type) ||
                  EVENT_TYPES[3];
                const formattedDate = new Date(
                  `${ev.event_date}T00:00:00`
                ).toLocaleDateString(isEn ? 'en-US' : 'id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                });

                return (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-slate-200 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${meta.badge}`}
                      >
                        {ev.event_type}
                      </span>

                      {canEdit && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditModal(ev)}
                            className="p-1 rounded-md text-slate-500 hover:bg-slate-100"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(ev.id)}
                            className="p-1 rounded-md text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <p className="text-sm font-bold text-slate-900">
                      {ev.title}
                    </p>
                    <p className="text-xs font-medium text-slate-500">
                      {formattedDate}
                      {ev.end_date ? ` s/d ${ev.end_date}` : ''}
                    </p>
                    {ev.description && (
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {ev.description}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal Tambah / Edit Agenda (Khusus Admin) */}
      {canEdit && showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingEvent ? 'Edit Agenda Akademik' : 'Tambah Agenda Semester'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Judul Agenda
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Ujian Tengah Semester"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kategori Agenda
              </label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {EVENT_TYPES.map((et) => (
                  <option key={et.type} value={et.type}>
                    {et.type}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tanggal Mulai
                </label>
                <input
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tanggal Selesai (Opsional)
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Keterangan (Opsional)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detail lokasi atau catatan agenda..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                style={{ backgroundColor: themeColor }}
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Simpan Agenda
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
