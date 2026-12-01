import { useState } from 'react';
import { GraduationCap, Loader2, Plus, Trash2, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function ManajemenKelasModule({
  projectId,
  themeColor,
  students,
  onStudentAdded,
  onStudentDeleted,
}) {
  const [studentName, setStudentName] = useState('');
  const [className, setClassName] = useState('Kelas Explorer A');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');

  const handleAddStudent = async (e) => {
    e.preventDefault();
    setError('');
    if (!studentName.trim() || !className.trim()) {
      setError('Nama siswa dan nama kelas wajib diisi.');
      return;
    }

    setAdding(true);
    const { data, error: insertError } = await supabase
      .from('students')
      .insert({
        project_id: projectId,
        student_name: studentName.trim(),
        class_name: className.trim(),
      })
      .select()
      .single();

    setAdding(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }

    onStudentAdded(data);
    setStudentName('');
  };

  const handleDelete = async (studentId) => {
    const { error: delError } = await supabase
      .from('students')
      .delete()
      .eq('id', studentId);

    if (!delError) {
      onStudentDeleted(studentId);
    }
  };

  const classGroups = students.reduce((acc, s) => {
    acc[s.class_name] = (acc[s.class_name] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Manajemen Kelas &amp; Siswa
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Kelola daftar siswa per kelompok belajar. Siswa yang ditambahkan otomatis tersedia di modul Observasi &amp; Rapor.
        </p>
      </div>

      {/* Ringkasan Kelas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {Object.entries(classGroups).map(([cls, count]) => (
          <div
            key={cls}
            className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">{cls}</p>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {count} Siswa
              </p>
            </div>
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
              style={{ backgroundColor: themeColor }}
            >
              <GraduationCap className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Tambah Siswa Baru */}
      <form
        onSubmit={handleAddStudent}
        className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Users className="w-4 h-4 text-indigo-600" />
          Tambah Siswa Baru
        </h3>

        {error && (
          <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            placeholder="Nama lengkap siswa..."
            className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="text"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="Nama kelas (mis. Explorer A)"
            className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={adding}
            className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:opacity-95 disabled:opacity-60 transition"
            style={{ backgroundColor: themeColor }}
          >
            {adding ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            Tambah Siswa
          </button>
        </div>
      </form>

      {/* Tabel Daftar Siswa */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4">Nama Siswa</th>
              <th className="py-3 px-4">Kelas / Level</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {students.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-8 text-center text-slate-400">
                  Belum ada siswa terdaftar.
                </td>
              </tr>
            ) : (
              students.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-medium text-slate-900">
                    {s.student_name}
                  </td>
                  <td className="py-3 px-4">
                    <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                      {s.class_name}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(s.id)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
