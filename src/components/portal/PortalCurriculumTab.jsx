import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  GraduationCap,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useLanguage } from '../../context/LanguageContext';

const INITIAL_UNITS = [
  {
    id: 'cu-1',
    mission: 'Misi 1',
    term: 'Odd',
    title: 'Exploring Shapes, Balance & Simple Towers',
    summary:
      'Siswa mengenal prinsip keseimbangan dan struktur dasar melalui eksperimen menara balok STEM.',
  },
  {
    id: 'cu-2',
    mission: 'Misi 2',
    term: 'Even',
    title: 'Push, Pull & Motion Ramp Discovery',
    summary:
      'Mengamati pengaruh kemiringan lintasan terhadap kecepatan gerak benda secara kolaboratif.',
  },
  {
    id: 'cu-3',
    mission: 'Misi 3',
    term: 'Odd',
    title: 'Simple Machines: Levers & Gear Ratios',
    summary:
      'Membangun mekanisme pengungkit dan roda gigi sederhana untuk menyelesaikan tantangan angkat beban.',
  },
  {
    id: 'cu-4',
    mission: 'Misi 4',
    term: 'Even',
    title: 'Energy Transfer & Wind-Powered Cart',
    summary:
      'Merancang kendaraan bertenaga angin dan mengukur jarak tempuh menggunakan lembar observasi.',
  },
  {
    id: 'cu-5',
    mission: 'Misi 5',
    term: 'Odd',
    title: 'Smart Sensor & Logic Sequencing',
    summary:
      'Pengenalan logika sebab-akibat berbasis sensor jarak dan pengondisian otomatis.',
  },
  {
    id: 'cu-6',
    mission: 'Misi 6',
    term: 'Even',
    title: 'Eco-City Prototype & Engineering Pitch',
    summary:
      'Proyek akhir merancang kota ramah lingkungan lengkap dengan presentasi solusi tim.',
  },
];

export default function PortalCurriculumTab({
  projectId,
  themeColor,
  classes,
  onClassAdded,
  onClassDeleted,
}) {
  const { t } = useLanguage();

  // Add Class form state
  const [className, setClassName] = useState('');
  const [classDesc, setClassDesc] = useState('');
  const [addingClass, setAddingClass] = useState(false);
  const [classError, setClassError] = useState('');

  // Curriculum Units state
  const [units, setUnits] = useState(INITIAL_UNITS);
  const [termFilter, setTermFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newMission, setNewMission] = useState('Misi 7');
  const [newTerm, setNewTerm] = useState('Odd');
  const [newSummary, setNewSummary] = useState('');

  const filteredUnits = useMemo(() => {
    return units.filter((u) => {
      const matchTerm = termFilter === 'ALL' || u.term === termFilter;
      const matchSearch =
        u.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.mission.toLowerCase().includes(searchQuery.toLowerCase());
      return matchTerm && matchSearch;
    });
  }, [units, termFilter, searchQuery]);

  const handleAddClass = async (e) => {
    e.preventDefault();
    setClassError('');
    if (!className.trim()) {
      setClassError('Nama kelas wajib diisi.');
      return;
    }

    setAddingClass(true);
    const payload = {
      project_id: projectId,
      class_name: className.trim(),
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
        setClassError(`Kelas "${className.trim()}" sudah ada.`);
        return;
      }
      // Fallback jika dibuka dalam mode preview lokal tanpa session staff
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

  const handleAddUnit = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setUnits((prev) => [
      {
        id: `cu-${Date.now()}`,
        mission: newMission.trim() || 'Misi Baru',
        term: newTerm,
        title: newTitle.trim(),
        summary:
          newSummary.trim() ||
          'Unit kurikulum STEM interaktif berbasis proyek dan eksplorasi.',
      },
      ...prev,
    ]);
    setNewTitle('');
    setNewSummary('');
    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t('currTitle')}</h2>
          <p className="text-sm text-slate-500 mt-0.5">{t('currSubtitle')}</p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:opacity-95 transition shrink-0"
          style={{ backgroundColor: themeColor }}
        >
          <Plus className="w-4 h-4" />
          {t('addUnitBtn')}
        </button>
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
              onChange={(e) => setClassName(e.target.value)}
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

      {/* Search & All/Odd/Even Filter (Tanpa filter Level 0-3) */}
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
            { key: 'Odd', label: t('oddTerm') },
            { key: 'Even', label: t('evenTerm') },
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

      {/* Learning Pathway Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredUnits.map((unit) => (
          <div
            key={unit.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                  style={{ backgroundColor: themeColor }}
                >
                  {unit.mission}
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  {unit.term === 'Odd' ? t('oddTerm') : t('evenTerm')}
                </span>
              </div>

              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                {t('learningPathway')}
              </p>
              <h3 className="mt-1 text-base font-bold text-slate-900">
                {unit.title}
              </h3>
              <p className="mt-2 text-xs text-slate-500 leading-relaxed">
                {unit.summary}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                Hands-on STEM Kit
              </span>
              <span className="font-semibold" style={{ color: themeColor }}>
                45–60 min
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Modal Add Curriculum Unit */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleAddUnit}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {t('addUnitBtn')}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Misi
                </label>
                <input
                  type="text"
                  value={newMission}
                  onChange={(e) => setNewMission(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Semester
                </label>
                <select
                  value={newTerm}
                  onChange={(e) => setNewTerm(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="Odd">{t('oddTerm')}</option>
                  <option value="Even">{t('evenTerm')}</option>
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

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: themeColor }}
              >
                Simpan Unit
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
