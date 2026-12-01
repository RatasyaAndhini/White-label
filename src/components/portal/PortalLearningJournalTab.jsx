import { useMemo, useState } from 'react';
import { Award, Printer } from 'lucide-react';
import SchoolLogo from '../SchoolLogo';

const SKILLS_RUBRIC = [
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
  schoolName,
  logoUrl,
  themeColor,
  students,
  observations,
  selectedStudentId: externalStudentId,
  hideStudentSelector = false,
}) {
  const [internalStudentId, setInternalStudentId] = useState(
    students[0]?.id || ''
  );

  const activeStudentId = externalStudentId || internalStudentId || students[0]?.id;

  const student = useMemo(
    () => students.find((s) => s.id === activeStudentId) || students[0],
    [students, activeStudentId]
  );

  const latestObservation = useMemo(() => {
    if (!student) return null;
    return observations.find((o) => o.student_id === student.id) || null;
  }, [observations, student]);

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 print:hidden">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Learning Journal (Rapor Ekstrakurikuler)
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Dokumen resmi capaian kompetensi STEM dan catatan fasilitator.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {!hideStudentSelector && students.length > 0 && (
            <select
              value={student?.id || ''}
              onChange={(e) => setInternalStudentId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.student_name} — {s.class_name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95"
            style={{ backgroundColor: themeColor }}
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Download PDF
          </button>
        </div>
      </div>

      {/* Official Report Card Document */}
      {!student ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Belum ada siswa terdaftar untuk ditampilkan di Learning Journal.
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-6">
          {/* Document Header */}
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
                  Official Learning Journal
                </p>
                <h3 className="text-xl font-bold text-slate-900">
                  {schoolName}
                </h3>
                <p className="text-xs text-slate-500">
                  Program Ekstrakurikuler STEM &amp; Eksplorasi Inovasi
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs space-y-1">
              <p>
                <span className="text-slate-500">Nama Siswa:</span>{' '}
                <span className="font-bold text-slate-900">
                  {student.student_name}
                </span>
              </p>
              <p>
                <span className="text-slate-500">Kelas / Level:</span>{' '}
                <span className="font-semibold text-slate-800">
                  {student.class_name}
                </span>
              </p>
              <p>
                <span className="text-slate-500">Fasilitator:</span>{' '}
                <span className="font-semibold text-slate-800">
                  Tim Tutor {schoolName}
                </span>
              </p>
            </div>
          </div>

          {/* Learning Objectives Box */}
          <div
            className="rounded-xl p-4 border"
            style={{
              borderColor: `${themeColor}33`,
              backgroundColor: `${themeColor}0d`,
            }}
          >
            <div className="flex items-center gap-2 mb-1.5">
              <Award className="w-4 h-4" style={{ color: themeColor }} />
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Learning Objectives
              </h4>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">
              Mengembangkan kemampuan berpikir kritis, kreativitas rekayasa, inovasi digital, dan kolaborasi tim melalui pembelajaran berbasis misi (progres saat ini:{' '}
              <span className="font-bold">
                {latestObservation?.mission_name || 'Misi 1'}
              </span>
              ).
            </p>
          </div>

          {/* Skills, Abilities & Descriptions Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse border border-slate-200 rounded-xl overflow-hidden">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700">
                  <th className="py-3 px-4 w-1/4">Skills</th>
                  <th className="py-3 px-4 w-1/3">Abilities</th>
                  <th className="py-3 px-4">Descriptions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                {SKILLS_RUBRIC.map((row) => (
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

          {/* Facilitator Note */}
          {latestObservation?.observation_notes && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Catatan Khusus Fasilitator
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">
                {latestObservation.observation_notes}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
