import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Megaphone,
  Pencil,
  Pin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useLanguage } from '../../context/LanguageContext';

const ANNOUNCEMENT_CATEGORIES = ['Info Umum', 'Kegiatan', 'Penting'];
const ANNOUNCEMENT_BADGES = {
  Penting: 'bg-rose-50 text-rose-700 border-rose-200',
  Kegiatan: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Info Umum': 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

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

export default function PortalInfoCalendarTab({
  projectId,
  themeColor,
  announcements = [],
  events = [],
  activeSemester = 1,
  canEdit = false,
  authorName = 'Admin Sekolah',
  onAnnouncementAdded,
  onAnnouncementUpdated,
  onAnnouncementDeleted,
  onEventAdded,
  onEventUpdated,
  onEventDeleted,
  isPreview = false,
}) {
  const { lang, t } = useLanguage();
  const isEn = lang === 'EN';

  // Calendar state
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [typeFilter, setTypeFilter] = useState('ALL');

  // Announcement Modal state
  const [showAnnModal, setShowAnnModal] = useState(false);
  const [editingAnn, setEditingAnn] = useState(null);
  const [annTitle, setAnnTitle] = useState('');
  const [annCategory, setAnnCategory] = useState('Info Umum');
  const [annContent, setAnnContent] = useState('');
  const [annPinned, setAnnPinned] = useState(false);
  const [annScope, setAnnScope] = useState(() => String(activeSemester));
  const [submittingAnn, setSubmittingAnn] = useState(false);
  const [annError, setAnnError] = useState('');

  const [annSemMap, setAnnSemMap] = useState(() => {
    if (!projectId || isPreview) return {};
    try {
      const raw = localStorage.getItem(`ann_sem_${projectId}`);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [evSemMap, setEvSemMap] = useState(() => {
    if (!projectId || isPreview) return {};
    try {
      const raw = localStorage.getItem(`cal_sem_${projectId}`);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const persistAnnSemester = (id, scopeVal) => {
    if (!id) return;
    setAnnSemMap((prev) => {
      const next = { ...prev, [id]: scopeVal };
      if (projectId && !isPreview) {
        try {
          localStorage.setItem(`ann_sem_${projectId}`, JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  const persistEvSemester = (id, semNum) => {
    if (!id) return;
    setEvSemMap((prev) => {
      const next = { ...prev, [id]: semNum };
      if (projectId && !isPreview) {
        try {
          localStorage.setItem(`cal_sem_${projectId}`, JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  // Calendar Event Modal state
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [evTitle, setEvTitle] = useState('');
  const [evDate, setEvDate] = useState('');
  const [evEndDate, setEvEndDate] = useState('');
  const [evType, setEvType] = useState('Acara Khusus');
  const [evDesc, setEvDesc] = useState('');
  const [submittingEv, setSubmittingEv] = useState(false);
  const [evError, setEvError] = useState('');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthLabel = currentDate.toLocaleDateString(
    isEn ? 'en-US' : 'id-ID',
    { month: 'long', year: 'numeric' }
  );
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysHeader = isEn ? DAYS_EN : DAYS_ID;

  const sortedAnnouncements = useMemo(() => {
    return [...announcements]
      .filter((a) => {
        const scope = annSemMap[a?.id] || '1';
        return scope === 'ALL' || Number(scope) === activeSemester;
      })
      .sort((a, b) => {
        if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
        return (
          new Date(b.published_at).getTime() -
          new Date(a.published_at).getTime()
        );
      });
  }, [announcements, activeSemester, annSemMap]);

  const filteredEvents = useMemo(() => {
    const list = events.filter((ev) => {
      if (typeFilter !== 'ALL' && ev.event_type !== typeFilter) return false;
      const sem = evSemMap[ev?.id] ? Number(evSemMap[ev.id]) : 1;
      return sem === activeSemester;
    });
    return [...list].sort((a, b) => a.event_date.localeCompare(b.event_date));
  }, [events, typeFilter, activeSemester, evSemMap]);

  // Announcement Handlers
  const openCreateAnn = () => {
    setEditingAnn(null);
    setAnnTitle('');
    setAnnCategory('Info Umum');
    setAnnContent('');
    setAnnPinned(false);
    setAnnScope(String(activeSemester));
    setAnnError('');
    setShowAnnModal(true);
  };

  const openEditAnn = (item) => {
    setEditingAnn(item);
    setAnnTitle(item.title);
    setAnnCategory(item.category || 'Info Umum');
    setAnnContent(item.content || '');
    setAnnPinned(Boolean(item.is_pinned));
    setAnnScope(annSemMap[item?.id] || '1');
    setAnnError('');
    setShowAnnModal(true);
  };

  const handleSubmitAnn = async (e) => {
    e.preventDefault();
    setAnnError('');
    if (!annTitle.trim() || !annContent.trim()) {
      setAnnError('Judul dan isi pengumuman wajib diisi.');
      return;
    }

    setSubmittingAnn(true);
    try {
      if (isPreview) {
        if (editingAnn) {
          onAnnouncementUpdated?.({
            ...editingAnn,
            title: annTitle.trim(),
            category: annCategory,
            content: annContent.trim(),
            is_pinned: annPinned,
          });
        } else {
          onAnnouncementAdded?.({
            id: `local-ann-${Date.now()}`,
            project_id: projectId,
            title: annTitle.trim(),
            category: annCategory,
            content: annContent.trim(),
            is_pinned: annPinned,
            author_name: authorName,
            published_at: new Date().toISOString(),
          });
        }
        setShowAnnModal(false);
        return;
      }
      if (editingAnn) {
        const { data, error } = await supabase
          .from('school_announcements')
          .update({
            title: annTitle.trim(),
            category: annCategory,
            content: annContent.trim(),
            is_pinned: annPinned,
          })
          .eq('id', editingAnn.id)
          .select()
          .single();
        if (error) throw error;
        persistAnnSemester(data?.id, annScope);
        onAnnouncementUpdated?.(data);
      } else {
        const { data, error } = await supabase
          .from('school_announcements')
          .insert({
            project_id: projectId,
            title: annTitle.trim(),
            category: annCategory,
            content: annContent.trim(),
            is_pinned: annPinned,
            author_name: authorName,
          })
          .select()
          .single();
        if (error) throw error;
        persistAnnSemester(data?.id, annScope);
        onAnnouncementAdded?.(data);
      }
      setShowAnnModal(false);
    } catch (err) {
      setAnnError(err.message || 'Gagal menyimpan pengumuman.');
    } finally {
      setSubmittingAnn(false);
    }
  };

  const handleTogglePin = async (item) => {
    if (isPreview) {
      onAnnouncementUpdated?.({ ...item, is_pinned: !item.is_pinned });
      return;
    }
    const { data, error } = await supabase
      .from('school_announcements')
      .update({ is_pinned: !item.is_pinned })
      .eq('id', item.id)
      .select()
      .single();
    if (!error && data) {
      onAnnouncementUpdated?.(data);
    }
  };

  const handleDeleteAnn = async (id) => {
    if (isPreview) {
      onAnnouncementDeleted?.(id);
      return;
    }
    const { error } = await supabase
      .from('school_announcements')
      .delete()
      .eq('id', id);
    if (!error) {
      onAnnouncementDeleted?.(id);
    }
  };

  // Calendar Event Handlers
  const openCreateEvent = (presetDate = '') => {
    setEditingEvent(null);
    setEvTitle('');
    setEvDate(presetDate || new Date().toISOString().slice(0, 10));
    setEvEndDate('');
    setEvType('Acara Khusus');
    setEvDesc('');
    setEvError('');
    setShowEventModal(true);
  };

  const openEditEvent = (ev) => {
    setEditingEvent(ev);
    setEvTitle(ev.title);
    setEvDate(ev.event_date);
    setEvEndDate(ev.end_date || '');
    setEvType(ev.event_type || 'Acara Khusus');
    setEvDesc(ev.description || '');
    setEvError('');
    setShowEventModal(true);
  };

  const handleSubmitEvent = async (e) => {
    e.preventDefault();
    setEvError('');
    if (!evTitle.trim() || !evDate) {
      setEvError('Judul agenda dan tanggal mulai wajib diisi.');
      return;
    }

    setSubmittingEv(true);
    try {
      const payload = {
        project_id: projectId,
        title: evTitle.trim(),
        event_date: evDate,
        end_date: evEndDate || null,
        event_type: evType,
        description: evDesc.trim(),
      };

      if (isPreview) {
        if (editingEvent) {
          onEventUpdated?.({ ...editingEvent, ...payload });
        } else {
          onEventAdded?.({ ...payload, id: `local-ev-${Date.now()}` });
        }
        setShowEventModal(false);
        return;
      }

      if (editingEvent) {
        const { data, error } = await supabase
          .from('academic_calendar_events')
          .update(payload)
          .eq('id', editingEvent.id)
          .select()
          .single();
        if (error) throw error;
        persistEvSemester(data?.id, activeSemester);
        onEventUpdated?.(data);
      } else {
        const { data, error } = await supabase
          .from('academic_calendar_events')
          .insert(payload)
          .select()
          .single();
        if (error) throw error;
        persistEvSemester(data?.id, activeSemester);
        onEventAdded?.(data);
      }
      setShowEventModal(false);
    } catch (err) {
      setEvError(err.message || 'Gagal menyimpan agenda.');
    } finally {
      setSubmittingEv(false);
    }
  };

  const handleDeleteEvent = async (id) => {
    if (isPreview) {
      onEventDeleted?.(id);
      return;
    }
    const { error } = await supabase
      .from('academic_calendar_events')
      .delete()
      .eq('id', id);
    if (!error) {
      onEventDeleted?.(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & 2 Tombol Aksi Khusus Admin */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {isEn
              ? 'School Info & Academic Calendar'
              : 'Info & Kalender Akademik Sekolah'}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {canEdit
              ? isEn
                ? 'Manage official school announcements and 1-semester academic events in one view.'
                : 'Kelola pengumuman resmi sekolah dan agenda akademik 1 semester dalam satu tampilan.'
              : isEn
                ? 'View official school announcements and 1-semester academic calendar.'
                : 'Pantau papan pengumuman sekolah serta jadwal libur, ujian, dan acara selama satu semester.'}
          </p>
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={openCreateAnn}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 shadow-xs transition"
            >
              <Plus className="w-3.5 h-3.5 text-indigo-600" />
              {isEn ? '+ New Announcement' : '+ Buat Pengumuman'}
            </button>
            <button
              type="button"
              onClick={() => openCreateEvent()}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95 transition"
              style={{ backgroundColor: themeColor }}
            >
              <Plus className="w-3.5 h-3.5" />
              {isEn ? '+ Add Event' : '+ Tambah Agenda'}
            </button>
          </div>
        )}
      </div>

      {/* Layout 2 Kolom Responsif */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* KOLOM KIRI: Kalender Akademik 1 Semester + Filter Kategori */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTypeFilter('ALL')}
              className={`rounded-full px-3 py-1 text-xs font-semibold border transition ${
                typeFilter === 'ALL'
                  ? 'text-white border-transparent'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
              style={
                typeFilter === 'ALL' ? { backgroundColor: themeColor } : undefined
              }
            >
              {isEn ? 'All' : 'Semua'}
            </button>
            {EVENT_TYPES.map((et) => (
              <button
                key={et.type}
                type="button"
                onClick={() => setTypeFilter(et.type)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border transition ${
                  typeFilter === et.type
                    ? 'text-white border-transparent'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
                style={
                  typeFilter === et.type
                    ? { backgroundColor: et.dot }
                    : undefined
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

          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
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
                <div
                  key={`empty-${i}`}
                  className="min-h-[86px] bg-slate-50/40"
                />
              ))}

              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(
                (day) => {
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
                      onClick={() => canEdit && openCreateEvent(dateKey)}
                      className={`min-h-[86px] p-1.5 flex flex-col gap-1 ${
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
                }
              )}
            </div>
          </div>
        </div>

        {/* KOLOM KANAN: 2 Seksi Vertikal (Pengumuman & Daftar Agenda 1 Semester) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Seksi Atas: Papan Pengumuman & Berita Sekolah */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-indigo-600" />
                {isEn
                  ? 'School Announcements'
                  : 'Pengumuman & Berita Sekolah'}{' '}
                ({sortedAnnouncements.length})
              </h3>
            </div>

            {sortedAnnouncements.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                {isEn
                  ? 'No announcements published yet.'
                  : 'Belum ada pengumuman sekolah.'}
              </p>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {sortedAnnouncements.map((item) => {
                  const dateStr = new Date(
                    item.published_at
                  ).toLocaleDateString(isEn ? 'en-US' : 'id-ID', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  });
                  const badgeClass =
                    ANNOUNCEMENT_BADGES[item.category] ||
                    ANNOUNCEMENT_BADGES['Info Umum'];

                  return (
                    <article
                      key={item.id}
                      className={`rounded-xl border p-3.5 space-y-1.5 ${
                        item.is_pinned
                          ? 'border-indigo-300 bg-indigo-50/30'
                          : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeClass}`}
                          >
                            {item.category}
                          </span>
                          {item.is_pinned && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                              <Pin className="w-2.5 h-2.5" />
                              Pinned
                            </span>
                          )}
                          <span className="text-[10px] text-slate-400">
                            {dateStr}
                          </span>
                        </div>

                        {canEdit && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleTogglePin(item)}
                              title={item.is_pinned ? 'Unpin' : 'Pin'}
                              className={`p-1 rounded-md transition ${
                                item.is_pinned
                                  ? 'text-amber-600 bg-amber-50'
                                  : 'text-slate-400 hover:bg-slate-100'
                              }`}
                            >
                              <Pin className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditAnn(item)}
                              className="p-1 rounded-md text-slate-500 hover:bg-slate-100"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAnn(item.id)}
                              className="p-1 rounded-md text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>

                      <h4 className="text-xs font-bold text-slate-900">
                        {item.title}
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                        {item.content}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Seksi Bawah: Daftar Agenda 1 Semester */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CalendarRange className="w-4 h-4 text-emerald-600" />
                {isEn
                  ? 'Semester Agenda List'
                  : 'Daftar Agenda 1 Semester'}{' '}
                ({filteredEvents.length})
              </h3>
            </div>

            {filteredEvents.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                {isEn
                  ? 'No agenda events for this filter.'
                  : 'Belum ada agenda akademik untuk kategori ini.'}
              </p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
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
                      className="rounded-xl border border-slate-200 p-3 space-y-1"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.badge}`}
                        >
                          {ev.event_type}
                        </span>

                        {canEdit && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditEvent(ev)}
                              className="p-1 rounded-md text-slate-500 hover:bg-slate-100"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteEvent(ev.id)}
                              className="p-1 rounded-md text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>

                      <p className="text-xs font-bold text-slate-900">
                        {ev.title}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500">
                        {formattedDate}
                        {ev.end_date ? ` s/d ${ev.end_date}` : ''}
                      </p>
                      {ev.description && (
                        <p className="text-[11px] text-slate-600">
                          {ev.description}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Modal Create / Edit Pengumuman (Admin) */}
      {canEdit && showAnnModal && (
        <div
          onClick={() => setShowAnnModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmitAnn}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingAnn
                  ? isEn
                    ? 'Edit Announcement'
                    : 'Edit Pengumuman'
                  : isEn
                    ? 'Create Announcement'
                    : 'Buat Pengumuman Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAnnModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {annError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{annError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isEn ? 'Announcement Title' : 'Judul Pengumuman'}
              </label>
              <input
                type="text"
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder={
                  isEn
                    ? 'Example: Semester Report Card Schedule'
                    : 'Contoh: Jadwal Pembagian Rapor Semester Ganjil'
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isEn ? 'Category' : 'Kategori'}
              </label>
              <select
                value={annCategory}
                onChange={(e) => setAnnCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {ANNOUNCEMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isEn ? 'Announcement Content' : 'Isi Pengumuman'}
              </label>
              <textarea
                rows={4}
                required
                value={annContent}
                onChange={(e) => setAnnContent(e.target.value)}
                placeholder={
                  isEn
                    ? 'Write complete information for teachers and parents...'
                    : 'Tulis informasi lengkap untuk guru dan orang tua...'
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={annPinned}
                onChange={(e) => setAnnPinned(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              {isEn
                ? 'Pin to top of announcement board'
                : 'Sematkan di paling atas papan pengumuman'}
            </label>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('announcementScopeLabel')}
              </label>
              <select
                value={annScope}
                onChange={(e) => setAnnScope(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm bg-white"
              >
                <option value="ALL">{t('crossSemesterOption')}</option>
                <option value="1">{t('semester1')}</option>
                <option value="2">{t('semester2')}</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAnnModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={submittingAnn}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                style={{ backgroundColor: themeColor }}
              >
                {submittingAnn && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                {isEn ? 'Save Announcement' : 'Simpan Pengumuman'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Create / Edit Agenda Kalender (Admin) */}
      {canEdit && showEventModal && (
        <div
          onClick={() => setShowEventModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmitEvent}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingEvent
                  ? isEn
                    ? 'Edit Academic Event'
                    : 'Edit Agenda Akademik'
                  : isEn
                    ? 'Add Semester Event'
                    : 'Tambah Agenda Semester'}
              </h3>
              <button
                type="button"
                onClick={() => setShowEventModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {evError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{evError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isEn ? 'Event Title' : 'Judul Agenda'}
              </label>
              <input
                type="text"
                required
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder={
                  isEn
                    ? 'Example: Midterm Examination'
                    : 'Contoh: Ujian Tengah Semester'
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isEn ? 'Event Category' : 'Kategori Agenda'}
              </label>
              <select
                value={evType}
                onChange={(e) => setEvType(e.target.value)}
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
                  {isEn ? 'Start Date' : 'Tanggal Mulai'}
                </label>
                <input
                  type="date"
                  required
                  value={evDate}
                  onChange={(e) => setEvDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isEn ? 'End Date (Optional)' : 'Tanggal Selesai (Opsional)'}
                </label>
                <input
                  type="date"
                  value={evEndDate}
                  onChange={(e) => setEvEndDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isEn ? 'Notes (Optional)' : 'Keterangan (Opsional)'}
              </label>
              <textarea
                rows={2}
                value={evDesc}
                onChange={(e) => setEvDesc(e.target.value)}
                placeholder={
                  isEn
                    ? 'Location details or event notes...'
                    : 'Detail lokasi atau catatan agenda...'
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowEventModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={submittingEv}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                style={{ backgroundColor: themeColor }}
              >
                {submittingEv && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                {isEn ? 'Save Event' : 'Simpan Agenda'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
