import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronDown,
  ExternalLink,
  Film,
  GraduationCap,
  Loader2,
  Pencil,
  Plus,
  Presentation,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useLanguage } from '../../context/LanguageContext';
import { formatTitleCaseInput, toTitleCase } from '../../utils/text';
import { getClassAccent, getSemesterStyle } from '../../utils/classColor';
import {
  getCanvaEmbedUrl,
  getGoogleDriveVideoEmbedUrl,
} from '../../utils/embed';

/**
 * Mengonversi nilai semester lama ("Ganjil"/"Genap"/"1"/"2"/"Odd"/"Even")
 * menjadi label UI seragam "Semester 1" / "Semester 2".
 */
function normalizeSemesterLabel(value = '') {
  const v = String(value).trim().toLowerCase();
  if (v === 'genap' || v === '2' || v === 'semester 2' || v === 'even') {
    return 'Semester 2';
  }
  return 'Semester 1';
}

/**
 * Mengonversi pilihan UI ("Semester 1" / "Semester 2") ke nilai kolom DB
 * agar tetap kompatibel dengan CHECK constraint ('Ganjil', 'Genap').
 */
function semesterToDbValue(label = '') {
  return normalizeSemesterLabel(label) === 'Semester 2' ? 'Genap' : 'Ganjil';
}

/**
 * Custom Combobox Input + Dropdown riwayat misi yang sudah pernah diinput
 * khusus untuk kelas yang sedang dipilih.
 */
function MissionNameCombobox({
  value,
  onChange,
  existingMissions = [],
  isDuplicate = false,
  placeholder = 'Contoh: Misi 4 atau Pengenalan Robotika',
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <input
          type="text"
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          className={`w-full rounded-xl border bg-white pl-3.5 pr-9 py-2 text-sm focus:outline-none focus:ring-2 ${
            isDuplicate
              ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
              : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
          }`}
        />
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Lihat riwayat nama misi kelas"
          className="absolute right-2 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-xl border border-slate-200 bg-white shadow-lg max-h-52 overflow-y-auto py-1">
          <div className="px-3 py-1.5 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Misi yang sudah diinput di kelas ini ({existingMissions.length})
          </div>
          {existingMissions.length === 0 ? (
            <div className="px-3 py-3 text-xs text-slate-400 italic">
              Belum ada misi di kelas ini. Silakan ketik nama misi baru.
            </div>
          ) : (
            existingMissions.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onChange(m.mission_number);
                  setOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 flex items-center justify-between gap-2 transition"
              >
                <span className="font-medium text-slate-800 truncate">
                  {m.mission_number}
                  {m.title ? `: ${m.title}` : ''}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 shrink-0">
                  <Check className="w-2.5 h-2.5" />
                  Sudah diinput
                </span>
              </button>
            ))
          )}
        </div>
      )}

      {isDuplicate && (
        <p className="mt-1.5 text-xs font-medium text-rose-600 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          Nama misi ini sudah terdaftar di kelas tersebut, silakan gunakan nama misi lain.
        </p>
      )}
    </div>
  );
}

function normalizeClassName(str = '') {
  return String(str || '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s*-\s*/g, ' - ')
    .toLowerCase();
}

export default function PortalCurriculumTab({
  projectId,
  themeColor,
  classes,
  accounts = [],
  missions = [],
  selectedClass = 'ALL',
  onSelectClass,
  canEditMissions = true,
  isAdmin = true,
  currentAccount = null,
  onOpenAccountsTab,
  onClassAdded,
  onClassUpdated,
  onClassDeleted,
  onMissionAdded,
  onMissionUpdated,
  isPreview = false,
}) {
  const { t } = useLanguage();

  // Deduplikasi daftar kelas di UI berdasarkan id & normalized_name
  const uniqueClasses = useMemo(() => {
    const seenIds = new Set();
    const seenNames = new Set();
    const result = [];
    for (const cls of classes || []) {
      if (!cls) continue;
      const norm = normalizeClassName(cls.class_name);
      if (seenIds.has(cls.id) || (norm && seenNames.has(norm))) continue;
      seenIds.add(cls.id);
      if (norm) seenNames.add(norm);
      result.push(cls);
    }
    return result;
  }, [classes]);

  // Daftar akun guru / tutor / astor dari school_accounts
  const tutorAccounts = useMemo(() => {
    return (accounts || []).filter((acc) => {
      const r = String(acc?.role || '').trim().toUpperCase();
      return (
        r === 'TUTOR' ||
        r === 'GURU' ||
        r === 'TEACHER' ||
        r === 'ASTOR' ||
        r === 'ASISTEN_TUTOR' ||
        r === 'ASSISTANT_TUTOR' ||
        r === 'FACILITATOR'
      );
    });
  }, [accounts]);

  // Prioritaskan role TUTOR di dropdown Tutor & role ASTOR di dropdown Asisten Tutor
  const tutorOptions = useMemo(() => {
    return [...tutorAccounts].sort((a, b) => {
      const aIsAstor = ['ASTOR', 'ASISTEN_TUTOR', 'ASSISTANT_TUTOR'].includes(
        String(a?.role || '').trim().toUpperCase()
      );
      const bIsAstor = ['ASTOR', 'ASISTEN_TUTOR', 'ASSISTANT_TUTOR'].includes(
        String(b?.role || '').trim().toUpperCase()
      );
      if (aIsAstor === bIsAstor) return 0;
      return aIsAstor ? 1 : -1;
    });
  }, [tutorAccounts]);

  const astorOptions = useMemo(() => {
    return [...tutorAccounts].sort((a, b) => {
      const aIsAstor = ['ASTOR', 'ASISTEN_TUTOR', 'ASSISTANT_TUTOR'].includes(
        String(a?.role || '').trim().toUpperCase()
      );
      const bIsAstor = ['ASTOR', 'ASISTEN_TUTOR', 'ASSISTANT_TUTOR'].includes(
        String(b?.role || '').trim().toUpperCase()
      );
      if (aIsAstor === bIsAstor) return 0;
      return aIsAstor ? -1 : 1;
    });
  }, [tutorAccounts]);

  // Form Tambah Kelas Baru (Nama Kelas + Tutor & Asisten Tutor)
  const [className, setClassName] = useState('');
  const [selectedTutorId, setSelectedTutorId] = useState('');
  const [selectedAstorId, setSelectedAstorId] = useState('');
  const [savingClass, setSavingClass] = useState(false);
  const [classError, setClassError] = useState('');
  const [classSuccess, setClassSuccess] = useState('');

  const prefillClassForm = (cls) => {
    setClassError('');
    setClassSuccess('');
    if (!cls) return;
    setClassName(cls.class_name || '');
    const matchedTutor =
      cls.tutor_account_id ||
      tutorAccounts.find((a) => a.full_name === cls.tutor_name)?.id ||
      '';
    const matchedAstor =
      cls.assistant_tutor_account_id ||
      tutorAccounts.find((a) => a.full_name === cls.assistant_tutor_name)?.id ||
      '';
    setSelectedTutorId(matchedTutor);
    setSelectedAstorId(matchedAstor);
  };

  // Curriculum Missions filter & add modal
  const [termFilter, setTermFilter] = useState('ALL'); // 'ALL' | 'Semester 1' | 'Semester 2'
  const [searchQuery, setSearchQuery] = useState('');

  const [showAddModal, setShowAddModal] = useState(false);
  const [newClassId, setNewClassId] = useState('');
  const [newMissionName, setNewMissionName] = useState('');
  const [newSemester, setNewSemester] = useState('Semester 1');
  const [newTitle, setNewTitle] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newCanvaUrl, setNewCanvaUrl] = useState('');
  const [newDriveVideoUrl, setNewDriveVideoUrl] = useState('');
  const [addingMission, setAddingMission] = useState(false);
  const [addMissionError, setAddMissionError] = useState('');

  // Mission Detail Pop-Up & Edit state
  const [selectedMission, setSelectedMission] = useState(null);
  const [isEditingMission, setIsEditingMission] = useState(false);
  const [editClassId, setEditClassId] = useState('');
  const [editMissionName, setEditMissionName] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editSemester, setEditSemester] = useState('Semester 1');
  const [editDesc, setEditDesc] = useState('');
  const [editCanvaUrl, setEditCanvaUrl] = useState('');
  const [editDriveVideoUrl, setEditDriveVideoUrl] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  const classById = useMemo(() => {
    const map = {};
    for (const c of classes) {
      map[c.id] = c;
    }
    return map;
  }, [classes]);

  const activeClassObj = useMemo(
    () =>
      selectedClass === 'ALL'
        ? null
        : classes.find((c) => c.class_name === selectedClass) || null,
    [classes, selectedClass]
  );

  // Riwayat misi pada kelas yang dipilih di modal Tambah
  const existingMissionsInNewClass = useMemo(() => {
    return missions.filter((m) => (m.class_id || '') === (newClassId || ''));
  }, [missions, newClassId]);

  const isNewMissionDuplicate = useMemo(() => {
    const normalized = newMissionName.trim().toLowerCase();
    if (!normalized) return false;
    return existingMissionsInNewClass.some(
      (m) => (m.mission_number || '').trim().toLowerCase() === normalized
    );
  }, [existingMissionsInNewClass, newMissionName]);

  // Riwayat misi pada kelas yang dipilih di modal Edit (mengecualikan misi yang sedang diedit)
  const existingMissionsInEditClass = useMemo(() => {
    return missions.filter(
      (m) =>
        (m.class_id || '') === (editClassId || '') &&
        m.id !== selectedMission?.id
    );
  }, [missions, editClassId, selectedMission]);

  const isEditMissionDuplicate = useMemo(() => {
    const normalized = editMissionName.trim().toLowerCase();
    if (!normalized) return false;
    return existingMissionsInEditClass.some(
      (m) => (m.mission_number || '').trim().toLowerCase() === normalized
    );
  }, [existingMissionsInEditClass, editMissionName]);

  const filteredMissions = useMemo(() => {
    return missions.filter((m) => {
      const matchClass =
        selectedClass === 'ALL' ||
        (activeClassObj && m.class_id === activeClassObj.id);
      const matchTerm =
        termFilter === 'ALL' ||
        normalizeSemesterLabel(m.semester) === termFilter;
      const matchSearch =
        (m.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.mission_number || '')
          .toLowerCase()
          .includes(searchQuery.toLowerCase());
      return matchClass && matchTerm && matchSearch;
    });
  }, [missions, selectedClass, activeClassObj, termFilter, searchQuery]);

  const openAddMissionModal = () => {
    setAddMissionError('');
    setNewClassId(activeClassObj?.id || classes[0]?.id || '');
    setNewMissionName('');
    setNewSemester('Semester 1');
    setNewTitle('');
    setNewSummary('');
    setNewCanvaUrl('');
    setNewDriveVideoUrl('');
    setShowAddModal(true);
  };

  // Simpan kelas baru atau UPDATE kelas yang sudah ada di public.classes (anti-duplikat)
  const handleSaveClass = async (e) => {
    e.preventDefault();
    if (savingClass) return;
    setClassError('');
    setClassSuccess('');

    const formattedClassName = toTitleCase(className);
    if (!formattedClassName) {
      setClassError('Nama kelas wajib diisi.');
      return;
    }

    if (
      selectedTutorId &&
      selectedAstorId &&
      selectedTutorId === selectedAstorId
    ) {
      setClassError(
        'Akun yang sama tidak dapat dipilih sebagai Tutor dan Asisten Tutor sekaligus.'
      );
      return;
    }

    const normalized = normalizeClassName(formattedClassName);
    const existingMatch = uniqueClasses.find(
      (c) => normalizeClassName(c.class_name) === normalized
    );

    const tutorAcc =
      tutorAccounts.find((a) => a.id === selectedTutorId) || null;
    const astorAcc =
      tutorAccounts.find((a) => a.id === selectedAstorId) || null;

    const teacherParts = [];
    if (tutorAcc?.full_name) teacherParts.push(`Tutor: ${tutorAcc.full_name}`);
    if (astorAcc?.full_name) teacherParts.push(`Astor: ${astorAcc.full_name}`);

    const payload = {
      project_id: projectId,
      class_name: formattedClassName,
      normalized_name: normalized,
      tutor_account_id: tutorAcc?.id || null,
      assistant_tutor_account_id: astorAcc?.id || null,
      tutor_name: tutorAcc?.full_name || null,
      assistant_tutor_name: astorAcc?.full_name || null,
      description: teacherParts.join(' • '),
    };

    setSavingClass(true);
    try {
      if (isPreview) {
        if (existingMatch) {
          onClassUpdated?.({ ...existingMatch, ...payload });
          setClassSuccess(`Kelas "${formattedClassName}" berhasil diperbarui.`);
        } else {
          onClassAdded?.({
            ...payload,
            id: `local-cls-${Date.now()}`,
            created_at: new Date().toISOString(),
          });
          setClassSuccess(`Kelas "${formattedClassName}" berhasil ditambahkan.`);
        }
        setClassName('');
        setSelectedTutorId('');
        setSelectedAstorId('');
        return;
      }

      if (existingMatch && !String(existingMatch.id).startsWith('local-')) {
        const { data, error } = await supabase
          .from('classes')
          .update(payload)
          .eq('id', existingMatch.id)
          .select()
          .single();

        if (error) {
          setClassError(error.message || 'Gagal memperbarui kelas.');
          return;
        }
        onClassUpdated?.(data || { ...existingMatch, ...payload });
        setClassSuccess(`Kelas "${formattedClassName}" berhasil diperbarui.`);
      } else {
        const { data, error } = await supabase
          .from('classes')
          .insert(payload)
          .select()
          .single();

        if (error) {
          if (error.code === '23505') {
            const { data: existingDb } = await supabase
              .from('classes')
              .select('*')
              .eq('project_id', projectId)
              .eq('normalized_name', normalized)
              .limit(1);
            const targetRow = existingDb?.[0];
            if (targetRow?.id) {
              const { data: updatedRow, error: updErr } = await supabase
                .from('classes')
                .update(payload)
                .eq('id', targetRow.id)
                .select()
                .single();
              if (!updErr && updatedRow) {
                onClassUpdated?.(updatedRow);
                setClassSuccess(
                  `Kelas "${formattedClassName}" berhasil diperbarui.`
                );
                setClassName('');
                setSelectedTutorId('');
                setSelectedAstorId('');
                return;
              }
            }
            setClassError(`Kelas "${formattedClassName}" sudah ada.`);
            return;
          }
          setClassError(error.message || 'Gagal menyimpan kelas.');
          return;
        }
        if (data) {
          onClassAdded?.(data);
        }
        setClassSuccess(`Kelas "${formattedClassName}" berhasil ditambahkan.`);
      }

      setClassName('');
      setSelectedTutorId('');
      setSelectedAstorId('');
    } catch (err) {
      setClassError(err?.message || 'Terjadi kesalahan saat menyimpan kelas.');
    } finally {
      setSavingClass(false);
    }
  };

  const handleDeleteClass = async (e, cls) => {
    e.stopPropagation();
    if (!isPreview && !String(cls.id).startsWith('local-')) {
      await supabase.from('classes').delete().eq('id', cls.id);
    }
    if (selectedClass === cls.class_name) {
      onSelectClass?.('ALL');
    }
    onClassDeleted(cls.id);
  };

  const handleAddMission = async (e) => {
    e.preventDefault();
    setAddMissionError('');
    if (isNewMissionDuplicate) {
      setAddMissionError(
        'Nama misi ini sudah terdaftar di kelas tersebut, silakan gunakan nama misi lain.'
      );
      return;
    }
    if (!newMissionName.trim() || !newTitle.trim()) {
      setAddMissionError('Nama misi dan judul unit kurikulum wajib diisi.');
      return;
    }
    if (classes.length > 0 && !newClassId) {
      setAddMissionError('Pilih Kelas / Program terlebih dahulu.');
      return;
    }

    setAddingMission(true);

    const payload = {
      project_id: projectId,
      class_id:
        newClassId && !String(newClassId).startsWith('local-')
          ? newClassId
          : null,
      mission_number: newMissionName.trim(),
      semester: semesterToDbValue(newSemester),
      title: newTitle.trim(),
      description:
        newSummary.trim() ||
        'Unit kurikulum STEM interaktif berbasis proyek dan eksplorasi.',
      canva_url: newCanvaUrl.trim(),
      drive_video_url: newDriveVideoUrl.trim(),
    };

    if (isPreview) {
      setAddingMission(false);
      onMissionAdded?.({
        ...payload,
        class_id: newClassId || null,
        id: `local-mis-${Date.now()}`,
        created_at: new Date().toISOString(),
      });
      setNewMissionName('');
      setNewTitle('');
      setNewSummary('');
      setNewCanvaUrl('');
      setNewDriveVideoUrl('');
      setShowAddModal(false);
      return;
    }

    const { data, error } = await supabase
      .from('curriculum_missions')
      .insert(payload)
      .select()
      .single();

    setAddingMission(false);

    onMissionAdded?.(
      !error && data
        ? data
        : {
            ...payload,
            class_id: newClassId || null,
            id: `local-mis-${Date.now()}`,
            created_at: new Date().toISOString(),
          }
    );

    setNewMissionName('');
    setNewTitle('');
    setNewSummary('');
    setNewCanvaUrl('');
    setNewDriveVideoUrl('');
    setShowAddModal(false);
  };

  const openMissionDetail = (mission) => {
    setSelectedMission(mission);
    setIsEditingMission(false);
    setEditError('');
  };

  const startEditMission = () => {
    if (!selectedMission) return;
    setEditClassId(selectedMission.class_id || '');
    setEditMissionName(selectedMission.mission_number || '');
    setEditTitle(selectedMission.title || '');
    setEditSemester(normalizeSemesterLabel(selectedMission.semester));
    setEditDesc(selectedMission.description || '');
    setEditCanvaUrl(selectedMission.canva_url || '');
    setEditDriveVideoUrl(selectedMission.drive_video_url || '');
    setEditError('');
    setIsEditingMission(true);
  };

  const handleSaveMissionEdit = async (e) => {
    e.preventDefault();
    if (!selectedMission || !editMissionName.trim() || !editTitle.trim()) {
      setEditError('Nama misi dan judul misi wajib diisi.');
      return;
    }
    if (isEditMissionDuplicate) {
      setEditError(
        'Nama misi ini sudah terdaftar di kelas tersebut, silakan gunakan nama misi lain.'
      );
      return;
    }
    setSavingEdit(true);
    setEditError('');

    const updatePayload = {
      class_id:
        editClassId && !String(editClassId).startsWith('local-')
          ? editClassId
          : null,
      mission_number: editMissionName.trim(),
      title: editTitle.trim(),
      semester: semesterToDbValue(editSemester),
      description: editDesc.trim(),
      canva_url: editCanvaUrl.trim(),
      drive_video_url: editDriveVideoUrl.trim(),
    };

    let updatedRecord = null;
    if (!isPreview && !String(selectedMission.id).startsWith('local-')) {
      const { data, error } = await supabase
        .from('curriculum_missions')
        .update(updatePayload)
        .eq('id', selectedMission.id)
        .select()
        .single();
      if (error) {
        setSavingEdit(false);
        setEditError(error.message);
        return;
      }
      updatedRecord = data;
    } else {
      updatedRecord = {
        ...selectedMission,
        ...updatePayload,
        class_id: editClassId || null,
      };
    }

    setSavingEdit(false);
    setSelectedMission(updatedRecord);
    setIsEditingMission(false);
    onMissionUpdated?.(updatedRecord);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t('currTitle')}</h2>
          <p className="text-sm text-slate-500 mt-0.5">{t('currSubtitle')}</p>
        </div>

        {canEditMissions && (
          <button
            type="button"
            onClick={openAddMissionModal}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:opacity-95 transition shrink-0"
            style={{ backgroundColor: themeColor }}
          >
            <Plus className="w-4 h-4" />
            {t('addUnitBtn')}
          </button>
        )}
      </div>

      {/* Seksi Tambah Kelas Baru (Khusus Admin) & Daftar Kelas Aktif Interaktif */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {isAdmin && (
          <form
            onSubmit={handleSaveClass}
            className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs"
          >
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <GraduationCap className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">
                {t('addClassTitle')}
              </h3>
            </div>

            {classError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{classError}</span>
              </div>
            )}

            {classSuccess && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                {classSuccess}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('classNameLabel')}
              </label>
              <input
                type="text"
                required
                value={className}
                onChange={(e) => setClassName(formatTitleCaseInput(e.target.value))}
                onBlur={() => setClassName((prev) => toTitleCase(prev))}
                placeholder={t('classNamePlaceholder')}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-xs font-semibold text-slate-700">
                {t('teachingTeachersLabel')}
              </p>

              {tutorAccounts.length === 0 ? (
                <div className="space-y-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2">
                  <p>{t('noTutorsHint')}</p>
                  {onOpenAccountsTab && (
                    <button
                      type="button"
                      onClick={onOpenAccountsTab}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700 transition"
                    >
                      {t('openManageAccountsBtn')}
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      {t('tutorLabel')}
                    </label>
                    <select
                      value={selectedTutorId}
                      onChange={(e) => setSelectedTutorId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="">{t('selectTutorPlaceholder')}</option>
                      {tutorOptions.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.full_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      {t('assistantTutorLabel')}
                    </label>
                    <select
                      value={selectedAstorId}
                      onChange={(e) => setSelectedAstorId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="">{t('noAssistantOption')}</option>
                      {astorOptions.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={savingClass}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:opacity-95 disabled:opacity-60 transition"
              style={{ backgroundColor: themeColor }}
            >
              {savingClass ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              {t('addClassBtn')}
            </button>
          </form>
        )}

        {/* Daftar Kelas Aktif (Klik Kartu untuk Filter Kurikulum & Sinkron ke Header) */}
        <div
          className={`${
            isAdmin ? 'lg:col-span-7' : 'lg:col-span-12'
          } rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {t('activeClasses')} ({uniqueClasses.length})
              </h3>
              <p className="text-[11px] text-slate-400">
                Klik kartu kelas untuk menyaring kurikulum khusus kelas tersebut
              </p>
            </div>

            <button
              type="button"
              onClick={() => onSelectClass?.('ALL')}
              className={`rounded-full px-3 py-1 text-xs font-semibold border transition ${
                selectedClass === 'ALL'
                  ? 'text-white border-transparent shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
              style={
                selectedClass === 'ALL'
                  ? { backgroundColor: themeColor }
                  : undefined
              }
            >
              Semua Kelas
            </button>
          </div>

          {uniqueClasses.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              {t('noClasses')}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-1">
              {uniqueClasses.map((cls) => {
                const isSelected = selectedClass === cls.class_name;
                const missionCount = missions.filter(
                  (m) => m.class_id === cls.id
                ).length;
                const classAccent = getClassAccent(cls.class_name);
                const isMyTutor =
                  !isAdmin &&
                  currentAccount &&
                  (cls.tutor_account_id === currentAccount.id ||
                    cls.tutor_name === currentAccount.full_name);
                const isMyAstor =
                  !isAdmin &&
                  currentAccount &&
                  (cls.assistant_tutor_account_id === currentAccount.id ||
                    cls.assistant_tutor_name === currentAccount.full_name);

                return (
                  <div
                    key={cls.id}
                    onClick={() => {
                      onSelectClass?.(cls.class_name);
                      if (isAdmin) {
                        prefillClassForm(cls);
                      }
                    }}
                    className={`card-lift rounded-xl border p-3.5 cursor-pointer flex items-start justify-between gap-2 ${
                      classAccent.borderLeftClass
                    } ${
                      isSelected
                        ? 'shadow-sm'
                        : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                    }`}
                    style={
                      isSelected
                        ? {
                            borderColor: themeColor,
                            backgroundColor: `${themeColor}0f`,
                          }
                        : undefined
                    }
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${classAccent.dotClass}`}
                        />
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {cls.class_name}
                        </p>
                        <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600 shrink-0">
                          {missionCount} misi
                        </span>
                        {(isMyTutor || isMyAstor) && (
                          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 shrink-0">
                            {t('yourClassBadge')} ({isMyTutor ? t('tutorLabel') : 'Astor'})
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-slate-500 space-y-0.5">
                        {cls.tutor_name || cls.assistant_tutor_name ? (
                          <>
                            <p className="truncate">
                              <span className="font-medium text-slate-600">
                                {t('tutorLabel')}:
                              </span>{' '}
                              {cls.tutor_name || t('notAssignedYet')}
                            </p>
                            {cls.assistant_tutor_name && (
                              <p className="truncate">
                                <span className="font-medium text-slate-600">
                                  {t('assistantTutorLabel')}:
                                </span>{' '}
                                {cls.assistant_tutor_name}
                              </p>
                            )}
                          </>
                        ) : (
                          <p className="line-clamp-2">
                            {cls.description || t('notAssignedYet')}
                          </p>
                        )}
                      </div>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={(e) => handleDeleteClass(e, cls)}
                        title="Hapus Kelas"
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Sub-Header Kurikulum Aktif */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2.5">
          <h3 className="text-base font-bold text-slate-900">
            {selectedClass === 'ALL'
              ? 'Semua Kurikulum Kelas'
              : `Kurikulum Khusus: ${selectedClass}`}
          </h3>
          <span
            className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
            style={{ backgroundColor: themeColor }}
          >
            {filteredMissions.length} unit
          </span>
        </div>

        {selectedClass !== 'ALL' && (
          <button
            type="button"
            onClick={() => onSelectClass?.('ALL')}
            className="text-xs font-semibold text-slate-500 hover:text-slate-900 underline self-start sm:self-auto"
          >
            Tampilkan Semua Kelas
          </button>
        )}
      </div>

      {/* Search & Filter Semester (Semua / Semester 1 / Semester 2) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('searchUnitPlaceholder')}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2 text-sm focus:bg-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-1 shrink-0 gap-1">
          {[
            { key: 'ALL', label: t('allTerms'), activeCls: 'bg-white text-slate-900 shadow-xs' },
            { key: 'Semester 1', label: 'Semester 1', activeCls: 'bg-sky-600 text-white shadow-xs' },
            { key: 'Semester 2', label: 'Semester 2', activeCls: 'bg-emerald-600 text-white shadow-xs' },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTermFilter(item.key)}
              className={`btn-tactile px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                termFilter === item.key
                  ? item.activeCls
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Kartu Misi */}
      {filteredMissions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
          <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">
            {selectedClass === 'ALL'
              ? 'Belum ada unit kurikulum yang tersedia.'
              : `Belum ada unit kurikulum khusus untuk kelas "${selectedClass}".`}
          </p>
          {canEditMissions && (
            <button
              type="button"
              onClick={openAddMissionModal}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: themeColor }}
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Unit untuk {selectedClass === 'ALL' ? 'Kelas' : selectedClass}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredMissions.map((unit) => {
            const ownerClass = unit.class_id ? classById[unit.class_id] : null;
            const classLabel = ownerClass ? ownerClass.class_name : 'Umum';
            const classAccent = getClassAccent(classLabel);
            const semStyle = getSemesterStyle(unit.semester);
            return (
              <button
                key={unit.id}
                type="button"
                onClick={() => openMissionDetail(unit)}
                className={`card-lift text-left rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-indigo-300 flex flex-col justify-between space-y-4 ${semStyle.borderTopClass}`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                      style={{ backgroundColor: themeColor }}
                    >
                      {unit.mission_number}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${classAccent.badgeClass}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${classAccent.dotClass}`}
                        />
                        {classLabel}
                      </span>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${semStyle.badgeClass}`}
                      >
                        {semStyle.label}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                    {t('learningPathway')}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-slate-900">
                    {unit.title}
                  </h3>
                  <p className="mt-2 text-xs text-slate-500 leading-relaxed line-clamp-3">
                    {unit.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 w-full">
                  <div className="flex items-center gap-2">
                    {unit.canva_url && (
                      <span className="inline-flex items-center gap-1 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">
                        <Presentation className="w-3 h-3" />
                        PPT
                      </span>
                    )}
                    {unit.drive_video_url && (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                        <Film className="w-3 h-3" />
                        Video
                      </span>
                    )}
                    {!unit.canva_url && !unit.drive_video_url && (
                      <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                        <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                        Detail Misi
                      </span>
                    )}
                  </div>
                  <span className="font-semibold" style={{ color: themeColor }}>
                    Buka Misi →
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* POP-UP MODAL DETAIL MISI (+ EMBED PPT CANVA & VIDEO DRIVE + EDIT MISI) */}
      {selectedMission && (
        <div
          onClick={() => setSelectedMission(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-6 flex flex-col max-h-[90vh]"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 shrink-0 bg-white">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span
                  className="rounded-full px-3 py-1 text-xs font-bold text-white shrink-0"
                  style={{ backgroundColor: themeColor }}
                >
                  {selectedMission.mission_number}
                </span>
                {(() => {
                  const detailClassLabel =
                    selectedMission.class_id && classById[selectedMission.class_id]
                      ? classById[selectedMission.class_id].class_name
                      : 'Umum';
                  const detailClassAccent = getClassAccent(detailClassLabel);
                  const detailSemStyle = getSemesterStyle(selectedMission.semester);
                  return (
                    <>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold shrink-0 ${detailClassAccent.badgeClass}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${detailClassAccent.dotClass}`}
                        />
                        {detailClassLabel}
                      </span>
                      <span
                        className={`rounded-md border px-2.5 py-1 text-xs font-semibold shrink-0 ${detailSemStyle.badgeClass}`}
                      >
                        {detailSemStyle.label}
                      </span>
                    </>
                  );
                })()}
                <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                  {selectedMission.title}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {canEditMissions && !isEditingMission && (
                  <button
                    type="button"
                    onClick={startEditMission}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="w-3.5 h-3.5 text-indigo-600" />
                    Edit Misi
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedMission(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {isEditingMission ? (
                <form onSubmit={handleSaveMissionEdit} className="space-y-4">
                  {editError && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{editError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Kelas / Program
                      </label>
                      <select
                        value={editClassId}
                        onChange={(e) => setEditClassId(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      >
                        <option value="">Umum / Semua Kelas</option>
                        {classes.map((cls) => (
                          <option key={cls.id} value={cls.id}>
                            {cls.class_name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Semester
                      </label>
                      <select
                        value={editSemester}
                        onChange={(e) => setEditSemester(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      >
                        <option value="Semester 1">Semester 1</option>
                        <option value="Semester 2">Semester 2</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama Misi
                    </label>
                    <MissionNameCombobox
                      value={editMissionName}
                      onChange={setEditMissionName}
                      existingMissions={existingMissionsInEditClass}
                      isDuplicate={isEditMissionDuplicate}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Judul Misi
                    </label>
                    <input
                      type="text"
                      required
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Penjelasan Materi / Misi
                    </label>
                    <textarea
                      rows={3}
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Link PPT Canva (View/Edit URL)
                      </label>
                      <input
                        type="url"
                        value={editCanvaUrl}
                        onChange={(e) => setEditCanvaUrl(e.target.value)}
                        placeholder="https://www.canva.com/design/.../view"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Link Video Pembelajaran (Google Drive)
                      </label>
                      <input
                        type="url"
                        value={editDriveVideoUrl}
                        onChange={(e) => setEditDriveVideoUrl(e.target.value)}
                        placeholder="https://drive.google.com/file/d/.../view"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingMission(false)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={savingEdit || isEditMissionDuplicate}
                      className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{ backgroundColor: themeColor }}
                    >
                      {savingEdit ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      Simpan Perubahan
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      Penjelasan Materi &amp; Tujuan Misi
                    </p>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {selectedMission.description ||
                        'Belum ada penjelasan materi.'}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <Presentation className="w-4 h-4 text-sky-600" />
                        Materi Presentasi (Canva PPT)
                      </h4>
                      {selectedMission.canva_url && (
                        <a
                          href={selectedMission.canva_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Buka di Canva
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    {selectedMission.canva_url ? (
                      <div className="aspect-video w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                        <iframe
                          src={getCanvaEmbedUrl(selectedMission.canva_url)}
                          title={`Canva PPT ${selectedMission.title}`}
                          className="w-full h-full border-0"
                          allowFullScreen
                        />
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                        Link PPT Canva belum ditambahkan.
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <Film className="w-4 h-4 text-emerald-600" />
                        Video Pembelajaran (Google Drive)
                      </h4>
                      {selectedMission.drive_video_url && (
                        <a
                          href={selectedMission.drive_video_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Buka Video di Drive
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    {selectedMission.drive_video_url ? (
                      <div className="aspect-video w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                        <iframe
                          src={getGoogleDriveVideoEmbedUrl(
                            selectedMission.drive_video_url
                          )}
                          title={`Video ${selectedMission.title}`}
                          className="w-full h-full border-0"
                          allow="autoplay; encrypted-media"
                          allowFullScreen
                        />
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                        Link Video Google Drive belum ditambahkan.
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Add Curriculum Unit (+ Combobox Nama Misi & Anti-Dobel per Kelas) */}
      {showAddModal && (
        <div
          onClick={() => setShowAddModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAddMission}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {t('addUnitBtn')}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {addMissionError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{addMissionError}</span>
              </div>
            )}

            {/* Dropdown Wajib Pilih Kelas / Program */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kelas / Program <span className="text-rose-500">*</span>
              </label>
              <select
                required={classes.length > 0}
                value={newClassId}
                onChange={(e) => setNewClassId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
              >
                {classes.length === 0 ? (
                  <option value="">Belum ada kelas aktif — buat kelas dulu</option>
                ) : (
                  <>
                    <option value="">— Pilih Kelas / Program —</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.class_name}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Misi <span className="text-rose-500">*</span>
                </label>
                <MissionNameCombobox
                  value={newMissionName}
                  onChange={setNewMissionName}
                  existingMissions={existingMissionsInNewClass}
                  isDuplicate={isNewMissionDuplicate}
                  placeholder="Contoh: Misi 4"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Semester
                </label>
                <select
                  value={newSemester}
                  onChange={(e) => setNewSemester(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="Semester 1">Semester 1</option>
                  <option value="Semester 2">Semester 2</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Judul Unit Kurikulum
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Contoh: Robotic Arm Mechanics"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Deskripsi / Tujuan Pembelajaran
              </label>
              <textarea
                rows={3}
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
                placeholder="Ringkasan aktivitas eksplorasi..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Link PPT Canva (Opsional)
                </label>
                <input
                  type="url"
                  value={newCanvaUrl}
                  onChange={(e) => setNewCanvaUrl(e.target.value)}
                  placeholder="https://www.canva.com/design/..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Link Video Drive (Opsional)
                </label>
                <input
                  type="url"
                  value={newDriveVideoUrl}
                  onChange={(e) => setNewDriveVideoUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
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
                disabled={addingMission || isNewMissionDuplicate}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: themeColor }}
              >
                {addingMission && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                Simpan Misi
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
