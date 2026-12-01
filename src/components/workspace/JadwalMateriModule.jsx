import { BookOpen, Clock, FileText, PlayCircle } from 'lucide-react';

const SAMPLE_MATERIALS = [
  {
    id: 'm1',
    mission: 'Misi 1–2',
    title: 'Modul Pengenalan Eksplorasi & Logika Dasar',
    type: 'PDF Modul',
    duration: '45 Menit',
  },
  {
    id: 'm2',
    mission: 'Misi 3–4',
    title: 'Panduan Proyek Mini Kolaborasi Kelompok',
    type: 'Video Interaktif',
    duration: '30 Menit',
  },
  {
    id: 'm3',
    mission: 'Misi 5–6',
    title: 'Lembar Kerja Observasi Kreativitas Siswa',
    type: 'PDF Modul',
    duration: '60 Menit',
  },
];

const SAMPLE_SCHEDULE = [
  { day: 'Senin', time: '08:00 - 09:30', activity: 'Sesi Kelas Explorer A (Misi 1–4)' },
  { day: 'Rabu', time: '10:00 - 11:30', activity: 'Sesi Kelas Explorer B (Proyek Mini)' },
  { day: 'Jumat', time: '13:30 - 15:00', activity: 'Sesi Kelas Pioneer C & Evaluasi Rapor' },
];

export default function JadwalMateriModule({ themeColor }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Bank Materi &amp; Jadwal Kegiatan
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Distribusi modul pembelajaran PDF/video dan jadwal mingguan kelas.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Bank Materi */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-600" />
            Bank Materi Pembelajaran
          </h3>
          <div className="space-y-3">
            {SAMPLE_MATERIALS.map((mat) => (
              <div
                key={mat.id}
                className="rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-4 hover:border-slate-300 transition"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: themeColor }}
                  >
                    {mat.type.includes('Video') ? (
                      <PlayCircle className="w-5 h-5" />
                    ) : (
                      <FileText className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                      {mat.mission}
                    </span>
                    <p className="text-sm font-semibold text-slate-900">
                      {mat.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {mat.type} • {mat.duration}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Jadwal Mingguan */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-600" />
            Jadwal Aktivitas Mingguan
          </h3>
          <div className="space-y-3">
            {SAMPLE_SCHEDULE.map((sch) => (
              <div
                key={sch.day}
                className="rounded-xl bg-slate-50 border border-slate-100 p-3.5"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>{sch.day}</span>
                  <span className="text-slate-500">{sch.time}</span>
                </div>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {sch.activity}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
