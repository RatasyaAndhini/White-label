import { useMemo, useState } from 'react';
import { BookOpen, Plus, Search, X } from 'lucide-react';

const LEVEL_TABS = [
  { key: 'ALL', label: 'All Levels', color: '#475569' },
  { key: 'Level 0 - Green', label: 'Level 0 - Green', color: '#10b981' },
  { key: 'Level 1 - Yellow', label: 'Level 1 - Yellow', color: '#eab308' },
  { key: 'Level 2 - Red', label: 'Level 2 - Red', color: '#ef4444' },
  { key: 'Level 3 - Blue', label: 'Level 3 - Blue', color: '#3b82f6' },
];

const INITIAL_UNITS = [
  {
    id: 'cu-1',
    level: 'Level 0 - Green',
    mission: 'Misi 1',
    term: 'Odd',
    title: 'Exploring Shapes, Balance & Simple Towers',
    summary:
      'Siswa mengenal prinsip keseimbangan dan struktur dasar melalui eksperimen menara balok STEM.',
  },
  {
    id: 'cu-2',
    level: 'Level 0 - Green',
    mission: 'Misi 2',
    term: 'Even',
    title: 'Push, Pull & Motion Ramp Discovery',
    summary:
      'Mengamati pengaruh kemiringan lintasan terhadap kecepatan gerak benda secara kolaboratif.',
  },
  {
    id: 'cu-3',
    level: 'Level 1 - Yellow',
    mission: 'Misi 3',
    term: 'Odd',
    title: 'Simple Machines: Levers & Gear Ratios',
    summary:
      'Membangun mekanisme pengungkit dan roda gigi sederhana untuk menyelesaikan tantangan angkat beban.',
  },
  {
    id: 'cu-4',
    level: 'Level 1 - Yellow',
    mission: 'Misi 4',
    term: 'Even',
    title: 'Energy Transfer & Wind-Powered Cart',
    summary:
      'Merancang kendaraan bertenaga angin dan mengukur jarak tempuh menggunakan lembar observasi.',
  },
  {
    id: 'cu-5',
    level: 'Level 2 - Red',
    mission: 'Misi 5',
    term: 'Odd',
    title: 'Smart Sensor & Logic Sequencing',
    summary:
      'Pengenalan logika sebab-akibat berbasis sensor jarak dan pengondisian otomatis.',
  },
  {
    id: 'cu-6',
    level: 'Level 3 - Blue',
    mission: 'Misi 6',
    term: 'Even',
    title: 'Eco-City Prototype & Engineering Pitch',
    summary:
      'Proyek akhir merancang kota ramah lingkungan lengkap dengan presentasi solusi tim.',
  },
];

export default function PortalCurriculumTab({ lang, themeColor }) {
  const isEn = lang === 'EN';
  const [units, setUnits] = useState(INITIAL_UNITS);
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [termFilter, setTermFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newLevel, setNewLevel] = useState('Level 1 - Yellow');
  const [newMission, setNewMission] = useState('Misi 7');
  const [newTerm, setNewTerm] = useState('Odd');
  const [newSummary, setNewSummary] = useState('');

  const filteredUnits = useMemo(() => {
    return units.filter((u) => {
      const matchLevel = levelFilter === 'ALL' || u.level === levelFilter;
      const matchTerm = termFilter === 'ALL' || u.term === termFilter;
      const matchSearch =
        u.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.mission.toLowerCase().includes(searchQuery.toLowerCase());
      return matchLevel && matchTerm && matchSearch;
    });
  }, [units, levelFilter, termFilter, searchQuery]);

  const handleAddUnit = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setUnits((prev) => [
      {
        id: `cu-${Date.now()}`,
        level: newLevel,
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
          <h2 className="text-xl font-bold text-slate-900">
            {isEn ? 'STEM Curriculum & Learning Pathway' : 'Kurikulum & Learning Pathway'}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {isEn
              ? 'Browse modular STEM missions grouped by level and term.'
              : 'Jelajahi unit misi pembelajaran STEM berdasarkan level dan periode ganjil/genap.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:opacity-95 transition shrink-0"
          style={{ backgroundColor: themeColor }}
        >
          <Plus className="w-4 h-4" />
          + Add New Curriculum Unit
        </button>
      </div>

      {/* Level Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {LEVEL_TABS.map((lvl) => {
          const active = levelFilter === lvl.key;
          return (
            <button
              key={lvl.key}
              type="button"
              onClick={() => setLevelFilter(lvl.key)}
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                active
                  ? 'text-white border-transparent shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
              style={active ? { backgroundColor: lvl.color } : undefined}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: active ? '#fff' : lvl.color }}
              />
              {lvl.label}
            </button>
          );
        })}
      </div>

      {/* Search & All/Odd/Even Filter */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isEn ? 'Search curriculum unit or mission...' : 'Cari unit kurikulum atau misi...'
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2 text-sm focus:bg-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-1 shrink-0">
          {['ALL', 'Odd', 'Even'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTermFilter(t)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                termFilter === t
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {t === 'ALL' ? 'All' : t}
            </button>
          ))}
        </div>
      </div>

      {/* Learning Pathway Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredUnits.map((unit) => {
          const lvlMeta =
            LEVEL_TABS.find((l) => l.key === unit.level) || LEVEL_TABS[0];
          return (
            <div
              key={unit.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                    style={{ backgroundColor: lvlMeta.color }}
                  >
                    {unit.level}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                    {unit.term}
                  </span>
                </div>

                <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                  {unit.mission} • Learning Pathway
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
          );
        })}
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
                Add New Curriculum Unit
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
                  Level
                </label>
                <select
                  value={newLevel}
                  onChange={(e) => setNewLevel(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {LEVEL_TABS.filter((l) => l.key !== 'ALL').map((l) => (
                    <option key={l.key} value={l.key}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Periode (Odd / Even)
                </label>
                <select
                  value={newTerm}
                  onChange={(e) => setNewTerm(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="Odd">Odd</option>
                  <option value="Even">Even</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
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
              <div className="col-span-2">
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
                Batal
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
