import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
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
import {
  getCanvaEmbedUrl,
  getGoogleDriveVideoEmbedUrl,
} from '../../utils/embed';

export default function PortalCurriculumTab({
  projectId,
  themeColor,
  classes,
  missions = [],
  canEditMissions = true,
  onClassAdded,
  onClassDeleted,
  onMissionAdded,
  onMissionUpdated,
}) {
  const { t } = useLanguage();

  // Add Class form state
  const [className, setClassName] = useState('');
  const [classDesc, setClassDesc] = useState('');
  const [addingClass, setAddingClass] = useState(false);
  const [classError, setClassError] = useState('');

  // Curriculum Missions filter & add modal
  const [termFilter, setTermFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newMissionNum, setNewMissionNum] = useState('Misi 4');
  const [newSemester, setNewSemester] = useState('Ganjil');
  const [newSummary, setNewSummary] = useState('');
  const [newCanvaUrl, setNewCanvaUrl] = useState('');
  const [newDriveVideoUrl, setNewDriveVideoUrl] = useState('');
  const [addingMission, setAddingMission] = useState(false);

  // Mission Detail Pop-Up & Edit state
  const [selectedMission, setSelectedMission] = useState(null);
  const [isEditingMission, setIsEditingMission] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editSemester, setEditSemester] = useState('Ganjil');
  const [editDesc, setEditDesc] = useState('');
  const [editCanvaUrl, setEditCanvaUrl] = useState('');
  const [editDriveVideoUrl, setEditDriveVideoUrl] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  const filteredMissions = useMemo(() => {
    return missions.filter((m) => {
      const matchTerm = termFilter === 'ALL' || m.semester === termFilter;
      const matchSearch =
        (m.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.mission_number || '')
          .toLowerCase()
          .includes(searchQuery.toLowerCase());
      return matchTerm && matchSearch;
    });
  }, [missions, termFilter, searchQuery]);

  const handleAddClass = async (e) => {
    e.preventDefault();
    setClassError('');
    const formattedClassName = toTitleCase(className);
    if (!formattedClassName) {
      setClassError('Nama kelas wajib diisi.');
      return;
    }

    setAddingClass(true);
    const payload = {
      project_id: projectId,
      class_name: formattedClassName,
      description: classDesc.trim(),
    };

    const { data, error } = await supabase
      .from('classes')
      .insert(payload)
      .select()
      .single();

    setAddingClass(false);

    if (error) {
      if (error.code === '23505') {
        setClassError(`Kelas "${formattedClassName}" sudah ada.`);
        return;
      }
      onClassAdded({
        ...payload,
        id: `local-cls-${Date.now()}`,
        created_at: new Date().toISOString(),
      });
    } else if (data) {
      onClassAdded(data);
    }

    setClassName('');
    setClassDesc('');
  };

  const handleDeleteClass = async (clsId) => {
    if (!String(clsId).startsWith('local-')) {
      await supabase.from('classes').delete().eq('id', clsId);
    }
    onClassDeleted(clsId);
  };

  const handleAddMission = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setAddingMission(true);

    const payload = {
      project_id: projectId,
      mission_number: newMissionNum.trim() || `Misi ${missions.length + 1}`,
      semester: newSemester,
      title: newTitle.trim(),
      description:
        newSummary.trim() ||
        'Unit kurikulum STEM interaktif berbasis proyek dan eksplorasi.',
      canva_url: newCanvaUrl.trim(),
      drive_video_url: newDriveVideoUrl.trim(),
    };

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
            id: `local-mis-${Date.now()}`,
            created_at: new Date().toISOString(),
          }
    );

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
    setEditTitle(selectedMission.title || '');
    setEditSemester(selectedMission.semester || 'Ganjil');
    setEditDesc(selectedMission.description || '');
    setEditCanvaUrl(selectedMission.canva_url || '');
    setEditDriveVideoUrl(selectedMission.drive_video_url || '');
    setEditError('');
    setIsEditingMission(true);
  };

  const handleSaveMissionEdit = async (e) => {
    e.preventDefault();
    if (!selectedMission || !editTitle.trim()) {
      setEditError('Judul misi wajib diisi.');
      return;
    }
    setSavingEdit(true);
    setEditError('');

    const updatePayload = {
      title: editTitle.trim(),
      semester: editSemester,
      description: editDesc.trim(),
      canva_url: editCanvaUrl.trim(),
      drive_video_url: editDriveVideoUrl.trim(),
    };

    let updatedRecord = null;
    if (!String(selectedMission.id).startsWith('local-')) {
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
      updatedRecord = { ...selectedMission, ...updatePayload };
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
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:opacity-95 transition shrink-0"
            style={{ backgroundColor: themeColor }}
          >
            <Plus className="w-4 h-4" />
            {t('addUnitBtn')}
          </button>
        )}
      </div>

      {/* Seksi Input Kelas (Add Class) — Sinkron langsung ke Dropdown Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleAddClass}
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('classDescLabel')}
            </label>
            <input
              type="text"
              value={classDesc}
              onChange={(e) => setClassDesc(e.target.value)}
              placeholder={t('classDescPlaceholder')}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={addingClass}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:opacity-95 disabled:opacity-60 transition"
            style={{ backgroundColor: themeColor }}
          >
            {addingClass ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            {t('addClassBtn')}
          </button>
        </form>

        {/* Daftar Kelas Aktif */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">
              {t('activeClasses')} ({classes.length})
            </h3>
          </div>

          {classes.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              {t('noClasses')}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-60 overflow-y-auto">
              {classes.map((cls) => (
                <div
                  key={cls.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {cls.class_name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                      {cls.description || 'Kelas aktif'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteClass(cls.id)}
                    title="Hapus Kelas"
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Search & Filter Semester (Semua / Ganjil / Genap) */}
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

        <div className="inline-flex rounded-xl bg-slate-100 p-1 shrink-0">
          {[
            { key: 'ALL', label: t('allTerms') },
            { key: 'Ganjil', label: t('oddTerm') },
            { key: 'Genap', label: t('evenTerm') },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTermFilter(item.key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                termFilter === item.key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Kartu Misi (Klik untuk Buka Pop-Up Detail + Embed Canva & Drive) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredMissions.map((unit) => (
          <button
            key={unit.id}
            type="button"
            onClick={() => openMissionDetail(unit)}
            className="text-left rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:shadow-md hover:border-indigo-300 transition flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                  style={{ backgroundColor: themeColor }}
                >
                  {unit.mission_number}
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  {unit.semester}
                </span>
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
        ))}
      </div>

      {/* POP-UP MODAL DETAIL MISI (+ EMBED PPT CANVA & VIDEO DRIVE + EDIT MISI) */}
      {selectedMission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-4xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-6 flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 shrink-0 bg-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="rounded-full px-3 py-1 text-xs font-bold text-white shrink-0"
                  style={{ backgroundColor: themeColor }}
                >
                  {selectedMission.mission_number}
                </span>
                <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 shrink-0">
                  Semester {selectedMission.semester}
                </span>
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

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {isEditingMission ? (
                <form onSubmit={handleSaveMissionEdit} className="space-y-4">
                  {editError && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{editError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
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
                        Semester
                      </label>
                      <select
                        value={editSemester}
                        onChange={(e) => setEditSemester(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      >
                        <option value="Ganjil">Ganjil</option>
                        <option value="Genap">Genap</option>
                      </select>
                    </div>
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
                      disabled={savingEdit}
                      className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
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
                  {/* 1. Penjelasan Lengkap Materi/Misi */}
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      Penjelasan Materi &amp; Tujuan Misi
                    </p>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {selectedMission.description ||
                        'Belum ada penjelasan materi.'}
                    </p>
                  </div>

                  {/* 2. Materi PPT Canva (Embed Iframe + Buka di Canva) */}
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
                        Link PPT Canva belum ditambahkan.{' '}
                        {canEditMissions &&
                          'Klik "Edit Misi" di kanan atas untuk menambahkan link Canva.'}
                      </div>
                    )}
                  </div>

                  {/* 3. Video Pembelajaran Google Drive (Embed Iframe /preview + Buka Video di Drive) */}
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
                        Link Video Google Drive belum ditambahkan.{' '}
                        {canEditMissions &&
                          'Klik "Edit Misi" di kanan atas untuk menambahkan link Video Drive.'}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Add Curriculum Mission */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <form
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

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor Misi
                </label>
                <input
                  type="text"
                  value={newMissionNum}
                  onChange={(e) => setNewMissionNum(e.target.value)}
                  placeholder="Misi 4"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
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
                  <option value="Ganjil">{t('oddTerm')}</option>
                  <option value="Genap">{t('evenTerm')}</option>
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
                disabled={addingMission}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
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
