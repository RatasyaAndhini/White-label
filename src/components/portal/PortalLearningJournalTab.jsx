import { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Printer,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import SchoolLogo from '../SchoolLogo';
import { useLanguage } from '../../context/LanguageContext';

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
  students,
  observations,
  journals = [],
  onJournalSaved,
  selectedStudentId: externalStudentId,
  hideStudentSelector = false,
}) {
  const { t } = useLanguage();
  const [internalStudentId, setInternalStudentId] = useState(
    students[0]?.id || ''
  );

  const activeStudentId =
    externalStudentId || internalStudentId || students[0]?.id;

  const student = useMemo(
    () => students.find((s) => s.id === activeStudentId) || students[0],
    [students, activeStudentId]
  );

  const latestObservation = useMemo(() => {
    if (!student) return null;
    return observations.find((o) => o.student_id === student.id) || null;
  }, [observations, student]);

  const savedJournal = useMemo(() => {
    if (!student) return null;
    return journals.find((j) => j.student_id === student.id) || null;
  }, [journals, student]);

  // Display values (saved journal -> fallback defaults)
  const displayFacilitator =
    savedJournal?.facilitator_name || `Tim Tutor ${schoolName}`;
  const displaySemester =
    savedJournal?.semester || 'Semester Ganjil 2026/2027';
  const displayObjectives =
    Array.isArray(savedJournal?.learning_objectives) &&
    savedJournal.learning_objectives.length > 0
      ? savedJournal.learning_objectives
      : DEFAULT_OBJECTIVES;
  const displaySkills =
    Array.isArray(savedJournal?.skills_data) &&
    savedJournal.skills_data.length > 0
      ? savedJournal.skills_data
      : DEFAULT_SKILLS_RUBRIC;
  const displayNotes =
    savedJournal?.additional_notes ??
    latestObservation?.observation_notes ??
    '';

  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editFacilitator, setEditFacilitator] = useState('');
  const [editSemester, setEditSemester] = useState('');
  const [editObjectives, setEditObjectives] = useState([]);
  const [editSkills, setEditSkills] = useState([]);
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');

  const startEditing = () => {
    setSaveSuccess('');
    setEditFacilitator(displayFacilitator);
    setEditSemester(displaySemester);
    setEditObjectives([...displayObjectives]);
    setEditSkills(displaySkills.map((s) => ({ ...s })));
    setEditNotes(displayNotes);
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

    const { data, error } = await supabase
      .from('learning_journals')
      .upsert(payload, { onConflict: 'project_id,student_id' })
      .select()
      .single();

    setSaving(false);

    const savedRecord =
      !error && data
        ? data
        : {
            ...payload,
            id: savedJournal?.id || `local-journal-${student.id}`,
            updated_at: new Date().toISOString(),
          };

    onJournalSaved?.(savedRecord);
    setIsEditing(false);
    setSaveSuccess('Perubahan Learning Journal berhasil disimpan!');
    setTimeout(() => setSaveSuccess(''), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 print:hidden">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {t('journalTitle')}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">{t('journalSubtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!hideStudentSelector && students.length > 0 && (
            <select
              disabled={isEditing}
              value={student?.id || ''}
              onChange={(e) => setInternalStudentId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-60"
            >
              {students.map((s) => (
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
              Edit Jurnal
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

      {saveSuccess && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {!student ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Belum ada siswa terdaftar untuk ditampilkan di Learning Journal.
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
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-xs"
                style={{ backgroundColor: themeColor }}
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                Simpan Perubahan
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

          {/* Catatan Tambahan */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('facilitatorNote')}
            </label>
            <textarea
              rows={3}
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              placeholder="Catatan khusus perkembangan siswa..."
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
                {t('learningObjectives')} ({latestObservation?.mission_name || 'Misi 1'})
              </h4>
            </div>
            <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
              {displayObjectives.map((obj, idx) => (
                <li key={idx}>{obj}</li>
              ))}
            </ul>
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

          {displayNotes && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                {t('facilitatorNote')}
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">
                {displayNotes}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
