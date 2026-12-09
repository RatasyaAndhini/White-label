import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  Loader2,
  Save,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { DAILY_ATTENDANCE_STATUSES } from '../../constants/features';
import { useLanguage } from '../../context/LanguageContext';

const STATUS_STYLES = {
  Hadir: {
    active: 'bg-emerald-600 text-white border-emerald-600',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  Sakit: {
    active: 'bg-sky-600 text-white border-sky-600',
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  Izin: {
    active: 'bg-amber-500 text-white border-amber-500',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  Alpha: {
    active: 'bg-rose-600 text-white border-rose-600',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function PortalDailyAttendanceTab({
  projectId,
  themeColor,
  classes,
  students,
  sessions,
  records,
  authorName,
  onAttendanceSaved,
}) {
  const { lang } = useLanguage();
  const isEn = lang === 'EN';

  const [sessionDate, setSessionDate] = useState(getTodayDateString);

  // Derive class options from `classes` table or fallback from `students`
  const classOptions = useMemo(() => {
    if (classes.length > 0) {
      return classes.map((c) => ({ id: c.id, name: c.class_name }));
    }
    const uniqueNames = Array.from(
      new Set(students.map((s) => s.class_name).filter(Boolean))
    ).sort();
    return uniqueNames.map((name) => ({ id: null, name }));
  }, [classes, students]);

  const [selectedClassName, setSelectedClassName] = useState(
    () => classOptions[0]?.name || ''
  );

  useEffect(() => {
    if (!selectedClassName && classOptions.length > 0) {
      setSelectedClassName(classOptions[0].name);
    }
  }, [classOptions, selectedClassName]);

  const classStudents = useMemo(
    () => students.filter((s) => s.class_name === selectedClassName),
    [students, selectedClassName]
  );

  const existingSession = useMemo(
    () =>
      sessions.find(
        (s) =>
          s.class_name === selectedClassName && s.session_date === sessionDate
      ) || null,
    [sessions, selectedClassName, sessionDate]
  );

  const [materialTaught, setMaterialTaught] = useState('');
  const [sessionNotes, setSessionNotes] = useState('');
  const [studentStatuses, setStudentStatuses] = useState({});
  const [studentNotes, setStudentNotes] = useState({});

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Sync form state when date / class / existing session changes
  useEffect(() => {
    setError('');
    setSuccessMsg('');
    setMaterialTaught(existingSession?.material_taught || '');
    setSessionNotes(existingSession?.notes || '');

    const nextStatuses = {};
    const nextNotes = {};

    for (const stu of classStudents) {
      const rec = existingSession
        ? records.find(
            (r) =>
              r.session_id === existingSession.id && r.student_id === stu.id
          )
        : null;
      nextStatuses[stu.id] = rec?.status || 'Hadir';
      nextNotes[stu.id] = rec?.note || '';
    }

    setStudentStatuses(nextStatuses);
    setStudentNotes(nextNotes);
  }, [existingSession, classStudents, records]);

  const summaryCounts = useMemo(() => {
    const counts = { Hadir: 0, Sakit: 0, Izin: 0, Alpha: 0 };
    for (const stu of classStudents) {
      const st = studentStatuses[stu.id] || 'Hadir';
      if (counts[st] !== undefined) counts[st] += 1;
    }
    return counts;
  }, [classStudents, studentStatuses]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!selectedClassName) {
      setError('Pilih kelas terlebih dahulu.');
      return;
    }

    setSaving(true);
    try {
      const matchedClass = classOptions.find((c) => c.name === selectedClassName);
      const classId =
        matchedClass?.id && !String(matchedClass.id).startsWith('local-')
          ? matchedClass.id
          : null;

      // 1. Upsert daily_attendance_sessions
      const sessionPayload = {
        project_id: projectId,
        class_id: classId,
        class_name: selectedClassName,
        session_date: sessionDate,
        material_taught: materialTaught.trim(),
        notes: sessionNotes.trim(),
        created_by: authorName || 'Guru / Admin',
      };

      const { data: savedSession, error: sessErr } = await supabase
        .from('daily_attendance_sessions')
        .upsert(sessionPayload, {
          onConflict: 'project_id,class_name,session_date',
        })
        .select()
        .single();

      if (sessErr) throw sessErr;

      // 2. Upsert daily_attendance_records untuk seluruh siswa di kelas ini
      let savedRecords = [];
      if (classStudents.length > 0) {
        const recordsPayload = classStudents.map((stu) => ({
          session_id: savedSession.id,
          project_id: projectId,
          student_id: stu.id,
          attendance_date: sessionDate,
          status: studentStatuses[stu.id] || 'Hadir',
          note: (studentNotes[stu.id] || '').trim(),
        }));

        const { data: recData, error: recErr } = await supabase
          .from('daily_attendance_records')
          .upsert(recordsPayload, { onConflict: 'session_id,student_id' })
          .select();

        if (recErr) throw recErr;
        savedRecords = recData || [];
      }

      onAttendanceSaved(savedSession, savedRecords);
      setSuccessMsg(
        isEn
          ? 'Daily attendance saved & synced to Parent Portal!'
          : 'Absensi harian tersimpan & langsung tampil di Portal Orang Tua!'
      );
    } catch (err) {
      setError(err.message || 'Gagal menyimpan absensi harian.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {isEn
              ? 'Daily Attendance & Taught Material'
              : 'Absensi Harian & Materi Pembelajaran'}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {isEn
              ? 'Record daily class attendance and lesson topic. Parents see updates immediately.'
              : 'Catat kehadiran harian siswa beserta materi hari ini. Data otomatis ter-update di Portal Orang Tua.'}
          </p>
        </div>
      </div>

      {/* Ringkasan Status Hari Terpilih */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {DAILY_ATTENDANCE_STATUSES.map((st) => (
          <div
            key={st}
            className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">{st}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {summaryCounts[st]}
              </p>
            </div>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[st].badge}`}
            >
              {st}
            </span>
          </div>
        ))}
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Form Filter Tanggal, Kelas, & Materi yang Diajarkan */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {isEn ? 'Date' : 'Tanggal Absensi'}
              </label>
              <input
                type="date"
                required
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {isEn ? 'Class' : 'Pilih Kelas'}
              </label>
              <select
                value={selectedClassName}
                onChange={(e) => setSelectedClassName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
              >
                {classOptions.length === 0 ? (
                  <option value="">Belum ada kelas</option>
                ) : (
                  classOptions.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                {isEn
                  ? 'Material Taught Today'
                  : 'Materi yang Diajarkan Hari Ini'}
              </span>
            </label>
            <input
              type="text"
              value={materialTaught}
              onChange={(e) => setMaterialTaught(e.target.value)}
              placeholder="Contoh: Misi 4 — Merangkai Roda Gigi & Energi Angin"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {isEn ? 'Session Notes (Optional)' : 'Catatan Sesi (Opsional)'}
            </label>
            <input
              type="text"
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              placeholder="Catatan umum kegiatan kelas hari ini..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Daftar Siswa & Tombol Pilihan Status Cepat */}
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <CalendarCheck2 className="w-4 h-4 text-indigo-600" />
              {isEn ? 'Student Attendance List' : 'Daftar Kehadiran Siswa'} (
              {classStudents.length})
            </span>
            <span className="text-[11px] text-slate-400">
              Default: Hadir
            </span>
          </div>

          {classStudents.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Belum ada siswa terdaftar di kelas {selectedClassName || 'ini'}.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {classStudents.map((stu) => {
                const currentStatus = studentStatuses[stu.id] || 'Hadir';
                return (
                  <div
                    key={stu.id}
                    className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-slate-50/60 transition"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">
                        {stu.student_name}
                      </p>
                      <p className="text-xs text-slate-500">{stu.class_name}</p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                      {/* Tombol Cepat: Hadir, Sakit, Izin, Alpha */}
                      <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 gap-1">
                        {DAILY_ATTENDANCE_STATUSES.map((status) => {
                          const isSelected = currentStatus === status;
                          return (
                            <button
                              key={status}
                              type="button"
                              onClick={() =>
                                setStudentStatuses((prev) => ({
                                  ...prev,
                                  [stu.id]: status,
                                }))
                              }
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                                isSelected
                                  ? STATUS_STYLES[status].active
                                  : 'bg-white border-transparent text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {status}
                            </button>
                          );
                        })}
                      </div>

                      <input
                        type="text"
                        value={studentNotes[stu.id] || ''}
                        onChange={(e) =>
                          setStudentNotes((prev) => ({
                            ...prev,
                            [stu.id]: e.target.value,
                          }))
                        }
                        placeholder={
                          isEn ? 'Optional note...' : 'Catatan opsional...'
                        }
                        className="sm:w-48 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {classStudents.length > 0 && (
            <div className="px-5 py-4 border-t border-slate-100 bg-slate-50/50 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60 transition"
                style={{ backgroundColor: themeColor }}
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {isEn ? 'Save Daily Attendance' : 'Simpan Absensi Harian'}
              </button>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
