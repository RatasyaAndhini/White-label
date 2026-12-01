import { useState } from 'react';
import { Calendar, Megaphone, Plus, Users } from 'lucide-react';

const INITIAL_ANNOUNCEMENTS = [
  {
    id: '1',
    title: 'Rapat Koordinasi Kurikulum & Evaluasi Misi 1–4',
    date: 'Jumat, 14:00 WIB',
    location: 'Ruang Guru / Google Meet',
    author: 'Koordinator Akademik',
    content:
      'Mohon seluruh wali kelas menyiapkan rekap observasi siswa untuk disinkronkan ke Parent Portal sebelum akhir pekan.',
  },
  {
    id: '2',
    title: 'Pengumpulan Dokumentasi Karya Siswa',
    date: 'Senin, 09:00 WIB',
    location: 'Internal Portal',
    author: 'Tim Kurikulum',
    content:
      'Pastikan tautan Google Drive dokumentasi foto aktivitas sudah diatur ke akses view-only agar orang tua dapat membukanya dengan lancar.',
  },
];

export default function KanalRapatModule({ schoolName, themeColor }) {
  const [announcements, setAnnouncements] = useState(INITIAL_ANNOUNCEMENTS);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [content, setContent] = useState('');

  const handleAdd = (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    setAnnouncements((prev) => [
      {
        id: String(Date.now()),
        title: title.trim(),
        date: date.trim() || 'Jadwal Menyusul',
        location: 'Internal Sekolah',
        author: 'Admin Sekolah',
        content: content.trim(),
      },
      ...prev,
    ]);
    setTitle('');
    setDate('');
    setContent('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Kanal Rapat &amp; Pengumuman
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Ruang koordinasi guru/staf, agenda rapat, dan papan pengumuman internal {schoolName}.
        </p>
      </div>

      {/* Form Tambah Pengumuman */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3.5"
      >
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-indigo-600" />
          Buat Pengumuman / Agenda Rapat Baru
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul agenda atau pengumuman..."
            className="sm:col-span-2 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="text"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            placeholder="Waktu (mis. Rabu, 13:00 WIB)"
            className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <textarea
          rows={2}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Isi catatan koordinasi untuk guru dan staf..."
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95 transition"
            style={{ backgroundColor: themeColor }}
          >
            <Plus className="w-3.5 h-3.5" />
            Publikasikan Pengumuman
          </button>
        </div>
      </form>

      {/* Daftar Pengumuman */}
      <div className="space-y-3.5">
        {announcements.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-base font-semibold text-slate-900">
                {item.title}
              </h4>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                {item.date}
              </span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {item.content}
            </p>
            <div className="pt-2 flex items-center gap-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                {item.author}
              </span>
              <span>•</span>
              <span>{item.location}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
