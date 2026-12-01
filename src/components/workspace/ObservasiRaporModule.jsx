import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FolderOpen,
  Globe,
  Loader2,
  Save,
  Search,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import {
  ATTENDANCE_OPTIONS,
  isValidGoogleDriveUrl,
  MISSION_OPTIONS,
} from '../../constants/features';

function isObservationComplete(obs) {
  if (!obs) return false;
  return Boolean(
    obs.mission_name &&
      obs.attendance_status &&
      obs.observation_notes &&
      obs.observation_notes.trim().length > 0
  );
}

export default function ObservasiRaporModule({
  projectId,
  themeColor,
  students,
  observations,
  parentPortalEnabled,
  onObservationSaved,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [selectedStudentId, setSelectedStudentId] = useState(
    students[0]?.id || ''
  );

  // Form states
  const [attendanceStatus, setAttendanceStatus] = useState('Hadir');
  const [missionName, setMissionName] = useState('Misi 1');
  const [observationNotes, setObservationNotes] = useState('');
  const [gdrivePhotoUrl, setGdrivePhotoUrl] = useState('');
  const [isPublishedToParent, setIsPublishedToParent] = useState(false);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  // Map student_id -> latest observation
  const observationByStudent = useMemo(() => {
    const map = {};
    for (const obs of observations) {
      const existing = map[obs.student_id];
      if (
        !existing ||
        new Date(obs.updated_at).getTime() >
          new Date(existing.updated_at).getTime()
      ) {
        map[obs.student_id] = obs;
      }
    }
    return map;
  }, [observations]);

  const classOptions = useMemo(() => {
    const set = new Set(students.map((s) => s.class_name).filter(Boolean));
    return Array.from(set).sort();
  }, [students]);

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const matchesSearch = student.student_name
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase());
      const matchesClass =
        classFilter === 'ALL' || student.class_name === classFilter;
      const obs = observationByStudent[student.id];
      const complete = isObservationComplete(obs);
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'COMPLETE' && complete) ||
        (statusFilter === 'INCOMPLETE' && !complete);

      return matchesSearch && matchesClass && matchesStatus;
    });
  }, [students, searchQuery, classFilter, statusFilter, observationByStudent]);

  // Sync form when selectedStudentId changes
  useEffect(() => {
    if (!selectedStudentId && students.length > 0) {
      setSelectedStudentId(students[0].id);
      return;
    }
    const obs = observationByStudent[selectedStudentId];
    setFormError('');
    setSaveSuccess('');
    if (obs) {
      setAttendanceStatus(obs.attendance_status || 'Hadir');
      setMissionName(obs.mission_name || 'Misi 1');
      setObservationNotes(obs.observation_notes || '');
      setGdrivePhotoUrl(obs.gdrive_photo_url || '');
      setIsPublishedToParent(Boolean(obs.is_published_to_parent));
    } else {
      setAttendanceStatus('Hadir');
      setMissionName('Misi 1');
      setObservationNotes('');
      setGdrivePhotoUrl('');
      setIsPublishedToParent(false);
    }
  }, [selectedStudentId, observationByStudent, students]);

  const handleSaveObservation = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaveSuccess('');

    if (!selectedStudentId) {
      setFormError('Pilih siswa terlebih dahulu.');
      return;
    }

    if (!isValidGoogleDriveUrl(gdrivePhotoUrl)) {
      setFormError(
        'Format URL Google Drive tidak valid. Gunakan tautan dari drive.google.com atau docs.google.com.'
      );
      return;
    }

    setSaving(true);
    const existingObs = observationByStudent[selectedStudentId];
    const payload = {
      project_id: projectId,
      student_id: selectedStudentId,
      mission_name: missionName,
      attendance_status: attendanceStatus,
      observation_notes: observationNotes.trim(),
      gdrive_photo_url: gdrivePhotoUrl.trim(),
      is_published_to_parent: isPublishedToParent,
    };

    let result;
    if (existingObs) {
      result = await supabase
        .from('student_observations')
        .update(payload)
        .eq('id', existingObs.id)
        .select()
        .single();
    } else {
      result = await supabase
        .from('student_observations')
        .insert(payload)
        .select()
        .single();
    }

    setSaving(false);

    if (result.error) {
      setFormError(result.error.message);
      return;
    }

    onObservationSaved(result.data);
    setSaveSuccess(
      isPublishedToParent
        ? 'Observasi disimpan & langsung dipublikasikan ke Parent Portal.'
        : 'Observasi berhasil disimpan sebagai draft internal.'
    );
  };

  const completedCount = students.filter((s) =>
    isObservationComplete(observationByStudent[s.id])
  ).length;
  const publishedCount = students.filter(
    (s) => observationByStudent[s.id]?.is_published_to_parent
  ).length;

  return (
    <div className="space-y-6">
      {/* Header & Summary Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Observasi &amp; Rapor Siswa (LMS)
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Catat progres misi belajar, kehadiran, jurnal guru, dan sinkronkan ke Parent Portal.
          </p>
        </div>

        {parentPortalEnabled && (
          <Link
            to={`/school/${projectId}/parent-portal`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-xs transition shrink-0"
          >
            <Globe className="w-4 h-4 text-emerald-600" />
            Buka Parent Portal
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          </Link>
        )}
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Total Siswa</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {students.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            Observasi Lengkap
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {completedCount}{' '}
            <span className="text-xs font-normal text-slate-400">
              / {students.length}
            </span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            Tayang di Parent Portal
          </p>
          <p className="mt-1 text-2xl font-bold text-indigo-600">
            {publishedCount}
          </p>
        </div>
      </div>

      {/* Filter & Pencarian */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama siswa..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-700 focus:bg-white focus:border-indigo-500 focus:outline-none"
        >
          <option value="ALL">Semua Kelas / Level</option>
          {classOptions.map((cls) => (
            <option key={cls} value={cls}>
              {cls}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-700 focus:bg-white focus:border-indigo-500 focus:outline-none"
        >
          <option value="ALL">Semua Status Data</option>
          <option value="COMPLETE">Lengkap</option>
          <option value="INCOMPLETE">Belum Lengkap</option>
        </select>
      </div>

      {/* Main Split: Student List + Observation Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Student List */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Daftar Siswa ({filteredStudents.length})
            </span>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Tidak ada siswa yang sesuai dengan filter.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
              {filteredStudents.map((student) => {
                const obs = observationByStudent[student.id];
                const complete = isObservationComplete(obs);
                const isSelected = selectedStudentId === student.id;

                return (
                  <button
                    key={student.id}
                    type="button"
                    onClick={() => setSelectedStudentId(student.id)}
                    className={`w-full text-left p-4 transition flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'bg-indigo-50/60 border-l-4'
                        : 'hover:bg-slate-50'
                    }`}
                    style={
                      isSelected ? { borderLeftColor: themeColor } : undefined
                    }
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {student.student_name}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {student.class_name}
                        </span>
                        {obs?.mission_name && (
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                            {obs.mission_name}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      {complete ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" />
                          Lengkap
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                          <Clock className="w-3 h-3" />
                          Belum Lengkap
                        </span>
                      )}

                      {obs?.is_published_to_parent && (
                        <span className="text-[10px] font-medium text-indigo-600">
                          Published
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Form Input Observasi & Rapor */}
        <form
          onSubmit={handleSaveObservation}
          className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs"
        >
          <div className="border-b border-slate-100 pb-3.5">
            <h3 className="text-base font-bold text-slate-900">
              Form Input Observasi &amp; Rapor
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Lengkapi data kehadiran, progres misi, catatan jurnal guru, dan dokumentasi karya.
            </p>
          </div>

          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {saveSuccess && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{saveSuccess}</span>
            </div>
          )}

          {/* Pilih Siswa */}
          <div>
            <label
              htmlFor="obs-student"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Pilih Siswa
            </label>
            <select
              id="obs-student"
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {students.length === 0 ? (
                <option value="">Belum ada siswa terdaftar</option>
              ) : (
                students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.student_name} — {s.class_name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Status Kehadiran */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Status Kehadiran
              </label>
              <div className="grid grid-cols-3 gap-2">
                {ATTENDANCE_OPTIONS.map((status) => {
                  const active = attendanceStatus === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setAttendanceStatus(status)}
                      className={`rounded-xl border py-2 text-xs font-semibold transition ${
                        active
                          ? 'text-white border-transparent shadow-xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                      style={active ? { backgroundColor: themeColor } : undefined}
                    >
                      {status}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Progres Misi */}
            <div>
              <label
                htmlFor="obs-mission"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Progres Misi / Modul
              </label>
              <select
                id="obs-mission"
                value={missionName}
                onChange={(e) => setMissionName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {MISSION_OPTIONS.map((misi) => (
                  <option key={misi} value={misi}>
                    {misi}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Catatan Jurnal Observasi Guru */}
          <div>
            <label
              htmlFor="obs-notes"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Catatan Jurnal Observasi Guru
            </label>
            <textarea
              id="obs-notes"
              rows={4}
              value={observationNotes}
              onChange={(e) => setObservationNotes(e.target.value)}
              placeholder="Tuliskan perkembangan sikap, pemahaman materi, serta pencapaian siswa selama aktivitas..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Link Google Drive */}
          <div>
            <label
              htmlFor="obs-gdrive"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Link Google Drive (Dokumentasi Foto / Karya Siswa)
            </label>
            <div className="relative">
              <FolderOpen className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="obs-gdrive"
                type="url"
                value={gdrivePhotoUrl}
                onChange={(e) => setGdrivePhotoUrl(e.target.value)}
                placeholder="https://drive.google.com/drive/folders/..."
                className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            {gdrivePhotoUrl && !isValidGoogleDriveUrl(gdrivePhotoUrl) && (
              <p className="mt-1 text-xs text-rose-600">
                Masukkan URL valid dari domain drive.google.com atau docs.google.com.
              </p>
            )}
          </div>

          {/* Toggle Publish ke Parent Portal */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Publish ke Parent Portal
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Jika aktif, hasil observasi ini langsung tampil di halaman Portal Orang Tua.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isPublishedToParent}
              onClick={() => setIsPublishedToParent((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                isPublishedToParent ? 'bg-emerald-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${
                  isPublishedToParent ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving || students.length === 0}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60 transition"
              style={{ backgroundColor: themeColor }}
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Simpan Observasi
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
