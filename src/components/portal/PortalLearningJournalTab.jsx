import { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Pencil,
  Plus,
  Printer,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import SchoolLogo from '../SchoolLogo';
import SemesterAttendanceDonut from '../SemesterAttendanceDonut';
import { useLanguage } from '../../context/LanguageContext';
import { getObservationDateString } from '../../utils/date';
import {
  getSemesterFromDateStr,
  resolveObservationSemesterNumber,
} from '../../utils/missions';
import {
  isDefaultAttendanceNote,
  normalizeAttendanceStatus,
} from '../../utils/attendance';

const DEFAULT_OBJECTIVES = [
  'Mengembangkan kemampuan berpikir kritis, kreativitas rekayasa, dan inovasi digital melalui proyek STEM berbasis misi.',
  'Melatih kemampuan komunikasi, kerja sama tim, dan pemecahan masalah secara mandiri saat menghadapi tantangan teknis.',
];

const DEFAULT_SKILLS_RUBRIC = [
  {
    skill: 'Keterlibatan Aktif (Active Engagement)',
    ability: 'Berpartisipasi aktif dalam diskusi, eksperimen, dan penyelesaian misi.',
    description:
      'Menunjukkan rasa ingin tahu yang tinggi dan antusias mencoba solusi baru selama sesi eksplorasi berlangsung.',
  },
  {
    skill: 'Kreatif (Creativity)',
    ability: 'Menghasilkan ide orisinal saat merancang proyek atau purwarupa.',
    description:
      'Mampu memodifikasi desain dasar menjadi karya unik sesuai imajinasi dan fungsi yang diharapkan.',
  },
  {
    skill: 'Digital Innovation & Inquiry',
    ability: 'Memahami alur logika, sensor, atau konsep teknologi sederhana.',
    description:
      'Mengajukan pertanyaan kritis dan menguji coba hipotesis dengan pendekatan berbasis data dan teknologi.',
  },
  {
    skill: 'Problem Solving',
    ability: 'Mengidentifikasi kendala teknis dan melakukan perbaikan mandiri.',
    description:
      'Tetap tenang saat menghadapi kegagalan uji coba serta mampu menemukan alternatif penyelesaian yang efektif.',
  },
  {
    skill: 'Collaboration',
    ability: 'Bekerja sama, berbagi peran, dan menghargai pendapat teman.',
    description:
      'Berkomunikasi dengan jelas dalam tim dan mendukung rekan kelompok hingga misi selesai tepat waktu.',
  },
];

export default function PortalLearningJournalTab({
  projectId,
  schoolName,
  logoUrl,
  themeColor,
  classes = [],
  selectedClass = 'ALL',
  students,
  observations,
  missions = [],
  attendanceRecords = [],
  journals = [],
  onJournalSaved,
  selectedStudentId: externalStudentId,
  selectedSemester: externalSemester,
  onSemesterChange,
  hideStudentSelector = false,
  hideHeaderActions = false,
  hideAttendanceSection = false,
  isPreview = false,
}) {
  const { lang, t } = useLanguage();
  const isEn = lang === 'EN';
  const [internalStudentId, setInternalStudentId] = useState(
    students[0]?.id || ''
  );
  const [internalSemester, setInternalSemester] = useState(1);

  const activeSemester =
    externalSemester === 1 || externalSemester === 2
      ? externalSemester
      : internalSemester;

  const handleSemesterSelect = (sem) => {
    if (onSemesterChange) {
      onSemesterChange(sem);
    } else {
      setInternalSemester(sem);
    }
  };

  const selectedClassObj = useMemo(() => {
    if (!selectedClass || selectedClass === 'ALL') return null;
    const target = String(selectedClass).trim().toLowerCase();
    return (
      classes.find(
        (c) =>
          c.id === selectedClass ||
          String(c.class_name || '').trim().toLowerCase() === target
      ) || null
    );
  }, [classes, selectedClass]);

  const filteredStudents = useMemo(() => {
    const list = students ?? [];
    let semMap = {};
    if (!isPreview && projectId) {
      try {
        const raw = localStorage.getItem(`student_sem_${projectId}`);
        semMap = raw ? JSON.parse(raw) : {};
      } catch {
        semMap = {};
      }
    }

    return list.filter((s) => {
      if (!s) return false;
      // 1. Filter ketat per kelas (class_id bila tersedia, atau exact class_name)
      if (selectedClass && selectedClass !== 'ALL') {
        const targetName = String(
          selectedClassObj?.class_name || selectedClass
        )
          .trim()
          .toLowerCase();
        if (selectedClassObj?.id && s.class_id) {
          if (s.class_id !== selectedClassObj.id) return false;
        } else if (
          String(s.class_name || '').trim().toLowerCase() !== targetName
        ) {
          return false;
        }
      }

      // 2. Filter per semester aktif (skip untuk mode preview/hideStudentSelector)
      if (isPreview || hideStudentSelector) return true;
      const hasObsInSem = (observations ?? []).some(
        (o) =>
          o?.student_id === s.id &&
          resolveObservationSemesterNumber(o, missions) === activeSemester
      );
      if (hasObsInSem) return true;
      const tagged = semMap[s.id];
      if (Array.isArray(tagged)) return tagged.includes(activeSemester);
      if (tagged) return Number(tagged) === activeSemester;
      return activeSemester === 1;
    });
  }, [
    students,
    selectedClass,
    selectedClassObj,
    isPreview,
    hideStudentSelector,
    projectId,
    observations,
    missions,
    activeSemester,
  ]);

  const activeStudentId =
    externalStudentId || internalStudentId || filteredStudents[0]?.id;

  const student = useMemo(
    () =>
      filteredStudents.find((s) => s.id === activeStudentId) ||
      filteredStudents[0] ||
      null,
    [filteredStudents, activeStudentId]
  );

  const studentObservations = useMemo(() => {
    if (!student) return [];
    return observations
      .filter(
        (o) =>
          o.student_id === student.id &&
          resolveObservationSemesterNumber(o, missions) === activeSemester
      )
      .sort((a, b) =>
        String(getObservationDateString(b)).localeCompare(
          String(getObservationDateString(a))
        )
      );
  }, [observations, student, missions, activeSemester]);

  const semesterAttendanceRecords = useMemo(() => {
    if (!student) return [];
    return (attendanceRecords ?? []).filter((r) => {
      if (r?.student_id !== student.id) return false;
      const d = String(r?.attendance_date || '').slice(0, 10);
      return d ? getSemesterFromDateStr(d) === activeSemester : false;
    });
  }, [attendanceRecords, student, activeSemester]);

  const latestObservation = studentObservations[0] || null;

  // Hitung otomatis rekap kehadiran semester (deduped per pertemuan unik: 1 siswa x 1 pertemuan = maks 1 status)
  const autoAttendanceRecap = useMemo(() => {
    if (!student) return { Hadir: 0, Sakit: 0, Izin: 0, Alpha: 0 };
    const statusBySession = {};
    for (const r of semesterAttendanceRecords) {
      const d = String(r.attendance_date || '').slice(0, 10);
      if (d && r.status) {
        const normalized = normalizeAttendanceStatus(r.status, '');
        if (normalized) statusBySession[`date:${d}`] = normalized;
      }
    }
    const sortedObs = [...studentObservations].sort(
      (a, b) =>
        new Date(a.updated_at || a.observation_date || 0).getTime() -
        new Date(b.updated_at || b.observation_date || 0).getTime()
    );
    for (const o of sortedObs) {
      const d = getObservationDateString(o);
      const sessionKey = o?.session_number
        ? `session:${o.session_number}`
        : d
          ? `date:${d}`
          : '';
      if (sessionKey && o.attendance_status) {
        const normalized = normalizeAttendanceStatus(o.attendance_status, '');
        if (normalized) statusBySession[sessionKey] = normalized;
      }
    }
    const totals = { Hadir: 0, Sakit: 0, Izin: 0, Alpha: 0 };
    Object.values(statusBySession).forEach((st) => {
      if (totals[st] !== undefined) totals[st] += 1;
    });
    return totals;
  }, [student, studentObservations, semesterAttendanceRecords]);

  // Override manual opsional (tersimpan per siswa di localStorage)
  const overrideStorageKey =
    student && projectId ? `journal_att_${projectId}_${student.id}` : '';
  const [attOverrideVersion, setAttOverrideVersion] = useState(0);

  const manualAttendanceOverride = useMemo(() => {
    if (!overrideStorageKey) return null;
    try {
      const raw = localStorage.getItem(overrideStorageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overrideStorageKey, attOverrideVersion]);

  const displayAttendance = manualAttendanceOverride || autoAttendanceRecap;

  // Gabungkan ringkasan observasi menjadi narasi rapi (deduped per pertemuan & tanpa template absensi harian)
  const buildObservationSummaryText = () => {
    const bySession = new Map();
    const sorted = [...studentObservations].sort(
      (a, b) =>
        new Date(a?.updated_at || a?.observation_date || 0).getTime() -
        new Date(b?.updated_at || b?.observation_date || 0).getTime()
    );
    for (const o of sorted) {
      const note = String(o?.observation_notes || '').trim();
      if (!note || isDefaultAttendanceNote(note)) continue;
      const d = getObservationDateString(o);
      const key = o?.session_number
        ? `session:${o.session_number}`
        : d
          ? `date:${d}`
          : String(o?.id || Math.random());
      bySession.set(key, o);
    }
    const withNotes = Array.from(bySession.values()).reverse();
    if (withNotes.length === 0) return '';
    return withNotes
      .slice(0, 6)
      .map(
        (o) =>
          `• [${getObservationDateString(o)}] ${o.mission_name || 'Sesi'}: ${o.observation_notes.trim()}`
      )
      .join('\n');
  };

  const savedJournal = useMemo(() => {
    if (!student) return null;
    return journals.find((j) => j.student_id === student.id) || null;
  }, [journals, student]);

  // Display values (mengikuti semester aktif & bahasa aktif)
  const displayFacilitator =
    savedJournal?.facilitator_name ||
    (isEn ? `${schoolName} Tutor Team` : `Tim Tutor ${schoolName}`);
  const defaultSemText =
    activeSemester === 1
      ? `${t('semester1')} (${isEn ? 'Odd' : 'Ganjil'})`
      : `${t('semester2')} (${isEn ? 'Even' : 'Genap'})`;
  const displaySemester = defaultSemText;
  const hasSemesterRecords =
    studentObservations.length > 0 || semesterAttendanceRecords.length > 0;
  const displayObjectives =
    Array.isArray(latestObservation?.learning_objectives) &&
    latestObservation.learning_objectives.length > 0
      ? latestObservation.learning_objectives
      : hasSemesterRecords &&
          Array.isArray(savedJournal?.learning_objectives) &&
          savedJournal.learning_objectives.length > 0
        ? savedJournal.learning_objectives
        : hasSemesterRecords
          ? DEFAULT_OBJECTIVES
          : [];
  const displaySkills =
    Array.isArray(savedJournal?.skills_data) &&
    savedJournal.skills_data.length > 0
      ? savedJournal.skills_data
      : DEFAULT_SKILLS_RUBRIC;
  const semesterSummaryNotes = buildObservationSummaryText();
  const rawSavedJournalNotes = String(savedJournal?.additional_notes || '').trim();
  const displayNotes = semesterSummaryNotes
    ? semesterSummaryNotes
    : studentObservations.length > 0 &&
        rawSavedJournalNotes &&
        !isDefaultAttendanceNote(rawSavedJournalNotes)
      ? rawSavedJournalNotes
      : '';

  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editFacilitator, setEditFacilitator] = useState('');
  const [editSemester, setEditSemester] = useState('');
  const [editObjectives, setEditObjectives] = useState([]);
  const [editSkills, setEditSkills] = useState([]);
  const [editNotes, setEditNotes] = useState('');
  const [editAtt, setEditAtt] = useState({
    Hadir: 0,
    Sakit: 0,
    Izin: 0,
    Alpha: 0,
  });
  const [useManualAtt, setUseManualAtt] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');

  const startEditing = () => {
    setSaveSuccess('');
    setEditFacilitator(displayFacilitator);
    setEditSemester(displaySemester);
    setEditObjectives([...displayObjectives]);
    setEditSkills(displaySkills.map((s) => ({ ...s })));
    setEditNotes(displayNotes);
    setEditAtt({ ...displayAttendance });
    setUseManualAtt(Boolean(manualAttendanceOverride));
    setIsEditing(true);
  };

  const handleSaveJournal = async (e) => {
    e.preventDefault();
    if (!student) return;
    setSaving(true);

    const cleanedObjectives = editObjectives
      .map((o) => o.trim())
      .filter(Boolean);

    const payload = {
      project_id: projectId,
      student_id: student.id,
      facilitator_name: editFacilitator.trim() || `Tim Tutor ${schoolName}`,
      semester: editSemester.trim() || 'Semester Ganjil 2026/2027',
      learning_objectives:
        cleanedObjectives.length > 0 ? cleanedObjectives : DEFAULT_OBJECTIVES,
      skills_data: editSkills,
      additional_notes: editNotes.trim(),
    };

    let savedRecord = null;
    if (isPreview) {
      savedRecord = {
        ...payload,
        id: savedJournal?.id || `local-journal-${student.id}`,
        updated_at: new Date().toISOString(),
      };
      setSaving(false);
    } else {
      const { data, error } = await supabase
        .from('learning_journals')
        .upsert(payload, { onConflict: 'project_id,student_id' })
        .select()
        .single();

      setSaving(false);

      savedRecord =
        !error && data
          ? data
          : {
              ...payload,
              id: savedJournal?.id || `local-journal-${student.id}`,
              updated_at: new Date().toISOString(),
            };
    }

    if (overrideStorageKey) {
      if (useManualAtt) {
        localStorage.setItem(overrideStorageKey, JSON.stringify(editAtt));
      } else {
        localStorage.removeItem(overrideStorageKey);
      }
      setAttOverrideVersion((v) => v + 1);
    }

    onJournalSaved?.(savedRecord);
    setIsEditing(false);
    setSaveSuccess('Perubahan Learning Journal berhasil disimpan!');
    setTimeout(() => setSaveSuccess(''), 3000);
  };

  return (
    <div className="space-y-6">
      {!hideHeaderActions && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 print:hidden">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {t('journalTitle')}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">{t('journalSubtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!(externalSemester === 1 || externalSemester === 2) && (
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5">
              {[1, 2].map((sem) => {
                const activeSem = activeSemester === sem;
                return (
                  <button
                    key={sem}
                    type="button"
                    disabled={isEditing}
                    onClick={() => handleSemesterSelect(sem)}
                    className={`btn-tactile rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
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

          {!hideStudentSelector && filteredStudents.length > 0 && (
            <select
              disabled={isEditing}
              value={student?.id || ''}
              onChange={(e) => setInternalStudentId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-60"
            >
              {filteredStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.student_name} — {s.class_name}
                </option>
              ))}
            </select>
          )}

          {!hideStudentSelector && student && !isEditing && (
            <button
              type="button"
              onClick={startEditing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Pencil className="w-3.5 h-3.5 text-indigo-600" />
              {t('editJournalBtn')}
            </button>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95"
            style={{ backgroundColor: themeColor }}
          >
            <Printer className="w-3.5 h-3.5" />
            {t('printDownloadPdf')}
          </button>
        </div>
      </div>
      )}

      {saveSuccess && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {!student ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          {selectedClass && selectedClass !== 'ALL'
            ? isEn
              ? `No students registered in ${selectedClass} for Semester ${activeSemester} yet.`
              : `Belum ada siswa di kelas ${selectedClass} pada Semester ${activeSemester}.`
            : isEn
              ? 'No students registered to display in Learning Journal yet.'
              : 'Belum ada siswa terdaftar untuk ditampilkan di Learning Journal.'}
        </div>
      ) : isEditing ? (
        /* ============================================================
           MODE EDIT LEARNING JOURNAL (ADMIN & GURU)
           ============================================================ */
        <form
          onSubmit={handleSaveJournal}
          className="rounded-2xl border border-indigo-200 bg-white p-6 sm:p-8 shadow-xs space-y-6"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Edit Learning Journal — {student.student_name}
              </h3>
              <p className="text-xs text-slate-500">
                Perubahan yang disimpan akan langsung tampil di Portal Orang Tua.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <X className="w-3.5 h-3.5" />
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-xs"
                style={{ backgroundColor: themeColor }}
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                {t('saveChanges')}
              </button>
            </div>
          </div>

          {/* Info Fasilitator & Semester */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Fasilitator
              </label>
              <input
                type="text"
                value={editFacilitator}
                onChange={(e) => setEditFacilitator(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Semester / Periode
              </label>
              <input
                type="text"
                value={editSemester}
                onChange={(e) => setEditSemester(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          {/* Rekap Kehadiran (Otomatis dari Absensi & Observasi, bisa disesuaikan manual) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                {t('attendanceRecapTitle')}
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useManualAtt}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setUseManualAtt(checked);
                    if (!checked) setEditAtt({ ...autoAttendanceRecap });
                  }}
                  className="rounded border-slate-300 text-indigo-600"
                />
                {t('manualOverrideLabel')}
              </label>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { key: 'Hadir', label: t('statusHadir') },
                { key: 'Sakit', label: t('statusSakit') },
                { key: 'Izin', label: t('statusIzin') },
                { key: 'Alpha', label: t('statusAlpha') },
              ].map((item) => (
                <div key={item.key}>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    {item.label}
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={!useManualAtt}
                    value={
                      useManualAtt
                        ? editAtt[item.key]
                        : autoAttendanceRecap[item.key]
                    }
                    onChange={(e) =>
                      setEditAtt((prev) => ({
                        ...prev,
                        [item.key]: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-bold text-slate-900 disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Editable Learning Objectives */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Learning Objectives
              </label>
              <button
                type="button"
                onClick={() => setEditObjectives((prev) => [...prev, ''])}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Poin
              </button>
            </div>
            <div className="space-y-2">
              {editObjectives.map((obj, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <input
                    type="text"
                    value={obj}
                    onChange={(e) =>
                      setEditObjectives((prev) =>
                        prev.map((item, i) => (i === idx ? e.target.value : item))
                      )
                    }
                    placeholder="Tulis poin learning objective..."
                    className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setEditObjectives((prev) =>
                        prev.filter((_, i) => i !== idx)
                      )
                    }
                    className="p-2 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Editable Skills, Abilities & Descriptions */}
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Skills, Abilities &amp; Descriptions
            </label>
            <div className="space-y-3">
              {editSkills.map((row, idx) => (
                <div
                  key={row.skill}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5"
                >
                  <p className="text-xs font-bold text-slate-900">{row.skill}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Ability / Nilai
                      </label>
                      <input
                        type="text"
                        value={row.ability}
                        onChange={(e) =>
                          setEditSkills((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, ability: e.target.value }
                                : item
                            )
                          )
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Description
                      </label>
                      <textarea
                        rows={2}
                        value={row.description}
                        onChange={(e) =>
                          setEditSkills((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, description: e.target.value }
                                : item
                            )
                          )
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Catatan Tambahan + Tarik Ringkasan dari Observasi */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-slate-700">
                {t('facilitatorNote')} / Ringkasan Evaluasi Observasi
              </label>
              <button
                type="button"
                onClick={() => {
                  const summary = buildObservationSummaryText();
                  if (summary) {
                    setEditNotes(summary);
                  }
                }}
                disabled={studentObservations.length === 0}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {t('pullObsSummaryBtn')}
              </button>
            </div>
            <textarea
              rows={4}
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              placeholder="Catatan khusus perkembangan siswa atau klik tombol Tarik Ringkasan dari Observasi..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
        </form>
      ) : (
        /* ============================================================
           MODE TAMPILAN DOKUMEN RESMI
           ============================================================ */
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-slate-100 pb-6">
            <div className="flex items-center gap-4">
              <SchoolLogo
                logoUrl={logoUrl}
                schoolName={schoolName}
                themeColor={themeColor}
                size="lg"
              />
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                  {t('officialJournal')}
                </p>
                <h3 className="text-xl font-bold text-slate-900">
                  {schoolName}
                </h3>
                <p className="text-xs text-slate-500">{displaySemester}</p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs space-y-1">
              <p>
                <span className="text-slate-500">{t('studentNameLabel')}:</span>{' '}
                <span className="font-bold text-slate-900">
                  {student.student_name}
                </span>
              </p>
              <p>
                <span className="text-slate-500">{t('classLevelLabel')}:</span>{' '}
                <span className="font-semibold text-slate-800">
                  {student.class_name}
                </span>
              </p>
              <p>
                <span className="text-slate-500">{t('facilitatorLabel')}:</span>{' '}
                <span className="font-semibold text-slate-800">
                  {displayFacilitator}
                </span>
              </p>
            </div>
          </div>

          {/* Empty state jika semester aktif belum memiliki data */}
          {studentObservations.length === 0 &&
            semesterAttendanceRecords.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3 text-xs text-slate-500 text-center">
                {t('noSemesterDataBanner')}
              </div>
            )}

          {/* Rekap Kehadiran Siswa (Otomatis dari Absensi & Observasi) */}
          {!hideAttendanceSection && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-emerald-600" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  {t('attendanceRecapTitle')}
                </h4>
              </div>
              <span className="text-[11px] text-slate-400">
                {manualAttendanceOverride
                  ? t('manualOverrideHint')
                  : t('autoFromObs')}
              </span>
            </div>
            <div className="stagger-children grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                {
                  label: t('statusHadir'),
                  value: displayAttendance.Hadir,
                  cls: 'bg-emerald-50 border-emerald-200 text-emerald-800',
                  num: 'text-emerald-700',
                },
                {
                  label: t('statusSakit'),
                  value: displayAttendance.Sakit,
                  cls: 'bg-sky-50 border-sky-200 text-sky-800',
                  num: 'text-sky-700',
                },
                {
                  label: t('statusIzin'),
                  value: displayAttendance.Izin,
                  cls: 'bg-amber-50 border-amber-200 text-amber-800',
                  num: 'text-amber-700',
                },
                {
                  label: t('statusAlpha'),
                  value: displayAttendance.Alpha,
                  cls: 'bg-rose-50 border-rose-200 text-rose-800',
                  num: 'text-rose-700',
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className={`card-lift rounded-xl border px-4 py-3 text-center ${card.cls}`}
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                    {card.label}
                  </p>
                  <p className={`mt-1 text-xl font-extrabold ${card.num}`}>
                    {card.value}x
                  </p>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <SemesterAttendanceDonut
                observations={studentObservations}
                attendanceRecords={semesterAttendanceRecords}
                missions={missions}
                studentId={student.id}
                semester={activeSemester}
                showSwitcher={false}
                size={124}
              />
            </div>
          </div>
          )}

          <div
            className="rounded-xl p-4 border space-y-2"
            style={{
              borderColor: `${themeColor}33`,
              backgroundColor: `${themeColor}0d`,
            }}
          >
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4" style={{ color: themeColor }} />
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                {t('learningObjectives')}
                {latestObservation?.mission_name
                  ? ` (${latestObservation.mission_name})`
                  : ''}
              </h4>
            </div>
            {displayObjectives.length === 0 ? (
              <p className="text-sm text-slate-400 italic">
                {t('noSemesterObjectives')}
              </p>
            ) : (
              <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                {displayObjectives.map((obj, idx) => (
                  <li key={idx}>{obj}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse border border-slate-200 rounded-xl overflow-hidden">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700">
                  <th className="py-3 px-4 w-1/4">{t('skillsCol')}</th>
                  <th className="py-3 px-4 w-1/3">{t('abilitiesCol')}</th>
                  <th className="py-3 px-4">{t('descriptionsCol')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                {displaySkills.map((row) => (
                  <tr key={row.skill} className="hover:bg-slate-50/50">
                    <td className="py-3.5 px-4 font-semibold text-slate-900 align-top">
                      {row.skill}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 align-top">
                      {row.ability}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 leading-relaxed align-top">
                      {row.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              {t('facilitatorNote')}
            </p>
            {displayNotes ? (
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {displayNotes}
              </p>
            ) : (
              <p className="text-sm text-slate-400 italic">
                {t('facilitatorNoteEmpty')}
              </p>
            )}
          </div>

          {!displayNotes && studentObservations.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Ringkasan Hasil Observasi Terakhir
              </p>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {buildObservationSummaryText()}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
