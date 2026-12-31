import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar as CalendarIcon,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Pencil,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useLanguage } from '../../context/LanguageContext';
import { getLocalDateString } from '../../utils/date';
import {
  getSemesterFromDateStr,
  normalizeSemesterLabel,
} from '../../utils/missions';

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

function makeRowId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `row-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function formatMissionLabel(m) {
  const num = String(m.mission_number || '').trim();
  const title = String(m.title || '').trim();
  if (num && title) return `${num}: ${title}`;
  return title || num || 'Unit Kurikulum';
}

export default function PortalLessonPlannerTab({
  projectId,
  themeColor,
  classes = [],
  missions = [],
  lessonPlans = [],
  selectedClass = 'ALL',
  activeSemester = 1,
  authorId,
  authorName,
  onPlanAdded,
  onPlansAdded,
  onPlanUpdated,
  onPlanDeleted,
  isPreview = false,
}) {
  const { lang, t } = useLanguage();
  const isEn = lang === 'EN';
  const locale = isEn ? 'en-US' : 'id-ID';

  const [todayDate] = useState(() => new Date());
  const todayKey = getLocalDateString(todayDate);

  // Rentang minggu berjalan (Senin - Minggu)
  const currentWeekDays = useMemo(() => {
    const dow = todayDate.getDay();
    const diffToMon = dow === 0 ? -6 : 1 - dow;
    const monday = new Date(todayDate);
    monday.setDate(todayDate.getDate() + diffToMon);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  }, [todayDate]);

  const currentWeekStartKey = getLocalDateString(currentWeekDays[0]);
  const currentWeekEndKey = getLocalDateString(currentWeekDays[6]);

  const defaultClassObj = useMemo(() => {
    if (selectedClass !== 'ALL') {
      return classes.find((c) => c.class_name === selectedClass) || null;
    }
    return classes[0] || null;
  }, [classes, selectedClass]);

  const defaultClassId = defaultClassObj?.id ? String(defaultClassObj.id) : '';
  const defaultClassName = defaultClassObj?.class_name || 'All Classes';

  const [scheduleScope, setScheduleScope] = useState('ALL');
  const [viewMode, setViewMode] = useState('Month'); // Day | Week | Month | Year
  const [currentDate, setCurrentDate] = useState(() => new Date());

  // State modal Single Add / Edit
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [newDateKey, setNewDateKey] = useState(() => getLocalDateString());
  const [newTime, setNewTime] = useState('09:00');
  const [newClassId, setNewClassId] = useState('');
  const [newClassName, setNewClassName] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [singleManualMode, setSingleManualMode] = useState(false);
  const [newNotes, setNewNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // State modal Batch Weekly Input — FLAT ARRAY, setiap baris punya `id` unik & independen
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchWeekOffset, setBatchWeekOffset] = useState(0);
  const [batchSessions, setBatchSessions] = useState([]);
  const [batchSaving, setBatchSaving] = useState(false);
  const [batchError, setBatchError] = useState('');

  // Helper filter misi strictly berdasarkan class_id & activeSemester
  const getMissionsForClass = (clsId, clsName) => {
    const targetSemLabel =
      activeSemester === 2 ? 'Semester 2' : 'Semester 1';
    let classScoped = missions;
    if (clsId && !String(clsId).startsWith('local-')) {
      classScoped = missions.filter(
        (m) => String(m.class_id || '') === String(clsId)
      );
    } else if (clsName && clsName !== 'All Classes') {
      const found = classes.find((c) => c.class_name === clsName);
      if (found) {
        classScoped = missions.filter(
          (m) => String(m.class_id || '') === String(found.id)
        );
      }
    }
    const semScoped = classScoped.filter(
      (m) => normalizeSemesterLabel(m.semester) === targetSemLabel
    );
    return semScoped.length > 0 ? semScoped : classScoped;
  };

  // Hitung daftar tanggal hari kerja (Senin - Jumat) pada minggu yang dipilih di modal Batch
  const batchWeekDays = useMemo(() => {
    const baseMonday = new Date(currentWeekDays[0]);
    baseMonday.setDate(baseMonday.getDate() + batchWeekOffset * 7);
    return Array.from({ length: 5 }, (_, i) => {
      const d = new Date(baseMonday);
      d.setDate(baseMonday.getDate() + i);
      return d;
    });
  }, [currentWeekDays, batchWeekOffset]);

  const batchWeekRangeLabel = useMemo(() => {
    if (batchWeekDays.length === 0) return '';
    const start = batchWeekDays[0].toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
    });
    const end = batchWeekDays[batchWeekDays.length - 1].toLocaleDateString(
      locale,
      { day: 'numeric', month: 'short', year: 'numeric' }
    );
    return `${start} – ${end}`;
  }, [batchWeekDays, locale]);

  // Pastikan setiap tanggal di minggu batch memiliki minimal 1 baris di flat array
  const ensureWeekRows = (existingList, targetDays) => {
    const next = [...existingList];
    for (const d of targetDays) {
      const dk = getLocalDateString(d);
      const hasAny = next.some((r) => r.plan_date === dk);
      if (!hasAny) {
        next.push({
          id: makeRowId(),
          plan_date: dk,
          enabled: false,
          class_id: defaultClassId,
          class_name: defaultClassName,
          plan_time: '09:00',
          title: '',
          manualMode: false,
          notes: '',
        });
      }
    }
    return next;
  };

  const openBatchModal = () => {
    setBatchError('');
    setBatchWeekOffset(0);
    const initialDays = Array.from({ length: 5 }, (_, i) => {
      const d = new Date(currentWeekDays[0]);
      d.setDate(d.getDate() + i);
      return d;
    });
    setBatchSessions(ensureWeekRows([], initialDays));
    setShowBatchModal(true);
  };

  const handleChangeBatchWeek = (newOffset) => {
    const baseMonday = new Date(currentWeekDays[0]);
    baseMonday.setDate(baseMonday.getDate() + newOffset * 7);
    const days = Array.from({ length: 5 }, (_, i) => {
      const d = new Date(baseMonday);
      d.setDate(baseMonday.getDate() + i);
      return d;
    });
    setBatchWeekOffset(newOffset);
    setBatchSessions((prev) => ensureWeekRows(prev, days));
  };

  // Update HANYA 1 baris berdasarkan `rowId` unik
  const updateBatchRow = (rowId, patch) => {
    setBatchSessions((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, ...patch } : row))
    );
  };

  const addBatchRowForDate = (planDate) => {
    setBatchSessions((prev) => [
      ...prev,
      {
        id: makeRowId(),
        plan_date: planDate,
        enabled: true,
        class_id: defaultClassId,
        class_name: defaultClassName,
        plan_time: '09:00',
        title: '',
        notes: '',
      },
    ]);
  };

  const removeBatchRowById = (rowId, planDate) => {
    setBatchSessions((prev) => {
      const countForDate = prev.filter((r) => r.plan_date === planDate).length;
      if (countForDate <= 1) return prev;
      return prev.filter((r) => r.id !== rowId);
    });
  };

  const visibleBatchDateKeys = useMemo(
    () => new Set(batchWeekDays.map((d) => getLocalDateString(d))),
    [batchWeekDays]
  );

  const activeBatchCount = useMemo(
    () =>
      batchSessions.filter(
        (r) =>
          visibleBatchDateKeys.has(r.plan_date) &&
          r.enabled &&
          r.title.trim().length > 0
      ).length,
    [batchSessions, visibleBatchDateKeys]
  );

  const handleSaveBatch = async (e) => {
    e.preventDefault();
    setBatchError('');

    const targetRows = batchSessions.filter(
      (r) => visibleBatchDateKeys.has(r.plan_date) && r.enabled
    );

    if (targetRows.length === 0) {
      setBatchError(
        'Centang minimal satu hari dan isi judul materi sebelum menyimpan.'
      );
      return;
    }

    const payloads = [];
    for (const row of targetRows) {
      if (!row.title.trim()) {
        const [yy, mm, dd] = row.plan_date.split('-').map(Number);
        const dayLabel = new Date(yy, mm - 1, dd).toLocaleDateString(locale, {
          weekday: 'long',
          day: 'numeric',
          month: 'short',
        });
        setBatchError(
          `Judul materi pada hari ${dayLabel} masih kosong. Isi judul materi atau hapus centang hari tersebut.`
        );
        return;
      }

      const matchedClass =
        classes.find((c) => String(c.id) === String(row.class_id)) ||
        classes.find((c) => c.class_name === row.class_name);

      payloads.push({
        project_id: projectId,
        class_id:
          matchedClass?.id && !String(matchedClass.id).startsWith('local-')
            ? matchedClass.id
            : null,
        class_name:
          matchedClass?.class_name || row.class_name?.trim() || 'All Classes',
        plan_date: row.plan_date,
        plan_time: row.plan_time || '09:00',
        title: row.title.trim(),
        notes: row.notes.trim(),
        created_by_id:
          authorId && !String(authorId).startsWith('local-') ? authorId : null,
        created_by_name: authorName || '',
      });
    }

    setBatchSaving(true);
    if (isPreview) {
      const localItems = payloads.map((p, i) => ({
        ...p,
        id: `local-plan-${Date.now()}-${i}`,
      }));
      setBatchSaving(false);
      if (onPlansAdded) {
        onPlansAdded(localItems);
      } else if (onPlanAdded) {
        localItems.forEach((item) => onPlanAdded(item));
      }
      setShowBatchModal(false);
      return;
    }

    const { data, error } = await supabase
      .from('lesson_plans')
      .insert(payloads)
      .select();
    setBatchSaving(false);

    if (error) {
      setBatchError(`Gagal menyimpan jadwal mingguan: ${error.message}`);
      return;
    }

    if (projectId && !isPreview && Array.isArray(data) && data.length > 0) {
      try {
        const raw = localStorage.getItem(`plan_sem_${projectId}`);
        const map = raw ? JSON.parse(raw) : {};
        for (const item of data) {
          if (item?.id) map[item.id] = activeSemester;
        }
        localStorage.setItem(`plan_sem_${projectId}`, JSON.stringify(map));
      } catch {
        // ignore
      }
    }

    if (onPlansAdded) {
      onPlansAdded(data || []);
    } else if (onPlanAdded) {
      (data || []).forEach((item) => onPlanAdded(item));
    }
    setShowBatchModal(false);
  };

  // Normalisasi seluruh jadwal dari Supabase (terfilter sesuai activeSemester)
  const normalizedEvents = useMemo(() => {
    let planSemMap = {};
    if (projectId && !isPreview) {
      try {
        const raw = localStorage.getItem(`plan_sem_${projectId}`);
        planSemMap = raw ? JSON.parse(raw) : {};
      } catch {
        planSemMap = {};
      }
    }

    const getPlanSemester = (p) => {
      if (p?.id && planSemMap[p.id]) {
        return Number(planSemMap[p.id]) === 2 ? 2 : 1;
      }
      const titleLower = String(p?.title || '').trim().toLowerCase();
      if (titleLower && missions.length > 0) {
        const matched = missions.find((m) => {
          const full = formatMissionLabel(m).toLowerCase();
          const tTitle = String(m.title || '').trim().toLowerCase();
          return titleLower === full || (tTitle && titleLower.includes(tTitle));
        });
        if (matched?.semester) {
          return normalizeSemesterLabel(matched.semester) === 'Semester 2'
            ? 2
            : 1;
        }
      }
      return getSemesterFromDateStr(String(p?.plan_date || '').slice(0, 10));
    };

    return (lessonPlans || [])
      .filter((p) => getPlanSemester(p) === activeSemester)
      .map((p) => ({
        id: p.id,
        dateKey: String(p.plan_date || '').slice(0, 10),
        time: p.plan_time || '09:00',
        title: p.title || '',
        notes: p.notes || '',
        classId: p.class_id ? String(p.class_id) : '',
        className: p.class_name || 'All Classes',
        createdById: p.created_by_id,
        createdByName: p.created_by_name || '',
      }));
  }, [lessonPlans, activeSemester, projectId, isPreview, missions]);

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

  // Jadwal minggu ini yang dikelompokkan per hari untuk Timeline Vertikal
  const thisWeekGroupedByDay = useMemo(() => {
    const weekItems = visibleEvents
      .filter(
        (ev) =>
          ev.dateKey >= currentWeekStartKey && ev.dateKey <= currentWeekEndKey
      )
      .sort((a, b) => {
        const cmpDate = a.dateKey.localeCompare(b.dateKey);
        if (cmpDate !== 0) return cmpDate;
        return a.time.localeCompare(b.time);
      });

    const map = new Map();
    for (const ev of weekItems) {
      if (!map.has(ev.dateKey)) map.set(ev.dateKey, []);
      map.get(ev.dateKey).push(ev);
    }
    return Array.from(map.entries()).map(([dateKey, items]) => ({
      dateKey,
      items,
    }));
  }, [visibleEvents, currentWeekStartKey, currentWeekEndKey]);

  const totalThisWeekSessions = useMemo(
    () => thisWeekGroupedByDay.reduce((sum, g) => sum + g.items.length, 0),
    [thisWeekGroupedByDay]
  );

  // Kalender navigasi
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysOfWeek = isEn ? DAYS_OF_WEEK_EN : DAYS_OF_WEEK_ID;
  const monthNames = isEn ? MONTHS_EN : MONTHS_ID;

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

  // Single modal Add / Edit
  const openAddForDate = (dateObj) => {
    setFormError('');
    setEditingPlanId(null);
    setNewDateKey(getLocalDateString(dateObj));
    setNewTime('09:00');
    setNewClassId(defaultClassId);
    setNewClassName(defaultClassName);
    setNewTitle('');
    setSingleManualMode(false);
    setNewNotes('');
    setShowAddModal(true);
  };

  const openEditEvent = (e, ev) => {
    e.stopPropagation();
    setFormError('');
    setEditingPlanId(ev.id);
    setNewDateKey(ev.dateKey);
    setNewTime(ev.time || '09:00');
    const matched =
      classes.find((c) => String(c.id) === String(ev.classId)) ||
      classes.find((c) => c.class_name === ev.className);
    const cid = matched ? String(matched.id) : '';
    const cname = matched?.class_name || ev.className || 'All Classes';
    setNewClassId(cid);
    setNewClassName(cname);
    setNewTitle(ev.title || '');
    const clsMissions = getMissionsForClass(cid, cname);
    const isPreset = clsMissions.some(
      (m) => formatMissionLabel(m) === (ev.title || '')
    );
    setSingleManualMode(!isPreset && Boolean(ev.title));
    setNewNotes(ev.notes || '');
    setShowAddModal(true);
  };

  const handleSaveSingle = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!newTitle.trim() || !newDateKey) {
      setFormError('Tanggal dan nama misi/aktivitas wajib diisi.');
      return;
    }

    setSaving(true);
    const matchedClass =
      classes.find((c) => String(c.id) === String(newClassId)) ||
      classes.find((c) => c.class_name === newClassName);

    const payload = {
      project_id: projectId,
      class_id:
        matchedClass?.id && !String(matchedClass.id).startsWith('local-')
          ? matchedClass.id
          : null,
      class_name:
        matchedClass?.class_name || newClassName.trim() || 'All Classes',
      plan_date: newDateKey,
      plan_time: newTime || '09:00',
      title: newTitle.trim(),
      notes: newNotes.trim(),
    };

    if (isPreview) {
      setSaving(false);
      if (editingPlanId) {
        onPlanUpdated?.({ ...payload, id: editingPlanId });
      } else {
        onPlanAdded?.({
          ...payload,
          id: `local-plan-${Date.now()}`,
          created_by_id: authorId || null,
          created_by_name: authorName || '',
        });
      }
      setEditingPlanId(null);
      setNewTitle('');
      setNewNotes('');
      setShowAddModal(false);
      return;
    }

    if (editingPlanId) {
      const { data, error } = await supabase
        .from('lesson_plans')
        .update(payload)
        .eq('id', editingPlanId)
        .select()
        .single();
      setSaving(false);
      if (error) {
        setFormError(`Gagal memperbarui jadwal: ${error.message}`);
        return;
      }
      onPlanUpdated?.(data);
    } else {
      const { data, error } = await supabase
        .from('lesson_plans')
        .insert({
          ...payload,
          created_by_id:
            authorId && !String(authorId).startsWith('local-')
              ? authorId
              : null,
          created_by_name: authorName || '',
        })
        .select()
        .single();
      setSaving(false);
      if (error) {
        setFormError(`Gagal menyimpan ke Supabase: ${error.message}`);
        return;
      }
      if (data?.id && projectId && !isPreview) {
        try {
          const raw = localStorage.getItem(`plan_sem_${projectId}`);
          const map = raw ? JSON.parse(raw) : {};
          map[data.id] = activeSemester;
          localStorage.setItem(`plan_sem_${projectId}`, JSON.stringify(map));
        } catch {
          // ignore
        }
      }
      onPlanAdded?.(data);
    }

    setEditingPlanId(null);
    setNewTitle('');
    setNewNotes('');
    setShowAddModal(false);
  };

  const handleDeleteEvent = async (e, eventId) => {
    e.stopPropagation();
    if (isPreview) {
      onPlanDeleted?.(eventId);
      return;
    }
    const { error } = await supabase
      .from('lesson_plans')
      .delete()
      .eq('id', eventId);
    if (!error) {
      onPlanDeleted?.(eventId);
    }
  };

  const singleModalMissions = getMissionsForClass(newClassId, newClassName);

  const currentDayKey = getLocalDateString(currentDate);
  const currentDayEvents = visibleEvents
    .filter((ev) => ev.dateKey === currentDayKey)
    .sort((a, b) => a.time.localeCompare(b.time));

  const todayDisplay = todayDate.toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const currentWeekRangeDisplay = useMemo(() => {
    const start = currentWeekDays[0].toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
    });
    const end = currentWeekDays[6].toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    return `${start} – ${end}`;
  }, [currentWeekDays, locale]);

  const formatTimelineDay = (dateKey) => {
    const [y, m, d] = String(dateKey || '').split('-').map(Number);
    if (!y || !m || !d) return dateKey;
    return new Date(y, m - 1, d).toLocaleDateString(locale, {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    });
  };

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
            onClick={openBatchModal}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95 transition"
            style={{ backgroundColor: themeColor }}
          >
            <CalendarRange className="w-3.5 h-3.5" />
            {isEn ? '+ Weekly Batch Input' : '+ Input Jadwal Mingguan'}
          </button>

          <button
            type="button"
            onClick={() => openAddForDate(currentDate)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="w-3.5 h-3.5" />
            {t('addScheduleBtn')}
          </button>
        </div>
      </div>

      {/* RINGKASAN ATAS — 2 KARTU BERBEDA SECARA VISUAL & STRUKTUR */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* KARTU KIRI: HARI INI (FOCUS CARD) */}
        <div
          className="lg:col-span-5 rounded-2xl p-5 text-white shadow-sm flex flex-col justify-between relative overflow-hidden"
          style={{
            background: `linear-gradient(145deg, ${themeColor} 0%, #0f172a 100%)`,
          }}
        >
          <div className="space-y-4 relative z-10">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 border border-white/25 px-3 py-1 text-[11px] font-bold uppercase tracking-wider backdrop-blur-xs">
                  <Sparkles className="w-3 h-3" />
                  {isEn ? 'Today Focus' : 'Hari Ini'}
                </span>
                <h3 className="mt-2.5 text-xl sm:text-2xl font-extrabold tracking-tight capitalize leading-snug">
                  {todayDisplay}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => openAddForDate(todayDate)}
                className="inline-flex items-center gap-1 rounded-xl bg-white text-slate-900 px-3 py-1.5 text-xs font-bold shadow-xs hover:bg-slate-100 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                {isEn ? 'Add' : 'Tambah'}
              </button>
            </div>

            {todayEvents.length === 0 ? (
              <div className="rounded-xl bg-white/10 border border-dashed border-white/25 p-6 text-center space-y-1.5">
                <CalendarIcon className="w-6 h-6 mx-auto text-white/70" />
                <p className="text-sm font-semibold text-white">
                  {isEn
                    ? 'No teaching schedule today'
                    : 'Tidak ada jadwal mengajar hari ini'}
                </p>
                <p className="text-xs text-white/70">
                  {isEn
                    ? 'Use Weekly Batch Input to plan your week.'
                    : 'Gunakan tombol Input Jadwal Mingguan untuk mengisi jadwal.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {todayEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl bg-white text-slate-900 p-4 shadow-sm flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900 text-white px-2.5 py-0.5 text-xs font-bold">
                          <Clock className="w-3 h-3" />
                          {ev.time} WIB
                        </span>
                        <span
                          className="rounded-lg px-2 py-0.5 text-[11px] font-bold text-white"
                          style={{ backgroundColor: themeColor }}
                        >
                          {ev.className}
                        </span>
                      </div>
                      <p className="text-base font-extrabold text-slate-900 leading-snug">
                        {ev.title}
                      </p>
                      {ev.notes && (
                        <p className="text-xs text-slate-500">{ev.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => openEditEvent(e, ev)}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                        title="Edit jadwal"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteEvent(e, ev.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                        title="Hapus jadwal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* KARTU KANAN: JADWAL MINGGU INI (WEEKLY TIMELINE LIST) */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <CalendarRange className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  {isEn ? 'This Week Schedule' : 'Jadwal Minggu Ini'}
                </h3>
                <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                  {totalThisWeekSessions} {isEn ? 'Sessions' : 'Sesi'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {currentWeekRangeDisplay}
              </p>
            </div>
            <button
              type="button"
              onClick={openBatchModal}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Plus className="w-3.5 h-3.5" />
              {isEn ? 'Weekly Input' : 'Isi Mingguan'}
            </button>
          </div>

          {thisWeekGroupedByDay.length === 0 ? (
            <div className="flex-1 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center flex flex-col items-center justify-center gap-1.5">
              <p className="text-xs font-semibold text-slate-600">
                {isEn
                  ? 'No teaching schedule this week'
                  : 'Belum ada jadwal mengajar minggu ini'}
              </p>
              <p className="text-[11px] text-slate-400">
                {isEn
                  ? 'Click Weekly Input to add Monday–Friday schedules at once.'
                  : 'Klik "Isi Mingguan" untuk mengisi jadwal Senin–Jumat sekaligus.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
              {thisWeekGroupedByDay.map((group) => {
                const isTodayGroup = group.dateKey === todayKey;
                return (
                  <div
                    key={group.dateKey}
                    className="relative pl-5 border-l-2 border-slate-200 space-y-2"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full absolute -left-[6px] top-1 ring-4 ring-white"
                      style={{
                        backgroundColor: isTodayGroup ? '#059669' : themeColor,
                      }}
                    />
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-800 capitalize">
                        {formatTimelineDay(group.dateKey)}
                      </span>
                      {isTodayGroup && (
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          Hari Ini
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      {group.items.map((ev) => (
                        <div
                          key={ev.id}
                          className="rounded-lg border border-slate-200/90 bg-slate-50/80 px-3 py-2 flex items-center justify-between gap-2 hover:bg-slate-50 transition"
                        >
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <span className="text-[11px] font-bold text-slate-500 tabular-nums shrink-0">
                              {ev.time}
                            </span>
                            <span
                              className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white shrink-0"
                              style={{ backgroundColor: themeColor }}
                            >
                              {ev.className}
                            </span>
                            <span className="text-xs font-semibold text-slate-900 truncate">
                              {ev.title}
                            </span>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => openEditEvent(e, ev)}
                              className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/70"
                              title="Edit jadwal"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteEvent(e, ev.id)}
                              className="p-1 rounded text-rose-400 hover:text-rose-600 hover:bg-rose-50"
                              title="Hapus jadwal"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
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
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0"
                        style={{ backgroundColor: themeColor }}
                      >
                        <Clock className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {ev.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {ev.className} • {ev.time} WIB
                          {ev.notes ? ` • ${ev.notes}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => openEditEvent(e, ev)}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70"
                        title="Edit jadwal"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteEvent(e, ev.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                        title="Hapus jadwal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 2. WEEK VIEW */}
        {viewMode === 'Week' && (
          <div className="grid grid-cols-1 sm:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
            {weekDays.map((dayObj) => {
              const key = getLocalDateString(dayObj);
              const dayEvents = visibleEvents
                .filter((ev) => ev.dateKey === key)
                .sort((a, b) => a.time.localeCompare(b.time));
              const isToday = key === todayKey;

              return (
                <div
                  key={key}
                  onClick={() => openAddForDate(dayObj)}
                  className={`min-h-[170px] p-3 hover:bg-slate-50 cursor-pointer transition flex flex-col gap-2 ${
                    isToday ? 'bg-emerald-50/40' : ''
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
                    </div>
                    <span
                      className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                        isToday ? 'text-white' : 'text-slate-700'
                      }`}
                      style={
                        isToday ? { backgroundColor: '#059669' } : undefined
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
                const dayEvents = visibleEvents
                  .filter((ev) => ev.dateKey === cellKey)
                  .sort((a, b) => a.time.localeCompare(b.time));

                return (
                  <div
                    key={day}
                    onClick={() => openAddForDate(cellDate)}
                    className={`min-h-[96px] p-2 hover:bg-slate-50 cursor-pointer transition flex flex-col gap-1 ${
                      isToday ? 'bg-emerald-50/40' : ''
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

        {/* 4. YEAR VIEW */}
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
                  className="card-lift text-left rounded-2xl border border-slate-200 bg-slate-50/70 p-4 hover:border-indigo-300 hover:bg-white flex flex-col justify-between min-h-[116px]"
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

      {/* MODAL 1: Single Add / Edit Schedule */}
      {showAddModal && (
        <div
          onClick={() => setShowAddModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveSingle}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingPlanId
                  ? isEn
                    ? 'Edit Schedule'
                    : 'Edit Jadwal'
                  : t('addScheduleModalTitle')}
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
                  value={newClassId || 'ALL_CLASSES'}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'ALL_CLASSES') {
                      setNewClassId('');
                      setNewClassName('All Classes');
                    } else {
                      const cls = classes.find((c) => String(c.id) === val);
                      setNewClassId(val);
                      setNewClassName(cls?.class_name || '');
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={String(cls.id)}>
                      {cls.class_name}
                    </option>
                  ))}
                  <option value="ALL_CLASSES">All Classes</option>
                </select>
              ) : (
                <input
                  type="text"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Misi / Unit Kurikulum
              </label>
              {singleModalMissions.length > 0 && (
                <select
                  value={
                    singleManualMode
                      ? '__MANUAL__'
                      : singleModalMissions.some(
                            (m) => formatMissionLabel(m) === newTitle
                          )
                        ? newTitle
                        : ''
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '__MANUAL__') {
                      setSingleManualMode(true);
                      if (
                        singleModalMissions.some(
                          (m) => formatMissionLabel(m) === newTitle
                        )
                      ) {
                        setNewTitle('');
                      }
                    } else {
                      setSingleManualMode(false);
                      setNewTitle(val);
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm mb-2"
                >
                  <option value="">— Pilih misi kurikulum kelas ini —</option>
                  {singleModalMissions.map((m) => {
                    const lbl = formatMissionLabel(m);
                    return (
                      <option key={m.id} value={lbl}>
                        {lbl}
                      </option>
                    );
                  })}
                  <option value="__MANUAL__">Ketik manual...</option>
                </select>
              )}

              {(singleManualMode || singleModalMissions.length === 0) && (
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ketik nama misi / aktivitas secara manual..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              )}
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
                {editingPlanId ? 'Simpan Perubahan' : 'Simpan Jadwal'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 2: Batch Input Jadwal Mingguan (Flat Array, Isolated per Row ID) */}
      {showBatchModal && (
        <div
          onClick={() => setShowBatchModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-5"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveBatch}
            className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-white shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header Sticky */}
            <div className="shrink-0 px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50/70">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <CalendarRange className="w-4 h-4 text-indigo-600" />
                  {isEn
                    ? 'Weekly Batch Schedule Input'
                    : 'Input Jadwal Mingguan (Batch)'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Setiap baris hari memiliki pilihan kelas &amp; misi yang terpisah dan bebas berbeda-beda.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBatchModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200/70"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Kontrol Navigasi Minggu */}
            <div className="shrink-0 px-5 sm:px-6 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-white">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => handleChangeBatchWeek(0)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      batchWeekOffset === 0
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Minggu Ini
                  </button>
                  <button
                    type="button"
                    onClick={() => handleChangeBatchWeek(1)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      batchWeekOffset === 1
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Minggu Depan
                  </button>
                </div>

                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleChangeBatchWeek(batchWeekOffset - 1)}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
                  >
                    <ChevronLeft className="w-3.5 h-3.5 text-slate-600" />
                  </button>
                  <span className="text-xs font-bold text-slate-700 px-2">
                    {batchWeekRangeLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleChangeBatchWeek(batchWeekOffset + 1)}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
                  >
                    <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                  </button>
                </div>
              </div>
            </div>

            {/* Body Scrollable */}
            <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4 space-y-3 bg-slate-50/50">
              {batchError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{batchError}</span>
                </div>
              )}

              {batchWeekDays.map((dayObj) => {
                const dateKey = getLocalDateString(dayObj);
                const rowsForDay = batchSessions.filter(
                  (r) => r.plan_date === dateKey
                );
                const dayLabel = dayObj.toLocaleDateString(locale, {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'short',
                });
                const isTodayRow = dateKey === todayKey;

                return (
                  <div
                    key={dateKey}
                    className={`rounded-xl border bg-white p-3.5 space-y-2.5 ${
                      isTodayRow
                        ? 'border-emerald-300 ring-1 ring-emerald-200'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 capitalize">
                          {dayLabel}
                        </span>
                        {isTodayRow && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            Hari Ini
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => addBatchRowForDate(dateKey)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Plus className="w-3 h-3" />
                        Tambah Sesi di Hari Ini
                      </button>
                    </div>

                    <div className="space-y-2">
                      {rowsForDay.map((row) => {
                        const rowMissions = getMissionsForClass(
                          row.class_id,
                          row.class_name
                        );
                        const selectedMissionVal = rowMissions.some(
                          (m) => formatMissionLabel(m) === row.title
                        )
                          ? row.title
                          : '';

                        return (
                          <div
                            key={row.id}
                            className={`rounded-xl border p-2.5 grid grid-cols-1 md:grid-cols-12 gap-2 items-start transition ${
                              row.enabled
                                ? 'border-slate-200 bg-slate-50/80'
                                : 'border-dashed border-slate-200 bg-white opacity-75'
                            }`}
                          >
                            {/* Checkbox aktif */}
                            <div className="md:col-span-1 flex items-center gap-2 md:pt-1.5">
                              <input
                                type="checkbox"
                                checked={row.enabled}
                                onChange={(e) =>
                                  updateBatchRow(row.id, {
                                    enabled: e.target.checked,
                                  })
                                }
                                className="w-4 h-4 rounded border-slate-300 text-indigo-600 cursor-pointer"
                              />
                              <span className="md:hidden text-xs font-semibold text-slate-600">
                                {row.enabled ? 'Aktif' : 'Kosong / Libur'}
                              </span>
                            </div>

                            {/* Dropdown Kelas independen */}
                            <div className="md:col-span-2">
                              <select
                                value={row.class_id || 'ALL_CLASSES'}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val === 'ALL_CLASSES') {
                                    updateBatchRow(row.id, {
                                      class_id: '',
                                      class_name: 'All Classes',
                                      enabled: true,
                                    });
                                  } else {
                                    const clsObj = classes.find(
                                      (c) => String(c.id) === val
                                    );
                                    updateBatchRow(row.id, {
                                      class_id: val,
                                      class_name: clsObj?.class_name || '',
                                      enabled: true,
                                    });
                                  }
                                }}
                                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                              >
                                {classes.map((cls) => (
                                  <option key={cls.id} value={String(cls.id)}>
                                    {cls.class_name}
                                  </option>
                                ))}
                                <option value="ALL_CLASSES">All Classes</option>
                              </select>
                            </div>

                            {/* Input Jam independen */}
                            <div className="md:col-span-2">
                              <input
                                type="time"
                                value={row.plan_time}
                                onChange={(e) =>
                                  updateBatchRow(row.id, {
                                    plan_time: e.target.value,
                                    enabled: true,
                                  })
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                              />
                            </div>

                            {/* Dropdown Misi Kurikulum + Opsi "Ketik manual..." independen */}
                            <div className="md:col-span-4 space-y-1">
                              {rowMissions.length > 0 && (
                                <select
                                  value={
                                    row.manualMode
                                      ? '__MANUAL__'
                                      : selectedMissionVal
                                  }
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    if (val === '__MANUAL__') {
                                      updateBatchRow(row.id, {
                                        manualMode: true,
                                        enabled: true,
                                        title:
                                          selectedMissionVal === row.title
                                            ? ''
                                            : row.title,
                                      });
                                    } else {
                                      updateBatchRow(row.id, {
                                        manualMode: false,
                                        title: val,
                                        enabled: val.length > 0,
                                      });
                                    }
                                  }}
                                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                                >
                                  <option value="">
                                    — Pilih misi kurikulum kelas ini —
                                  </option>
                                  {rowMissions.map((m) => {
                                    const lbl = formatMissionLabel(m);
                                    return (
                                      <option key={m.id} value={lbl}>
                                        {lbl}
                                      </option>
                                    );
                                  })}
                                  <option value="__MANUAL__">
                                    Ketik manual...
                                  </option>
                                </select>
                              )}

                              {(row.manualMode || rowMissions.length === 0) && (
                                <input
                                  type="text"
                                  value={row.title}
                                  onChange={(e) =>
                                    updateBatchRow(row.id, {
                                      title: e.target.value,
                                      enabled:
                                        e.target.value.trim().length > 0 ||
                                        row.enabled,
                                    })
                                  }
                                  placeholder="Ketik judul materi / misi..."
                                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                                />
                              )}
                            </div>

                            {/* Catatan + Hapus Baris */}
                            <div className="md:col-span-3 flex items-center gap-1.5">
                              <input
                                type="text"
                                value={row.notes}
                                onChange={(e) =>
                                  updateBatchRow(row.id, {
                                    notes: e.target.value,
                                  })
                                }
                                placeholder="Catatan (opsional)"
                                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                              />
                              {rowsForDay.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    removeBatchRowById(row.id, dateKey)
                                  }
                                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 shrink-0"
                                  title="Hapus baris sesi"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer Sticky */}
            <div className="shrink-0 px-5 sm:px-6 py-3.5 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                <span className="font-bold text-slate-800">
                  {activeBatchCount}
                </span>{' '}
                sesi aktif siap disimpan
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowBatchModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={batchSaving}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-xs disabled:opacity-60"
                  style={{ backgroundColor: themeColor }}
                >
                  {batchSaving && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  {isEn
                    ? 'Save All Weekly Schedules'
                    : 'Simpan Semua Jadwal Minggu Ini'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
