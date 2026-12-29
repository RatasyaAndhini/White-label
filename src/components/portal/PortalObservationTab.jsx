import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Eye,
  FolderOpen,
  Link2,
  Loader2,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { supabase, supabaseAuthCreator } from '../../lib/supabase';
import {
  DAILY_ATTENDANCE_STATUSES,
  isValidGoogleDriveUrl,
  MISSION_OPTIONS,
} from '../../constants/features';
import { useLanguage } from '../../context/LanguageContext';
import {
  getLocalDateString,
  getObservationDateString,
  isWorkday,
} from '../../utils/date';
import {
  formatMissionLabel,
  getMissionsForStudent,
  normalizeSemesterLabel,
} from '../../utils/missions';
import { formatTitleCaseInput, toTitleCase } from '../../utils/text';
import { getSemesterStyle } from '../../utils/classColor';
import { validateEmail } from '../../utils/validation';
import { normalizeAttendanceStatus } from '../../utils/attendance';
import AttendanceDonutChart from '../AttendanceDonutChart';
import SemesterAttendanceDonut from '../SemesterAttendanceDonut';
import PasswordInput from '../PasswordInput';

export default function PortalObservationTab({
  projectId,
  themeColor,
  classes,
  missions = [],
  students,
  observations,
  selectedClass,
  initialObserveStudentId,
  onClearInitialObserve,
  onStudentAdded,
  onAccountAdded,
  onStudentDeleted,
  onObservationSaved,
  isPreview = false,
}) {
  const { lang, t } = useLanguage();
  const isEn = lang === 'EN';

  const statusLabel = (st) => {
    if (st === 'Hadir') return t('statusHadir');
    if (st === 'Sakit') return t('statusSakit');
    if (st === 'Izin') return t('statusIzin');
    if (st === 'Alpha') return t('statusAlpha');
    return st;
  };

  const [viewMode, setViewMode] = useState('ATTENDANCE');
  const [searchQuery, setSearchQuery] = useState('');
  const [quickSavingId, setQuickSavingId] = useState(null);
  const [quickError, setQuickError] = useState('');

  const [observeStudent, setObserveStudent] = useState(null);
  const [previewStudent, setPreviewStudent] = useState(null);
  const [showAddChild, setShowAddChild] = useState(false);

  // Add child + mandatory Parent account form
  const [childName, setChildName] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [fallbackClassName, setFallbackClassName] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [parentPassword, setParentPassword] = useState('');
  const [addingChild, setAddingChild] = useState(false);
  const [addChildError, setAddChildError] = useState('');

  // Observe form
  const [attendanceStatus, setAttendanceStatus] = useState('Hadir');
  const [missionName, setMissionName] = useState('Misi 1');
  const [observationNotes, setObservationNotes] = useState('');
  const [gdriveUrl, setGdriveUrl] = useState('');
  const [isPublished, setIsPublished] = useState(false);
  const [savingObs, setSavingObs] = useState(false);
  const [obsError, setObsError] = useState('');

  useEffect(() => {
    if (classes.length > 0 && !selectedClassId) {
      setSelectedClassId(classes[0].id);
    }
  }, [classes, selectedClassId]);

  const todayStr = getLocalDateString();
  const workday = isWorkday();

  // Observasi khusus HARI INI (reset otomatis setiap hari baru Senin-Jumat)
  const todayObservationByStudent = useMemo(() => {
    const map = {};
    for (const obs of observations) {
      if (getObservationDateString(obs) !== todayStr) continue;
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
  }, [observations, todayStr]);

  // Observasi terakhir (untuk referensi misi/riwayat sebelumnya)
  const latestObservationByStudent = useMemo(() => {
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

  const classStudents = useMemo(() => {
    return selectedClass === 'ALL'
      ? students
      : students.filter((s) => s.class_name === selectedClass);
  }, [students, selectedClass]);

  // Daftar opsi misi otomatis menyesuaikan kelas dari siswa yang sedang diobservasi (bersih tanpa teks semester)
  const missionOptionsForStudent = useMemo(() => {
    if (!observeStudent) return [];
    const classMissions = getMissionsForStudent(missions, classes, observeStudent);
    return classMissions.map((m) => {
      const value = formatMissionLabel(m);
      const sem = normalizeSemesterLabel(m.semester) || 'Semester 1';
      const num = String(m.mission_number || '').trim();
      const title = String(m.title || '').trim();
      const cleanDisplay = num && title ? `${num} — ${title}` : value;
      return {
        value,
        display: cleanDisplay,
        semester: sem,
      };
    });
  }, [observeStudent, classes, missions]);

  const selectedMissionSemester = useMemo(() => {
    const matched = missionOptionsForStudent.find(
      (opt) => opt.value === missionName
    );
    return matched?.semester || '';
  }, [missionOptionsForStudent, missionName]);

  const openObserveModal = (student, presetMissionLabel = null) => {
    const todayObs = todayObservationByStudent[student.id];
    const latestObs = latestObservationByStudent[student.id];
    const classMissions = getMissionsForStudent(missions, classes, student);
    const defaultMission =
      classMissions.length > 0 ? formatMissionLabel(classMissions[0]) : '';

    const chosenMission =
      presetMissionLabel ||
      todayObs?.mission_name ||
      latestObs?.mission_name ||
      defaultMission;

    const existingForMission = presetMissionLabel
      ? observations.find(
          (o) =>
            o.student_id === student.id &&
            String(o.mission_name || '').trim().toLowerCase() ===
              presetMissionLabel.trim().toLowerCase()
        )
      : todayObs;

    setObsError('');
    setObserveStudent(student);
    setAttendanceStatus(existingForMission?.attendance_status || 'Hadir');
    setMissionName(chosenMission);
    setObservationNotes(existingForMission?.observation_notes || '');
    setGdriveUrl(existingForMission?.gdrive_photo_url || '');
    setIsPublished(Boolean(existingForMission?.is_published_to_parent));
  };

  useEffect(() => {
    if (initialObserveStudentId && students.length > 0) {
      const target = students.find((s) => s.id === initialObserveStudentId);
      if (target) {
        openObserveModal(target);
      }
      onClearInitialObserve?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialObserveStudentId, students]);

  const filteredStudents = useMemo(() => {
    return classStudents.filter((student) => {
      return student.student_name
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase());
    });
  }, [classStudents, searchQuery]);

  const handleQuickAttendance = async (student, newStatus) => {
    if (!student?.id || quickSavingId) return;
    setQuickError('');
    setQuickSavingId(`${student.id}-${newStatus}`);
    const todayObs = todayObservationByStudent[student.id];
    const studentMissions = getMissionsForStudent(
      missions ?? [],
      classes ?? [],
      student
    );
    const defaultMission =
      todayObs?.mission_name ||
      (studentMissions.length > 0
        ? formatMissionLabel(studentMissions[0])
        : 'Misi 1');

    const canonicalStatus = normalizeAttendanceStatus(newStatus);
    const payload = {
      project_id: projectId,
      student_id: student.id,
      observation_date: todayStr,
      attendance_status: canonicalStatus,
      mission_name: defaultMission,
      observation_notes: todayObs?.observation_notes ?? '',
      gdrive_photo_url: todayObs?.gdrive_photo_url ?? '',
      is_published_to_parent: Boolean(todayObs?.is_published_to_parent),
      updated_at: new Date().toISOString(),
    };

    try {
      if (isPreview || String(student.id).startsWith('local-')) {
        const localSaved = {
          ...payload,
          id: todayObs?.id || `local-obs-${Date.now()}`,
        };
        await onObservationSaved?.(localSaved);
        return;
      }

      if (todayObs?.id && !String(todayObs.id).startsWith('local-')) {
        const { data, error } = await supabase
          .from('student_observations')
          .update(payload)
          .eq('id', todayObs.id)
          .select()
          .single();

        if (error) {
          setQuickError(
            error.message ||
              (isEn
                ? 'Failed to update attendance.'
                : 'Gagal memperbarui status absensi.')
          );
          return;
        }
        await onObservationSaved?.(data || { ...payload, id: todayObs.id });
      } else {
        const { data, error } = await supabase
          .from('student_observations')
          .insert(payload)
          .select()
          .single();

        if (error) {
          setQuickError(
            error.message ||
              (isEn
                ? 'Failed to save attendance.'
                : 'Gagal menyimpan status absensi.')
          );
          return;
        }
        await onObservationSaved?.(
          data || { ...payload, id: `local-obs-${Date.now()}` }
        );
      }
    } catch (err) {
      setQuickError(
        err?.message ||
          (isEn
            ? 'An error occurred while saving attendance.'
            : 'Terjadi kesalahan saat menyimpan absensi.')
      );
    } finally {
      setQuickSavingId(null);
    }
  };

  const notesLoggedCount = classStudents.filter((s) =>
    Boolean(todayObservationByStudent[s.id]?.observation_notes?.trim())
  ).length;
  const needObsCount = classStudents.length - notesLoggedCount;

  const attendanceCounts = useMemo(() => {
    let present = 0;
    let excused = 0;
    let sick = 0;
    for (const s of classStudents) {
      const status = todayObservationByStudent[s.id]?.attendance_status;
      if (status === 'Hadir') present += 1;
      else if (status === 'Izin') excused += 1;
      else if (status === 'Sakit') sick += 1;
    }
    return { present, excused, sick };
  }, [classStudents, todayObservationByStudent]);

  const handleSaveObservation = async (e) => {
    e.preventDefault();
    if (!observeStudent) return;
    setObsError('');

    if (!isValidGoogleDriveUrl(gdriveUrl)) {
      setObsError(
        'Format tautan Google Drive tidak valid. Gunakan URL dari drive.google.com atau docs.google.com.'
      );
      return;
    }

    setSavingObs(true);
    const existingToday = todayObservationByStudent[observeStudent.id];
    const payload = {
      project_id: projectId,
      student_id: observeStudent.id,
      observation_date: todayStr,
      mission_name: missionName,
      attendance_status: attendanceStatus,
      observation_notes: observationNotes.trim(),
      gdrive_photo_url: gdriveUrl.trim(),
      is_published_to_parent: isPublished,
    };

    let savedRecord = null;
    if (!isPreview && existingToday && !String(existingToday.id).startsWith('local-')) {
      const { data, error } = await supabase
        .from('student_observations')
        .update(payload)
        .eq('id', existingToday.id)
        .select()
        .single();
      if (!error && data) savedRecord = data;
    } else if (!isPreview && !String(observeStudent.id).startsWith('local-')) {
      const { data, error } = await supabase
        .from('student_observations')
        .insert(payload)
        .select()
        .single();
      if (!error && data) savedRecord = data;
    }

    if (!savedRecord) {
      savedRecord = {
        ...payload,
        id: existingToday?.id || `local-obs-${Date.now()}`,
        updated_at: new Date().toISOString(),
      };
    }

    setSavingObs(false);
    if (selectedMissionSemester && savedRecord?.id) {
      try {
        localStorage.setItem(
          `obs_sem_${projectId}_${savedRecord.id}`,
          selectedMissionSemester
        );
      } catch {
        // ignore storage errors
      }
    }
    onObservationSaved(savedRecord);
    setObserveStudent(null);
  };

  // Relasi Wajib: Tambah Anak otomatis Buat Akun Orang Tua + Mapping parent_student
  const handleAddChildAndParent = async (e) => {
    e.preventDefault();
    setAddChildError('');

    const formattedChildName = toTitleCase(childName);
    const formattedParentName = toTitleCase(parentName);
    const cleanEmail = parentEmail.trim().toLowerCase();
    if (!formattedChildName || !formattedParentName || !cleanEmail) {
      setAddChildError(
        isEn
          ? 'Child name, parent name, and parent email are required.'
          : 'Nama anak, nama orang tua, dan email orang tua wajib diisi.'
      );
      return;
    }

    const emailCheck = validateEmail(cleanEmail, isEn);
    if (!emailCheck.valid) {
      setAddChildError(emailCheck.error);
      return;
    }

    const trimmedPassword = parentPassword.trim();
    if (trimmedPassword && trimmedPassword.length < 6) {
      setAddChildError(
        isEn
          ? 'Parent password must be at least 6 characters if provided.'
          : 'Password awal orang tua minimal 6 karakter jika diisi.'
      );
      return;
    }

    const chosenClass = classes.find((c) => c.id === selectedClassId);
    const finalClassName = toTitleCase(
      chosenClass?.class_name || fallbackClassName || 'Explorer A'
    );
    const finalClassId = chosenClass?.id && !String(chosenClass.id).startsWith('local-')
      ? chosenClass.id
      : null;

    setAddingChild(true);

    try {
      if (isPreview) {
        const localStu = {
          id: `local-stu-${Date.now()}`,
          project_id: projectId,
          class_id: finalClassId,
          student_name: formattedChildName,
          class_name: finalClassName,
        };
        onAccountAdded?.({
          id: `local-acc-${Date.now()}`,
          project_id: projectId,
          full_name: formattedParentName,
          email: cleanEmail,
          password: trimmedPassword,
          role: 'PARENT',
          assigned_class_id: finalClassId,
          assigned_class_name: finalClassName,
        });
        onStudentAdded(localStu);
        setChildName('');
        setParentName('');
        setParentEmail('');
        setParentPassword('');
        setShowAddChild(false);
        return;
      }

      // 1. Jika password diisi, daftarkan akun Parent ke Supabase Auth; jika kosong, orang tua aktivasi mandiri
      let parentAuthUserId = null;
      if (trimmedPassword) {
        const { data: authData, error: authError } =
          await supabaseAuthCreator.auth.signUp({
            email: cleanEmail,
            password: trimmedPassword,
            options: {
              data: {
                full_name: formattedParentName,
                school_role: 'PARENT',
                project_id: projectId,
              },
            },
          });

        if (authError && !authError.message.toLowerCase().includes('already')) {
          throw new Error(`Gagal membuat akun orang tua di Supabase Auth: ${authError.message}`);
        }
        parentAuthUserId = authData?.user?.id || null;
      }

      // 2. Simpan/ambil record Parent di school_accounts
      let parentAccount = null;
      const { data: existingParent } = await supabase
        .from('school_accounts')
        .select('*')
        .eq('project_id', projectId)
        .eq('email', cleanEmail)
        .maybeSingle();

      if (existingParent) {
        parentAccount = existingParent;
      } else {
        const { data: createdParent, error: parentAccErr } = await supabase
          .from('school_accounts')
          .insert({
            project_id: projectId,
            auth_user_id: parentAuthUserId,
            full_name: formattedParentName,
            email: cleanEmail,
            password: trimmedPassword,
            role: 'PARENT',
            assigned_class_id: finalClassId,
            assigned_class_name: finalClassName,
          })
          .select()
          .single();

        if (parentAccErr) throw parentAccErr;
        parentAccount = createdParent;
        onAccountAdded?.(createdParent);
      }

      // 3. Simpan data Anak ke tabel students
      const { data: createdStudent, error: studentErr } = await supabase
        .from('students')
        .insert({
          project_id: projectId,
          class_id: finalClassId,
          student_name: formattedChildName,
          class_name: finalClassName,
        })
        .select()
        .single();

      if (studentErr) throw studentErr;

      // 4. Buat relasi di tabel parent_student
      await supabase.from('parent_student').insert({
        project_id: projectId,
        parent_account_id: parentAccount.id,
        parent_auth_user_id: parentAccount.auth_user_id || parentAuthUserId,
        student_id: createdStudent.id,
      });

      if (createdStudent) {
        onStudentAdded?.(createdStudent);
      }
      setChildName('');
      setParentName('');
      setParentEmail('');
      setParentPassword('');
      setShowAddChild(false);
    } catch (err) {
      setAddChildError(err.message || 'Gagal menyimpan data anak dan akun orang tua.');
    } finally {
      setAddingChild(false);
    }
  };

  const handleDeleteChild = async (studentId) => {
    if (!isPreview && !String(studentId).startsWith('local-')) {
      await supabase.from('students').delete().eq('id', studentId);
    }
    onStudentDeleted(studentId);
  };

  return (
    <div className="space-y-6">
      {!workday && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 flex items-center gap-2.5">
          <Clock className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            Hari ini adalah akhir pekan (Sabtu/Minggu) — di luar jadwal observasi reguler (Senin–Jumat). Anda tetap dapat melihat riwayat atau melakukan observasi manual jika diperlukan.
          </span>
        </div>
      )}

      {/* Top Summary Row + Attendance Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">
              {t('childrenListed')}
            </p>
            <p className="mt-1.5 text-2xl font-bold text-slate-900">
              {classStudents.length}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">
              {t('needObservationStat')}
            </p>
            <p className="mt-1.5 text-2xl font-bold text-amber-600">
              {needObsCount}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">
              {t('notesLogged')}
            </p>
            <p className="mt-1.5 text-2xl font-bold text-emerald-600">
              {notesLoggedCount}
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 flex items-center justify-between">
          <AttendanceDonutChart
            present={attendanceCounts.present}
            excused={attendanceCounts.excused}
            sick={attendanceCounts.sick}
            size={96}
            label={t('attendanceLabel')}
          />
        </div>
      </div>

      {quickError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{quickError}</span>
          </div>
          <button
            type="button"
            onClick={() => setQuickError('')}
            className="p-1 rounded-lg hover:bg-rose-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Mode Switcher & Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'ATTENDANCE', label: t('modeAttendance') },
            { key: 'OBSERVATION', label: t('modeObservation') },
            { key: 'TARGET', label: t('modeOnTarget') },
          ].map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setViewMode(m.key)}
              className={`btn-tactile rounded-full px-4 py-1.5 text-xs font-semibold border transition ${
                viewMode === m.key
                  ? 'text-white border-transparent shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
              style={
                viewMode === m.key
                  ? { backgroundColor: themeColor }
                  : undefined
              }
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchChildPlaceholder')}
              className="w-full sm:w-56 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs focus:bg-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setAddChildError('');
              setShowAddChild(true);
            }}
            className="btn-tactile inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95 transition shrink-0"
            style={{ backgroundColor: themeColor }}
          >
            <UserPlus className="w-3.5 h-3.5" />
            {t('addChildBtn')}
          </button>
        </div>
      </div>

      {/* Mode Content */}
      {filteredStudents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          {isEn
            ? 'No students match your search.'
            : 'Tidak ada siswa yang sesuai dengan pencarian.'}
        </div>
      ) : viewMode === 'ATTENDANCE' ? (
        /* MODE 1: ABSENSI CEPAT (1-Click Check-in Hadir / Sakit / Izin / Alpha) */
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {t('modeAttendance')} — {todayStr}
              </h3>
              <p className="text-xs text-slate-500">
                {isEn
                  ? 'Fast daily check-in per student. Click any status badge to save immediately.'
                  : 'Check-in kehadiran cepat per siswa. Klik status kehadiran untuk menyimpan langsung.'}
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {filteredStudents.length} {isEn ? 'Students' : 'Siswa'}
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {filteredStudents.map((student) => {
              const obs = todayObservationByStudent[student.id];
              const currentStatus = obs?.attendance_status || '';
              return (
                <div
                  key={student.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                      style={{ backgroundColor: themeColor }}
                    >
                      {(student?.student_name || '?').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {student.student_name}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {student.class_name}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {DAILY_ATTENDANCE_STATUSES.map((st) => {
                      const active = currentStatus === st;
                      const saving = quickSavingId === `${student.id}-${st}`;
                      const colorMap = {
                        Hadir: active
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
                        Sakit: active
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100',
                        Izin: active
                          ? 'bg-amber-500 text-white border-amber-500'
                          : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100',
                        Alpha: active
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100',
                      };
                      return (
                        <button
                          key={st}
                          type="button"
                          disabled={Boolean(quickSavingId)}
                          onClick={() => handleQuickAttendance(student, st)}
                          className={`btn-tactile px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all inline-flex items-center gap-1 ${colorMap[st]}`}
                        >
                          {saving && <Loader2 className="w-3 h-3 animate-spin" />}
                          {statusLabel(st)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : viewMode === 'OBSERVATION' ? (
        /* MODE 2: OBSERVASI HARIAN (Formulir & Jurnal Observasi Harian) */
        <div className="stagger-children grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStudents.map((student) => {
            const obs = todayObservationByStudent[student.id];
            const hasNotes = Boolean(obs?.observation_notes?.trim());
            const hasGdrive = Boolean(obs?.gdrive_photo_url?.trim());
            const attStatus = obs?.attendance_status;
            const attBadgeClass =
              attStatus === 'Hadir'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : attStatus === 'Sakit'
                  ? 'bg-sky-50 text-sky-700 border-sky-200'
                  : attStatus === 'Izin'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : attStatus === 'Alpha'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-slate-100 text-slate-500 border-slate-200';

            return (
              <div
                key={student.id}
                className="card-lift rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-slate-900 truncate">
                        {student.student_name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {student.class_name}
                      </p>
                    </div>
                    {hasNotes ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        {isEn ? 'Notes Filled' : 'Catatan Terisi'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700 shrink-0">
                        <Clock className="w-3 h-3" />
                        {t('needCheckinBadge')}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${attBadgeClass}`}
                    >
                      {attStatus
                        ? `${isEn ? 'Status' : 'Absen'}: ${statusLabel(attStatus)}`
                        : t('statusNotMarked')}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        hasGdrive
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Link2 className="w-3 h-3" />
                      {hasGdrive ? t('linkComplete') : t('linkMissing')}
                    </span>
                  </div>

                  <p className="mt-3 text-xs text-slate-600 line-clamp-2 min-h-[32px]">
                    {obs?.observation_notes || t('noNotesYet')}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openObserveModal(student)}
                    className="btn-tactile flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white hover:opacity-95"
                    style={{ backgroundColor: themeColor }}
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    {hasNotes
                      ? isEn
                        ? 'Edit Observation'
                        : 'Edit Observasi'
                      : t('letsObserve')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteChild(student.id)}
                    title="Delete child"
                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* MODE 3: SESUAI TARGET (Ringkasan Pencapaian Target Misi + Edit + Preview Donut) */
        <div className="stagger-children grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStudents.map((student) => {
            const obs = todayObservationByStudent[student.id];
            const latestObs = obs || latestObservationByStudent[student.id];
            const hasObs = Boolean(latestObs?.observation_notes?.trim());
            const attStatus = latestObs?.attendance_status;

            return (
              <div
                key={student.id}
                className="card-lift rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-slate-900 truncate">
                        {student.student_name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {student.class_name}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold shrink-0 ${
                        hasObs
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-slate-100 border-slate-200 text-slate-600'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {hasObs
                        ? t('onTrackBadge')
                        : isEn
                          ? 'Not Evaluated'
                          : 'Belum Dievaluasi'}
                    </span>
                  </div>

                  {latestObs ? (
                    <div className="mt-3 space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-semibold border border-indigo-100">
                          {latestObs.mission_name || 'Misi 1'}
                        </span>
                        {attStatus && (
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                            {statusLabel(attStatus)}
                          </span>
                        )}
                        {latestObs.is_published_to_parent && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold border border-emerald-100">
                            {isEn ? 'Published' : 'Tampil di Ortu'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-2 min-h-[32px]">
                        {latestObs.observation_notes || t('noNotesYet')}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-slate-400 italic min-h-[32px]">
                      {isEn
                        ? 'No mission target evaluation yet.'
                        : 'Belum ada evaluasi target misi.'}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openObserveModal(student)}
                    className="btn-tactile flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white hover:opacity-95"
                    style={{ backgroundColor: themeColor }}
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    {isEn ? 'Edit Target' : 'Edit Target'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewStudent(student)}
                    title={t('attendancePreviewTitle')}
                    className="btn-tactile inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{t('preview')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Let's Observe */}
      {observeStudent && (
        <div
          onClick={() => setObserveStudent(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveObservation}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Absensi &amp; Observasi: {observeStudent.student_name}
                </h3>
                <p className="text-xs text-slate-500">
                  {observeStudent.class_name} • Tanggal: {todayStr}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setObserveStudent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {obsError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{obsError}</span>
              </div>
            )}

            {/* Langkah 1: Absensi Siswa */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
              <label className="block text-xs font-bold text-slate-800">
                {isEn
                  ? "1. Today's Student Attendance"
                  : '1. Absensi Siswa Hari Ini'}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {DAILY_ATTENDANCE_STATUSES.map((st) => {
                  const active = attendanceStatus === st;
                  const activeColors =
                    st === 'Hadir'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : st === 'Sakit'
                        ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                        : st === 'Izin'
                          ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                          : 'bg-rose-600 text-white border-rose-600 shadow-xs';
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setAttendanceStatus(st)}
                      className={`btn-tactile rounded-xl border py-2 text-xs font-bold ${
                        active
                          ? activeColors
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {statusLabel(st)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Langkah 2: Progres Misi / Observasi Harian */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  2. {t('selectCurriculumMission')}
                </label>
                <select
                  value={missionName}
                  onChange={(e) => setMissionName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="">
                    {isEn ? '— Select curriculum mission —' : '— Pilih misi kurikulum —'}
                  </option>
                  {!missionOptionsForStudent.some((o) => o.value === missionName) &&
                    missionName && (
                      <option value={missionName}>{missionName}</option>
                    )}
                  {missionOptionsForStudent.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.display}
                    </option>
                  ))}
                </select>
              </div>

              {/* Field Semester Terpisah & Terisi Otomatis (Read-Only) */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  {t('semesterFieldLabel')}
                </label>
                {(() => {
                  const semStyle = getSemesterStyle(selectedMissionSemester);
                  if (!selectedMissionSemester) {
                    return (
                      <div className="w-full rounded-xl border border-slate-200 bg-slate-100/80 px-3.5 py-2 text-xs text-slate-400 italic select-none">
                        {t('semesterAutoPlaceholder')}
                      </div>
                    );
                  }
                  return (
                    <div
                      className={`w-full rounded-xl border px-3.5 py-2 flex items-center justify-between gap-2 select-none ${semStyle.badgeClass}`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full ${semStyle.dotClass}`}
                        />
                        <span className="text-xs font-bold">
                          {semStyle.label}
                        </span>
                      </div>
                      <span className="text-[10px] font-medium opacity-80">
                        {t('semesterAutoHint')}
                      </span>
                    </div>
                  );
                })()}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Catatan Jurnal Observasi
              </label>
              <textarea
                rows={3}
                value={observationNotes}
                onChange={(e) => setObservationNotes(e.target.value)}
                placeholder="Catat keterlibatan, kreativitas, dan pencapaian siswa..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Tautan Dokumentasi Google Drive
                </label>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    gdriveUrl.trim() && isValidGoogleDriveUrl(gdriveUrl)
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {gdriveUrl.trim() && isValidGoogleDriveUrl(gdriveUrl)
                    ? t('linkComplete')
                    : t('linkMissing')}
                </span>
              </div>
              <div className="relative">
                <FolderOpen className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="url"
                  value={gdriveUrl}
                  onChange={(e) => setGdriveUrl(e.target.value)}
                  placeholder="https://drive.google.com/drive/folders/..."
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  Publish ke Parent Portal
                </p>
                <p className="text-[11px] text-slate-500">
                  Tampilkan hasil observasi ini di halaman Parent Portal (/p/...).
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isPublished}
                onClick={() => setIsPublished((p) => !p)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  isPublished ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                    isPublished ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setObserveStudent(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={savingObs}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: themeColor }}
              >
                {savingObs && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {t('saveObservation')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Pratinjau Kehadiran Semester (Donut Chart) */}
      {previewStudent && (
        <div
          onClick={() => setPreviewStudent(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/70">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {previewStudent.student_name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {previewStudent.class_name} • {t('attendancePreviewTitle')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewStudent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200/70"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6">
              <SemesterAttendanceDonut
                observations={observations}
                missions={missions}
                studentId={previewStudent.id}
                size={136}
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal Add Child + Wajib Akun Orang Tua */}
      {showAddChild && (
        <div
          onClick={() => setShowAddChild(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAddChildAndParent}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {t('addChildModalTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddChild(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {addChildError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{addChildError}</span>
              </div>
            )}

            {/* Seksi Data Anak */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                1. {t('childSectionTitle')}
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('childNameLabel')}
                </label>
                <input
                  type="text"
                  required
                  value={childName}
                  onChange={(e) =>
                    setChildName(formatTitleCaseInput(e.target.value))
                  }
                  onBlur={() => setChildName((prev) => toTitleCase(prev))}
                  placeholder="Contoh: Nadia Azzahra"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('selectClassLabel')}
                </label>
                {classes.length > 0 ? (
                  <select
                    value={selectedClassId}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
                  >
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.class_name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    value={fallbackClassName}
                    onChange={(e) => setFallbackClassName(e.target.value)}
                    placeholder="Contoh: Explorer A"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
                  />
                )}
              </div>
            </div>

            {/* Seksi Wajib Data Orang Tua */}
            <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  2. {t('parentSectionTitle')}
                </p>
                <p className="text-[11px] text-emerald-700 mt-0.5">
                  {t('parentSectionNote')}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('parentNameLabel')}
                </label>
                <input
                  type="text"
                  required
                  value={parentName}
                  onChange={(e) =>
                    setParentName(formatTitleCaseInput(e.target.value))
                  }
                  onBlur={() => setParentName((prev) => toTitleCase(prev))}
                  placeholder="Contoh: Ibu Rina (Wali Nadia)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('parentEmailLabel')}
                  </label>
                  <input
                    type="email"
                    required
                    value={parentEmail}
                    onChange={(e) => setParentEmail(e.target.value)}
                    placeholder="ortu@gmail.com"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('parentPasswordLabel')}{' '}
                    <span className="font-normal text-slate-400">
                      ({isEn ? 'Optional' : 'Opsional'})
                    </span>
                  </label>
                  <PasswordInput
                    value={parentPassword}
                    onChange={(e) => setParentPassword(e.target.value)}
                    placeholder={
                      isEn
                        ? 'Leave blank for parent self-activation'
                        : 'Kosongkan agar orang tua aktivasi mandiri'
                    }
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddChild(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={addingChild}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                style={{ backgroundColor: themeColor }}
              >
                {addingChild ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                {t('saveChildAndParent')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
