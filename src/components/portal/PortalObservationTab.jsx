import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Eye,
  FolderOpen,
  Link2,
  Loader2,
  Lock,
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
  resolveObservationSemesterNumber,
} from '../../utils/missions';
import { formatTitleCaseInput, toTitleCase } from '../../utils/text';
import { getSemesterStyle } from '../../utils/classColor';
import { validateEmail } from '../../utils/validation';
import {
  getLockedAttendanceSummary,
  isDefaultAttendanceNote,
  normalizeAttendanceStatus,
} from '../../utils/attendance';
import AttendanceDonutChart from '../AttendanceDonutChart';
import SemesterAttendanceDonut from '../SemesterAttendanceDonut';
import PasswordInput from '../PasswordInput';

export default function PortalObservationTab({
  projectId,
  schoolSlug = '',
  themeColor,
  classes,
  missions = [],
  students,
  observations,
  selectedClass,
  activeSemester = 1,
  initialObserveStudentId,
  onClearInitialObserve,
  onStudentAdded,
  onAccountAdded,
  onStudentDeleted,
  onObservationsDeleted,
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
  const [inlineNotes, setInlineNotes] = useState({});

  // Meeting-based attendance state (Pertemuan 1, Pertemuan 2, ...)
  const [customMeetings, setCustomMeetings] = useState(() => {
    if (!projectId || projectId === 'preview-project') return [];
    try {
      const raw = localStorage.getItem(`obs_meetings_${projectId}`);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [activeSessionNumber, setActiveSessionNumber] = useState(() => {
    if (!projectId || projectId === 'preview-project') return 1;
    try {
      const saved = Number(
        localStorage.getItem(`obs_active_meeting_${projectId}`)
      );
      return saved > 0 ? saved : 1;
    } catch {
      return 1;
    }
  });
  const [showNewMeetingModal, setShowNewMeetingModal] = useState(false);
  const [newMeetingLabel, setNewMeetingLabel] = useState('');
  const [newMeetingDate, setNewMeetingDate] = useState(() =>
    getLocalDateString()
  );
  const [newMeetingTopic, setNewMeetingTopic] = useState('');
  const [newMeetingManualMode, setNewMeetingManualMode] = useState(false);

  const [observeStudent, setObserveStudent] = useState(null);
  const [previewStudent, setPreviewStudent] = useState(null);
  const [showAddChild, setShowAddChild] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [enrollSelectedIds, setEnrollSelectedIds] = useState([]);
  const [studentSemVersion, setStudentSemVersion] = useState(0);

  // Add child + mandatory Parent account form
  const [childName, setChildName] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [fallbackClassName, setFallbackClassName] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [parentPassword, setParentPassword] = useState('');
  const [addingChild, setAddingChild] = useState(false);
  const [addChildError, setAddChildError] = useState('');
  const [copiedStudentLinkId, setCopiedStudentLinkId] = useState(null);

  const handleCopyReportLink = async (studentId) => {
    if (!schoolSlug || !studentId) return;
    const url = `${window.location.origin}/p/${schoolSlug}?student=${studentId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedStudentLinkId(studentId);
      setTimeout(() => {
        setCopiedStudentLinkId((prev) => (prev === studentId ? null : prev));
      }, 2200);
    } catch {
      window.prompt(t('copyReportLinkBtn'), url);
    }
  };

  // Observe form
  const [attendanceStatus, setAttendanceStatus] = useState('Hadir');
  const [missionName, setMissionName] = useState('Misi 1');
  const [obsLearningObjectives, setObsLearningObjectives] = useState(['']);
  const [observationNotes, setObservationNotes] = useState('');
  const [gdriveUrl, setGdriveUrl] = useState('');
  const [savingObs, setSavingObs] = useState(false);
  const [obsError, setObsError] = useState('');

  useEffect(() => {
    if (classes.length > 0 && !selectedClassId) {
      setSelectedClassId(classes[0].id);
    }
  }, [classes, selectedClassId]);

  const todayStr = getLocalDateString();
  const workday = isWorkday();

  // Persist customMeetings & activeSessionNumber per project
  useEffect(() => {
    if (!projectId || projectId === 'preview-project' || isPreview) return;
    try {
      localStorage.setItem(
        `obs_meetings_${projectId}`,
        JSON.stringify(customMeetings)
      );
    } catch {
      // ignore storage errors
    }
  }, [projectId, customMeetings, isPreview]);

  useEffect(() => {
    if (!projectId || projectId === 'preview-project' || isPreview) return;
    try {
      localStorage.setItem(
        `obs_active_meeting_${projectId}`,
        String(activeSessionNumber)
      );
    } catch {
      // ignore storage errors
    }
  }, [projectId, activeSessionNumber, isPreview]);

  const getObsSessionNumber = (obs) => {
    if (obs?.session_number) return Number(obs.session_number);
    if (projectId && obs?.id) {
      try {
        const raw = localStorage.getItem(`obs_meeting_map_${projectId}`);
        const map = raw ? JSON.parse(raw) : {};
        if (map[obs.id]) return Number(map[obs.id]);
      } catch {
        // ignore
      }
    }
    return 1;
  };

  const semesterObservations = useMemo(() => {
    return (observations ?? []).filter(
      (o) => resolveObservationSemesterNumber(o, missions) === activeSemester
    );
  }, [observations, missions, activeSemester]);

  const getStudentSemMap = () => {
    if (!projectId || isPreview) return {};
    try {
      const raw = localStorage.getItem(`student_sem_${projectId}`);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  };

  const isStudentInSemester = (studentId, semNum, semMapObj = null) => {
    const hasObsInSem = (observations ?? []).some(
      (o) =>
        o?.student_id === studentId &&
        resolveObservationSemesterNumber(o, missions) === semNum
    );
    if (hasObsInSem) return true;
    const map = semMapObj || getStudentSemMap();
    const tagged = map[studentId];
    if (Array.isArray(tagged)) return tagged.includes(semNum);
    if (tagged) return Number(tagged) === semNum;
    // Data lama/legacy tanpa tag default hanya ke Semester 1
    return semNum === 1;
  };

  const enrollStudentsInSemester = (studentIds = [], semNum) => {
    if (!projectId || isPreview || !studentIds.length) return;
    try {
      const map = getStudentSemMap();
      for (const id of studentIds) {
        const prev = Array.isArray(map[id])
          ? map[id]
          : map[id]
            ? [Number(map[id])]
            : [1];
        if (!prev.includes(semNum)) {
          map[id] = [...prev, semNum];
        }
      }
      localStorage.setItem(`student_sem_${projectId}`, JSON.stringify(map));
      setStudentSemVersion((v) => v + 1);
    } catch {
      // ignore
    }
  };

  const unenrollStudentFromSemester = (studentId, semNum) => {
    if (!projectId || isPreview || !studentId) return;
    try {
      const map = getStudentSemMap();
      const prev = Array.isArray(map[studentId])
        ? map[studentId]
        : map[studentId]
          ? [Number(map[studentId])]
          : [1];
      map[studentId] = prev.filter((s) => s !== semNum);
      localStorage.setItem(`student_sem_${projectId}`, JSON.stringify(map));
      setStudentSemVersion((v) => v + 1);
    } catch {
      // ignore
    }
  };

  const semesterStudents = useMemo(() => {
    const semMap = getStudentSemMap();
    return (students ?? []).filter((s) =>
      isStudentInSemester(s.id, activeSemester, semMap)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students, observations, missions, activeSemester, projectId, isPreview, studentSemVersion]);

  const carryOverCandidates = useMemo(() => {
    const otherSem = activeSemester === 1 ? 2 : 1;
    const semMap = getStudentSemMap();
    return (students ?? []).filter(
      (s) =>
        !isStudentInSemester(s.id, activeSemester, semMap) &&
        isStudentInSemester(s.id, otherSem, semMap)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students, observations, missions, activeSemester, projectId, isPreview, studentSemVersion]);

  // Daftar semua pertemuan (dari DB observations semester aktif + customMeetings)
  const meetingsList = useMemo(() => {
    const byNum = new Map();
    byNum.set(1, {
      session_number: 1,
      meeting_label: isEn ? 'Meeting 1' : 'Pertemuan 1',
      session_date: todayStr,
      topic: '',
    });

    for (const cm of customMeetings) {
      const num = Number(cm?.session_number);
      if (!num) continue;
      if (cm?.semester && Number(cm.semester) !== activeSemester) continue;
      byNum.set(num, {
        session_number: num,
        meeting_label:
          cm.meeting_label || (isEn ? `Meeting ${num}` : `Pertemuan ${num}`),
        session_date: cm.session_date || todayStr,
        topic: cm.topic || '',
      });
    }

    for (const obs of semesterObservations) {
      const num = getObsSessionNumber(obs);
      if (!byNum.has(num)) {
        byNum.set(num, {
          session_number: num,
          meeting_label:
            obs.meeting_label || (isEn ? `Meeting ${num}` : `Pertemuan ${num}`),
          session_date:
            obs.session_date || getObservationDateString(obs) || todayStr,
          topic: obs.mission_name || '',
        });
      } else if (!byNum.get(num)?.topic && obs.mission_name) {
        const hasCustomEntry = customMeetings.some(
          (cm) => Number(cm?.session_number) === num
        );
        if (!hasCustomEntry) {
          byNum.set(num, {
            ...byNum.get(num),
            topic: obs.mission_name,
          });
        }
      }
    }

    return Array.from(byNum.values()).sort(
      (a, b) => a.session_number - b.session_number
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [semesterObservations, customMeetings, isEn, todayStr, projectId, activeSemester]);

  const activeMeeting = useMemo(
    () =>
      meetingsList.find((m) => m.session_number === activeSessionNumber) ||
      meetingsList[0],
    [meetingsList, activeSessionNumber]
  );

  // Daftar opsi Nama Misi dari Kurikulum (difilter sesuai kelas aktif bila ada, dengan fallback aman)
  const meetingMissionOptions = useMemo(() => {
    const allMissions = Array.isArray(missions) ? missions : [];
    let scoped = allMissions;
    if (selectedClass && selectedClass !== 'ALL') {
      const matchedClass = (classes ?? []).find(
        (c) => c.class_name === selectedClass
      );
      if (matchedClass?.id) {
        const classSpecific = allMissions.filter(
          (m) => String(m.class_id || '') === String(matchedClass.id)
        );
        if (classSpecific.length > 0) {
          scoped = classSpecific;
        } else {
          const globalMissions = allMissions.filter((m) => !m.class_id);
          scoped = globalMissions.length > 0 ? globalMissions : allMissions;
        }
      }
    }

    const seen = new Set();
    const options = [];
    for (const m of scoped) {
      const value = formatMissionLabel(m);
      if (!value || seen.has(value)) continue;
      seen.add(value);
      const num = String(m.mission_number || '').trim();
      const title = String(m.title || '').trim();
      const cleanDisplay = num && title ? `${num} — ${title}` : value;
      options.push({
        id: m.id || value,
        value,
        display: cleanDisplay,
      });
    }
    return options;
  }, [missions, classes, selectedClass]);

  // Observasi khusus pada PERTEMUAN AKTIF (tersimpan permanen per pertemuan & semester aktif)
  const todayObservationByStudent = useMemo(() => {
    const map = {};
    for (const obs of semesterObservations) {
      if (getObsSessionNumber(obs) !== activeSessionNumber) continue;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [semesterObservations, activeSessionNumber, projectId]);

  // Observasi terakhir (untuk referensi misi/riwayat sebelumnya pada semester aktif)
  const latestObservationByStudent = useMemo(() => {
    const map = {};
    for (const obs of semesterObservations) {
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
  }, [semesterObservations]);

  const selectedClassObj = useMemo(() => {
    if (!selectedClass || selectedClass === 'ALL') return null;
    const target = String(selectedClass).trim().toLowerCase();
    return (
      classes.find(
        (c) =>
          c.id === selectedClass ||
          String(c.class_name || '').trim().toLowerCase() === target
      ) || null
    );
  }, [classes, selectedClass]);

  const classStudents = useMemo(() => {
    if (selectedClass === 'ALL') return semesterStudents;
    const targetName = String(
      selectedClassObj?.class_name || selectedClass || ''
    )
      .trim()
      .toLowerCase();
    return semesterStudents.filter((s) => {
      if (selectedClassObj?.id && s.class_id) {
        return s.class_id === selectedClassObj.id;
      }
      return String(s.class_name || '').trim().toLowerCase() === targetName;
    });
  }, [semesterStudents, selectedClass, selectedClassObj]);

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
        mission: m,
      };
    });
  }, [observeStudent, classes, missions]);

  const selectedMissionSemester = useMemo(() => {
    const matched = missionOptionsForStudent.find(
      (opt) => opt.value === missionName
    );
    return matched?.semester || '';
  }, [missionOptionsForStudent, missionName]);

  const selectedMissionBuiltInObjectives = useMemo(() => {
    const matched = missionOptionsForStudent.find(
      (opt) => opt.value === missionName
    );
    const m = matched?.mission;
    if (!m) return [];
    if (Array.isArray(m.learning_objectives) && m.learning_objectives.length > 0) {
      return m.learning_objectives
        .map((item) => String(item || '').trim())
        .filter(Boolean);
    }
    const desc = String(m.description || '').trim();
    if (!desc) return [];
    return desc
      .split(/\r?\n/)
      .map((line) => line.replace(/^[-•*\d.)\s]+/, '').trim())
      .filter(Boolean);
  }, [missionOptionsForStudent, missionName]);

  const getObsLearningObjectives = (obs) => {
    if (
      Array.isArray(obs?.learning_objectives) &&
      obs.learning_objectives.length > 0
    ) {
      return obs.learning_objectives
        .map((item) => String(item || '').trim())
        .filter(Boolean);
    }
    if (projectId && obs?.id) {
      try {
        const raw = localStorage.getItem(`obs_lo_map_${projectId}`);
        const map = raw ? JSON.parse(raw) : {};
        if (Array.isArray(map[obs.id]) && map[obs.id].length > 0) {
          return map[obs.id];
        }
      } catch {
        // ignore
      }
    }
    return [];
  };

  const openObserveModal = (student, presetMissionLabel = null) => {
    const todayObs = todayObservationByStudent[student.id];
    const latestObs = latestObservationByStudent[student.id];
    const classMissions = getMissionsForStudent(missions, classes, student);
    const defaultMission =
      classMissions.length > 0 ? formatMissionLabel(classMissions[0]) : '';

    const chosenMission =
      presetMissionLabel ||
      activeMeeting?.topic ||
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

    const initialStatus = normalizeAttendanceStatus(
      existingForMission?.attendance_status || 'Hadir'
    );
    const rawNotes = existingForMission?.observation_notes || '';
    const initialNotes = isDefaultAttendanceNote(rawNotes) ? '' : rawNotes;
    const existingObjs = getObsLearningObjectives(existingForMission);

    setObsError('');
    setObserveStudent(student);
    setAttendanceStatus(initialStatus);
    setMissionName(chosenMission);
    setObsLearningObjectives(existingObjs.length > 0 ? existingObjs : ['']);
    setObservationNotes(initialNotes);
    setGdriveUrl(existingForMission?.gdrive_photo_url || '');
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

  const formatObservationSaveError = (errObj) => {
    const code = errObj?.code ? `[${errObj.code}] ` : '';
    const msg = errObj?.message || String(errObj || '');
    if (
      errObj?.code === '23514' ||
      msg.includes('student_observations_attendance_status_check')
    ) {
      return isEn
        ? `${code}${msg} — Run fix_student_observations_attendance_status_check.sql once in Supabase SQL Editor.`
        : `${code}${msg} — Jalankan query fix_student_observations_attendance_status_check.sql sekali di Supabase SQL Editor.`;
    }
    return (
      `${code}${msg}`.trim() ||
      (isEn ? 'Failed to save attendance.' : 'Gagal menyimpan status absensi.')
    );
  };

  // Helper simpan student_observations dengan retry fallback aman (23514 Alpha & kolom sesi opsional)
  const saveObservationWithRetry = async ({ existingId, payload }) => {
    const statusCandidates =
      payload.attendance_status === 'Alpha'
        ? ['Alpha', 'absent', 'alpha']
        : [payload.attendance_status];

    const buildAttempt = (candidateStatus, includeOptionalCols) => {
      const base = {
        ...payload,
        attendance_status: candidateStatus,
      };
      if (!includeOptionalCols) {
        delete base.session_number;
        delete base.meeting_label;
        delete base.session_date;
        delete base.learning_objectives;
      }
      return base;
    };

    let lastError = null;
    let includeOptionalCols = true;

    for (const candidateStatus of statusCandidates) {
      let attemptPayload = buildAttempt(candidateStatus, includeOptionalCols);
      let res = await (existingId
        ? supabase
            .from('student_observations')
            .update(attemptPayload)
            .eq('id', existingId)
            .select()
            .single()
        : includeOptionalCols
          ? supabase
              .from('student_observations')
              .upsert(attemptPayload, {
                onConflict: 'project_id,student_id,session_number',
              })
              .select()
              .single()
          : supabase
              .from('student_observations')
              .insert(attemptPayload)
              .select()
              .single());

      // Fallback jika unique constraint belum ada di DB (42P10) -> insert biasa
      if (!existingId && res.error && res.error.code === '42P10') {
        res = await supabase
          .from('student_observations')
          .insert(attemptPayload)
          .select()
          .single();
      }

      // Fallback jika kolom session_number / meeting_label / learning_objectives belum ada di DB (42703 / PGRST204)
      if (
        res.error &&
        includeOptionalCols &&
        (res.error.code === '42703' ||
          res.error.code === 'PGRST204' ||
          String(res.error.message || '').includes('session_number') ||
          String(res.error.message || '').includes('meeting_label') ||
          String(res.error.message || '').includes('learning_objectives'))
      ) {
        includeOptionalCols = false;
        attemptPayload = buildAttempt(candidateStatus, false);
        res = await (existingId
          ? supabase
              .from('student_observations')
              .update(attemptPayload)
              .eq('id', existingId)
              .select()
              .single()
          : supabase
              .from('student_observations')
              .insert(attemptPayload)
              .select()
              .single());
      }

      if (!res.error) {
        const saved = res.data || { ...attemptPayload, id: existingId };
        if (saved?.id && projectId && !isPreview) {
          try {
            const raw = localStorage.getItem(`obs_meeting_map_${projectId}`);
            const map = raw ? JSON.parse(raw) : {};
            map[saved.id] = payload.session_number || activeSessionNumber;
            localStorage.setItem(
              `obs_meeting_map_${projectId}`,
              JSON.stringify(map)
            );
            localStorage.setItem(
              `obs_sem_${projectId}_${saved.id}`,
              activeSemester === 2 ? 'Semester 2' : 'Semester 1'
            );
            if (Array.isArray(payload.learning_objectives)) {
              const rawLo = localStorage.getItem(`obs_lo_map_${projectId}`);
              const loMap = rawLo ? JSON.parse(rawLo) : {};
              loMap[saved.id] = payload.learning_objectives;
              localStorage.setItem(
                `obs_lo_map_${projectId}`,
                JSON.stringify(loMap)
              );
            }
          } catch {
            // ignore
          }
        }
        return {
          data: {
            ...saved,
            ...(Array.isArray(payload.learning_objectives)
              ? { learning_objectives: payload.learning_objectives }
              : {}),
          },
          error: null,
        };
      }

      lastError = res.error;
      if (res.error.code !== '23514') {
        break;
      }
    }
    return { data: null, error: lastError };
  };

  const handleQuickAttendance = async (student, newStatus, customNote = null) => {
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
      activeMeeting?.topic ||
      todayObs?.mission_name ||
      (studentMissions.length > 0
        ? formatMissionLabel(studentMissions[0])
        : 'Misi 1');

    const canonicalStatus = normalizeAttendanceStatus(newStatus);
    const existingObsNote = todayObs?.observation_notes ?? '';
    const finalNote =
      customNote !== null
        ? customNote
        : isDefaultAttendanceNote(existingObsNote)
          ? ''
          : existingObsNote;

    const payload = {
      project_id: projectId,
      student_id: student.id,
      observation_date: activeMeeting?.session_date || todayStr,
      session_number: activeSessionNumber,
      meeting_label:
        activeMeeting?.meeting_label || `Pertemuan ${activeSessionNumber}`,
      session_date: activeMeeting?.session_date || todayStr,
      attendance_status: canonicalStatus,
      mission_name: defaultMission,
      observation_notes: finalNote,
      gdrive_photo_url: todayObs?.gdrive_photo_url ?? '',
      is_published_to_parent: true,
      updated_at: new Date().toISOString(),
    };

    try {
      if (isPreview || String(student.id).startsWith('local-')) {
        const localSaved = {
          ...payload,
          id: todayObs?.id || `local-obs-${Date.now()}`,
        };
        setInlineNotes((prev) => ({ ...prev, [student.id]: finalNote }));
        await onObservationSaved?.(localSaved);
        return;
      }

      const existingId =
        todayObs?.id && !String(todayObs.id).startsWith('local-')
          ? todayObs.id
          : null;
      const { data, error } = await saveObservationWithRetry({
        existingId,
        payload,
      });

      if (error) {
        setQuickError(formatObservationSaveError(error));
        return;
      }
      setInlineNotes((prev) => ({ ...prev, [student.id]: finalNote }));
      await onObservationSaved?.(
        data || { ...payload, id: existingId || `local-obs-${Date.now()}` }
      );
    } catch (err) {
      setQuickError(formatObservationSaveError(err));
    } finally {
      setQuickSavingId(null);
    }
  };

  const handleCreateNewMeeting = (e) => {
    e.preventDefault();
    const maxNum = meetingsList.reduce(
      (max, m) => Math.max(max, Number(m.session_number) || 0),
      0
    );
    const nextNum = maxNum + 1;
    const label =
      newMeetingLabel.trim() ||
      (isEn ? `Meeting ${nextNum}` : `Pertemuan ${nextNum}`);
    const newM = {
      session_number: nextNum,
      meeting_label: label,
      session_date: newMeetingDate || todayStr,
      topic: newMeetingTopic.trim(),
      semester: activeSemester,
    };
    setCustomMeetings((prev) => [...prev, newM]);
    setActiveSessionNumber(nextNum);
    setNewMeetingLabel('');
    setNewMeetingTopic('');
    setNewMeetingManualMode(false);
    setShowNewMeetingModal(false);
  };

  const hasValidAttendance = (obs) =>
    Boolean(obs && normalizeAttendanceStatus(obs?.attendance_status, '') !== '');

  const hasCompletedObservation = (obs) => {
    if (!obs) return false;
    const notes = String(obs?.observation_notes ?? '').trim();
    return Boolean(notes) && !isDefaultAttendanceNote(notes);
  };

  const isStudentOnTarget = (obs) =>
    hasValidAttendance(obs) && hasCompletedObservation(obs);

  const notesLoggedCount = classStudents.filter((s) =>
    isStudentOnTarget(todayObservationByStudent[s.id])
  ).length;
  const needObsCount = classStudents.length - notesLoggedCount;

  const onTargetStudents = useMemo(
    () =>
      filteredStudents.filter((student) =>
        isStudentOnTarget(todayObservationByStudent[student.id])
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filteredStudents, todayObservationByStudent, projectId]
  );

  const attendanceCounts = useMemo(() => {
    let present = 0;
    let excused = 0;
    let sick = 0;
    let absent = 0;
    for (const s of classStudents) {
      const raw = todayObservationByStudent[s.id]?.attendance_status;
      if (!raw) continue;
      const status = normalizeAttendanceStatus(raw, '');
      if (status === 'Hadir') present += 1;
      else if (status === 'Izin') excused += 1;
      else if (status === 'Sakit') sick += 1;
      else if (status === 'Alpha') absent += 1;
    }
    return { present, excused, sick, absent };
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
    const cleanedObjectives = obsLearningObjectives
      .map((item) => String(item || '').trim())
      .filter(Boolean);
    const payload = {
      project_id: projectId,
      student_id: observeStudent.id,
      observation_date: activeMeeting?.session_date || todayStr,
      session_number: activeSessionNumber,
      meeting_label:
        activeMeeting?.meeting_label || `Pertemuan ${activeSessionNumber}`,
      session_date: activeMeeting?.session_date || todayStr,
      mission_name: missionName,
      attendance_status: normalizeAttendanceStatus(attendanceStatus),
      learning_objectives: cleanedObjectives,
      observation_notes: observationNotes.trim(),
      gdrive_photo_url: gdriveUrl.trim(),
      is_published_to_parent: true,
    };

    try {
      let savedRecord = null;
      if (!isPreview && !String(observeStudent.id).startsWith('local-')) {
        const existingId =
          existingToday?.id && !String(existingToday.id).startsWith('local-')
            ? existingToday.id
            : null;
        const { data, error } = await saveObservationWithRetry({
          existingId,
          payload,
        });
        if (error) {
          setObsError(formatObservationSaveError(error));
          return;
        }
        savedRecord = data;
      }

      if (!savedRecord) {
        savedRecord = {
          ...payload,
          id: existingToday?.id || `local-obs-${Date.now()}`,
          updated_at: new Date().toISOString(),
        };
      }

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
      onObservationSaved?.(savedRecord);
      setObserveStudent(null);
    } catch (err) {
      setObsError(err?.message || 'Terjadi kesalahan saat menyimpan observasi.');
    } finally {
      setSavingObs(false);
    }
  };

  // Tambah Anak (Akun Orang Tua Opsional) + Mapping parent_student bila email diisi
  const handleAddChildAndParent = async (e) => {
    e.preventDefault();
    setAddChildError('');

    const formattedChildName = toTitleCase(childName);
    const formattedParentName = toTitleCase(parentName);
    const cleanEmail = parentEmail.trim().toLowerCase();
    const trimmedPassword = parentPassword.trim();
    const wantsParentAccount = Boolean(
      cleanEmail || formattedParentName || trimmedPassword
    );

    if (!formattedChildName) {
      setAddChildError(
        isEn ? 'Child full name is required.' : 'Nama lengkap anak wajib diisi.'
      );
      return;
    }

    if (wantsParentAccount && !cleanEmail) {
      setAddChildError(
        isEn
          ? 'Please enter the parent email to link/create a parent account, or leave all parent fields blank.'
          : 'Masukkan email orang tua untuk menghubungkan/membuat akun, atau kosongkan seluruh bagian data orang tua.'
      );
      return;
    }

    if (cleanEmail) {
      const emailCheck = validateEmail(cleanEmail, isEn);
      if (!emailCheck.valid) {
        setAddChildError(emailCheck.error);
        return;
      }
    }

    if (trimmedPassword && trimmedPassword.length < 6) {
      setAddChildError(
        isEn
          ? 'Parent password must be at least 6 characters if provided.'
          : 'Password awal orang tua minimal 6 karakter jika diisi.'
      );
      return;
    }

    const effectiveParentName =
      formattedParentName ||
      (isEn ? `Parent of ${formattedChildName}` : `Wali ${formattedChildName}`);

    const chosenClass =
      classes.find((c) => c.id === selectedClassId) ||
      (selectedClass !== 'ALL' ? selectedClassObj : null);
    if (classes.length > 0 && !chosenClass) {
      setAddChildError(
        isEn
          ? 'Please select a class first.'
          : 'Silakan pilih kelas terlebih dahulu.'
      );
      return;
    }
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
        if (cleanEmail) {
          onAccountAdded?.({
            id: `local-acc-${Date.now()}`,
            project_id: projectId,
            full_name: effectiveParentName,
            email: cleanEmail,
            password: trimmedPassword,
            role: 'PARENT',
            assigned_class_id: finalClassId,
            assigned_class_name: finalClassName,
          });
        }
        onStudentAdded(localStu);
        setChildName('');
        setParentName('');
        setParentEmail('');
        setParentPassword('');
        setShowAddChild(false);
        return;
      }

      // 1. Jika email orang tua diisi, buat/hubungkan akun Parent (Auth jika password diisi)
      let parentAccount = null;
      let parentAuthUserId = null;

      if (cleanEmail) {
        if (trimmedPassword) {
          const { data: authData, error: authError } =
            await supabaseAuthCreator.auth.signUp({
              email: cleanEmail,
              password: trimmedPassword,
              options: {
                data: {
                  full_name: effectiveParentName,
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
              full_name: effectiveParentName,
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
      }

      // 2. Simpan data Anak ke tabel students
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

      // 3. Buat relasi di tabel parent_student bila akun orang tua tersedia
      if (parentAccount) {
        await supabase.from('parent_student').insert({
          project_id: projectId,
          parent_account_id: parentAccount.id,
          parent_auth_user_id: parentAccount.auth_user_id || parentAuthUserId,
          student_id: createdStudent.id,
        });
      }

      if (createdStudent) {
        enrollStudentsInSemester([createdStudent.id], activeSemester);
        onStudentAdded?.(createdStudent);
      }
      setChildName('');
      setParentName('');
      setParentEmail('');
      setParentPassword('');
      setShowAddChild(false);
    } catch (err) {
      setAddChildError(
        err.message ||
          (isEn
            ? 'Failed to save student data.'
            : 'Gagal menyimpan data anak.')
      );
    } finally {
      setAddingChild(false);
    }
  };

  const handleDeleteChild = async (studentId) => {
    const otherSem = activeSemester === 1 ? 2 : 1;
    const existsInOtherSem = isStudentInSemester(studentId, otherSem);

    if (existsInOtherSem) {
      // Hapus aman berbasis semester: keluarkan hanya dari activeSemester & hapus observasi activeSemester saja
      unenrollStudentFromSemester(studentId, activeSemester);
      const semObsForStudent = semesterObservations.filter(
        (o) => o.student_id === studentId
      );
      const dbObsIds = semObsForStudent
        .map((o) => o.id)
        .filter((id) => id && !String(id).startsWith('local-'));
      if (!isPreview && dbObsIds.length > 0) {
        await supabase
          .from('student_observations')
          .delete()
          .in('id', dbObsIds);
      }
      onObservationsDeleted?.(semObsForStudent.map((o) => o.id));
      return;
    }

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
            absent={attendanceCounts.absent}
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

      {/* Pemilih Pertemuan (Berbasis Pertemuan / Tersimpan Permanen) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-600 shrink-0" />
            <span className="text-xs font-bold text-slate-800">
              {t('meetingSelectorLabel')}:
            </span>
          </div>
          <select
            value={activeSessionNumber}
            onChange={(e) => {
              setActiveSessionNumber(Number(e.target.value));
              setInlineNotes({});
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-none"
          >
            {meetingsList.map((m) => (
              <option key={m.session_number} value={m.session_number}>
                {m.meeting_label}
                {m.session_date ? ` • ${m.session_date}` : ''}
                {m.topic ? ` (${m.topic})` : ''}
              </option>
            ))}
          </select>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
            <CheckCircle2 className="w-3 h-3" />
            {t('meetingSavedBadge')} ({Object.keys(todayObservationByStudent).length}/{classStudents.length})
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            const nextNum =
              meetingsList.reduce(
                (max, m) => Math.max(max, Number(m.session_number) || 0),
                0
              ) + 1;
            setNewMeetingLabel(
              isEn ? `Meeting ${nextNum}` : `Pertemuan ${nextNum}`
            );
            setNewMeetingDate(todayStr);
            setNewMeetingTopic('');
            setNewMeetingManualMode(false);
            setShowNewMeetingModal(true);
          }}
          className="btn-tactile inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          {t('newMeetingBtn').replace(/^\+\s*/, '')}
        </button>
      </div>

      {/* Mode Switcher & Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'ATTENDANCE', label: t('modeAttendance') },
            { key: 'OBSERVATION', label: t('modeObservation') },
            {
              key: 'TARGET',
              label:
                onTargetStudents.length > 0
                  ? `${t('modeOnTarget')} (${onTargetStudents.length})`
                  : t('modeOnTarget'),
            },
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

          {carryOverCandidates.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setEnrollSelectedIds(carryOverCandidates.map((s) => s.id));
                setShowEnrollModal(true);
              }}
              className="btn-tactile inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition shrink-0"
            >
              <Users className="w-3.5 h-3.5" />
              {t('enrollFromPrevSemBtn')} ({carryOverCandidates.length})
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setAddChildError('');
              if (selectedClassObj?.id) {
                setSelectedClassId(selectedClassObj.id);
              } else if (classes.length > 0 && !selectedClassId) {
                setSelectedClassId(classes[0].id);
              }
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
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  {t('modeAttendance')} — {activeMeeting?.meeting_label || (isEn ? `Meeting ${activeSessionNumber}` : `Pertemuan ${activeSessionNumber}`)} ({activeMeeting?.session_date || todayStr})
                </h3>
                {activeMeeting?.topic && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 border border-violet-200 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700">
                    <BookOpen className="w-3 h-3" />
                    {activeMeeting.topic}
                  </span>
                )}
              </div>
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
              const isLocked = hasValidAttendance(obs);
              const currentNote =
                inlineNotes[student.id] ?? obs?.observation_notes ?? '';
              return (
                <div
                  key={student.id}
                  className="px-5 py-3.5 space-y-2.5 hover:bg-slate-50/60 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
                        const active =
                          normalizeAttendanceStatus(currentStatus, '') === st;
                        const saving = quickSavingId === `${student.id}-${st}`;
                        const colorMap = {
                          Hadir: active
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : isLocked
                              ? 'bg-slate-50 text-slate-400 border-slate-200 opacity-60 cursor-not-allowed'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
                          Sakit: active
                            ? 'bg-sky-600 text-white border-sky-600'
                            : isLocked
                              ? 'bg-slate-50 text-slate-400 border-slate-200 opacity-60 cursor-not-allowed'
                              : 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100',
                          Izin: active
                            ? 'bg-amber-500 text-white border-amber-500'
                            : isLocked
                              ? 'bg-slate-50 text-slate-400 border-slate-200 opacity-60 cursor-not-allowed'
                              : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100',
                          Alpha: active
                            ? 'bg-rose-600 text-white border-rose-600'
                            : isLocked
                              ? 'bg-slate-50 text-slate-400 border-slate-200 opacity-60 cursor-not-allowed'
                              : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100',
                        };
                        return (
                          <button
                            key={st}
                            type="button"
                            disabled={Boolean(quickSavingId) || isLocked}
                            onClick={() => handleQuickAttendance(student, st)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all inline-flex items-center gap-1 ${
                              isLocked ? '' : 'btn-tactile'
                            } ${colorMap[st]}`}
                          >
                            {saving && <Loader2 className="w-3 h-3 animate-spin" />}
                            {statusLabel(st)}
                          </button>
                        );
                      })}
                      {isLocked && (
                        <>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3 h-3" />
                            {t('recordedBadge')}
                          </span>
                          <button
                            type="button"
                            onClick={() => openObserveModal(student)}
                            className="btn-tactile inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            {t('changeStatusBtn')}
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {currentStatus && (
                    <div className="pl-12">
                      <div
                        title={t('lockedAttendanceNoteLabel')}
                        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/90 px-3 py-1.5 text-xs text-slate-600 select-none"
                      >
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="leading-relaxed">
                          {getLockedAttendanceSummary(
                            currentStatus,
                            student.student_name,
                            obs?.mission_name || activeMeeting?.topic,
                            isEn
                          )}
                        </span>
                      </div>
                    </div>
                  )}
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
            const hasNotes = hasCompletedObservation(obs);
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
                    {isStudentOnTarget(obs) ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        {t('onTrackBadge')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700 shrink-0">
                        <Clock className="w-3 h-3" />
                        {t('needObservationStat')}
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
                  {schoolSlug && (
                    <button
                      type="button"
                      onClick={() => handleCopyReportLink(student.id)}
                      title={
                        copiedStudentLinkId === student.id
                          ? t('reportLinkCopied')
                          : t('copyReportLinkBtn')
                      }
                      className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors ${
                        copiedStudentLinkId === student.id
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Link2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden xl:inline">
                        {copiedStudentLinkId === student.id
                          ? t('reportLinkCopied')
                          : t('copyReportLinkBtn')}
                      </span>
                    </button>
                  )}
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
        /* MODE 3: SESUAI TARGET (Hanya siswa yang SUDAH diabsen DAN SUDAH diobservasi pada pertemuan aktif) */
        onTargetStudents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-1.5">
            <p className="text-sm font-semibold text-slate-700">
              {t('noOnTargetStudents')}
            </p>
            <p className="text-xs text-slate-400">
              {isEn
                ? 'Students will appear here after both attendance and observation notes/objectives are saved.'
                : 'Siswa akan muncul di sini setelah absensi dan catatan/tujuan observasinya tersimpan.'}
            </p>
          </div>
        ) : (
        <div className="stagger-children grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {onTargetStudents.map((student) => {
            const obs = todayObservationByStudent[student.id];
            const attStatus = obs?.attendance_status;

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
                    <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold shrink-0 bg-emerald-50 border-emerald-200 text-emerald-700">
                      <CheckCircle2 className="w-3 h-3" />
                      {t('onTrackBadge')}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-semibold border border-indigo-100">
                        {obs?.mission_name || 'Misi 1'}
                      </span>
                      {attStatus && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                          {statusLabel(attStatus)}
                        </span>
                      )}
                      {obs?.is_published_to_parent && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold border border-emerald-100">
                          {isEn ? 'Published' : 'Tampil di Ortu'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2 min-h-[32px]">
                      {obs?.observation_notes || t('noNotesYet')}
                    </p>
                  </div>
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
        )
      )}

      {/* Modal Buat Pertemuan Baru */}
      {showNewMeetingModal && (
        <div
          onClick={() => setShowNewMeetingModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateNewMeeting}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {t('createMeetingTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setShowNewMeetingModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('meetingSelectorLabel')}
              </label>
              <input
                type="text"
                required
                value={newMeetingLabel}
                onChange={(e) => setNewMeetingLabel(e.target.value)}
                placeholder="Contoh: Pertemuan 2"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('meetingDateLabel')}
              </label>
              <input
                type="date"
                value={newMeetingDate}
                onChange={(e) => setNewMeetingDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('meetingTopicLabel')}
              </label>
              <select
                value={newMeetingManualMode ? '__MANUAL__' : newMeetingTopic}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__MANUAL__') {
                    setNewMeetingManualMode(true);
                    setNewMeetingTopic('');
                  } else {
                    setNewMeetingManualMode(false);
                    setNewMeetingTopic(val);
                  }
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="">{t('selectCurriculumMissionPlaceholder')}</option>
                {meetingMissionOptions.map((opt) => (
                  <option key={opt.id} value={opt.value}>
                    {opt.display}
                  </option>
                ))}
                {meetingMissionOptions.length === 0 && (
                  <option value="__MANUAL__">{t('manualMissionOption')}</option>
                )}
              </select>
              {newMeetingManualMode && meetingMissionOptions.length === 0 && (
                <input
                  type="text"
                  value={newMeetingTopic}
                  onChange={(e) => setNewMeetingTopic(e.target.value)}
                  placeholder={t('manualMissionPlaceholder')}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewMeetingModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: themeColor }}
              >
                {t('createMeetingConfirm')}
              </button>
            </div>
          </form>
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
            className="w-full max-w-lg max-h-[90dvh] rounded-2xl bg-white shadow-xl flex flex-col overflow-hidden"
          >
            {/* Header Modal (Selalu menempel di atas) */}
            <div className="shrink-0 flex items-center justify-between border-b border-slate-100 px-5 py-3.5 bg-white">
              <div className="min-w-0 pr-2">
                <h3 className="text-base font-bold text-slate-900 truncate">
                  {t('tabObservation')}: {observeStudent.student_name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {observeStudent.class_name} • {isEn ? 'Date' : 'Tanggal'}:{' '}
                  {activeMeeting?.session_date || todayStr}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setObserveStudent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Area Form (Dapat di-scroll secara independen) */}
            <div className="flex-1 overflow-y-auto min-h-0 px-5 py-4 space-y-3">
              {obsError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{obsError}</span>
                </div>
              )}

              {/* Langkah 1: Absensi Siswa */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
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
                      onClick={() => {
                        setAttendanceStatus(st);
                      }}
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
              <div className="pt-1">
                <p className="text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-slate-400" />
                  {t('lockedAttendanceNoteLabel')}
                </p>
                <div className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-xs text-slate-600 select-none">
                  {getLockedAttendanceSummary(
                    attendanceStatus,
                    observeStudent.student_name,
                    missionName || activeMeeting?.topic,
                    isEn
                  )}
                </div>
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

            {/* Bagian Learning Objective (Admin, Tutor & Astor dapat menambah/edit/hapus) */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-800">
                  {t('obsLearningObjectiveLabel')}
                </label>
                <div className="flex items-center gap-1.5">
                  {selectedMissionBuiltInObjectives.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setObsLearningObjectives([...selectedMissionBuiltInObjectives])
                      }
                      className="btn-tactile rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-700 hover:bg-violet-100"
                    >
                      {t('loadFromMissionBtn')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setObsLearningObjectives((prev) => [...prev, ''])
                    }
                    className="btn-tactile rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    {t('addObjectiveBtn')}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {obsLearningObjectives.map((objText, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-400 w-4 text-right shrink-0">
                      {idx + 1}.
                    </span>
                    <input
                      type="text"
                      value={objText}
                      onChange={(e) =>
                        setObsLearningObjectives((prev) =>
                          prev.map((item, i) =>
                            i === idx ? e.target.value : item
                          )
                        )
                      }
                      placeholder={t('obsLearningObjectivePlaceholder')}
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                    />
                    {obsLearningObjectives.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setObsLearningObjectives((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        title={t('delete')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-500">
                {t('obsLearningObjectiveHint')}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {isEn
                  ? 'Observation Journal Notes'
                  : 'Catatan Jurnal Observasi'}
              </label>
              <textarea
                rows={3}
                value={observationNotes}
                onChange={(e) => setObservationNotes(e.target.value)}
                placeholder={
                  isEn
                    ? 'Note student engagement, creativity, and achievements...'
                    : 'Catat keterlibatan, kreativitas, dan pencapaian siswa...'
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  {isEn
                    ? 'Google Drive Documentation Link'
                    : 'Tautan Dokumentasi Google Drive'}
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
            </div>

            {/* Footer Modal (Selalu terlihat di bawah) */}
            <div className="shrink-0 flex justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setObserveStudent(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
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

      {/* Modal Add Child (Akun Orang Tua Opsional) */}
      {showAddChild && (
        <div
          onClick={() => setShowAddChild(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAddChildAndParent}
            className="w-full max-w-lg max-h-[90dvh] flex flex-col overflow-hidden rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="shrink-0 flex items-center justify-between border-b border-slate-100 pb-3">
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

            <div className="flex-1 overflow-y-auto min-h-0 pr-1 py-4 space-y-4">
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

              {/* Seksi Opsional Data Orang Tua */}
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
                    {t('parentNameLabel')}{' '}
                    <span className="font-normal text-slate-400">
                      ({isEn ? 'Optional' : 'Opsional'})
                    </span>
                  </label>
                  <input
                    type="text"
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
                      {t('parentEmailLabel')}{' '}
                      <span className="font-normal text-slate-400">
                        ({isEn ? 'Optional' : 'Opsional'})
                      </span>
                    </label>
                    <input
                      type="email"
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
            </div>

            <div className="shrink-0 flex justify-end gap-2 border-t border-slate-100 pt-3">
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

      {/* Modal Carry-Over / Lanjutkan Siswa ke Semester Aktif */}
      {showEnrollModal && (
        <div
          onClick={() => setShowEnrollModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[85dvh] rounded-2xl bg-white shadow-xl flex flex-col overflow-hidden"
          >
            <div className="shrink-0 flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {t('enrollModalTitle')}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeSemester === 1 ? t('semester1') : t('semester2')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEnrollModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto min-h-0 px-5 py-4 space-y-3">
              <p className="text-xs text-slate-600 leading-relaxed">
                {t('enrollModalDesc')}
              </p>

              <div className="flex items-center justify-between text-xs pb-1 border-b border-slate-100">
                <button
                  type="button"
                  onClick={() =>
                    setEnrollSelectedIds(
                      enrollSelectedIds.length === carryOverCandidates.length
                        ? []
                        : carryOverCandidates.map((s) => s.id)
                    )
                  }
                  className="font-semibold text-indigo-600 hover:underline"
                >
                  {enrollSelectedIds.length === carryOverCandidates.length
                    ? isEn
                      ? 'Unselect All'
                      : 'Batal Pilih Semua'
                    : isEn
                      ? 'Select All'
                      : 'Pilih Semua'}
                </button>
                <span className="text-slate-400">
                  {enrollSelectedIds.length}/{carryOverCandidates.length}
                </span>
              </div>

              <div className="space-y-2">
                {carryOverCandidates.map((stu) => {
                  const checked = enrollSelectedIds.includes(stu.id);
                  return (
                    <label
                      key={stu.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 cursor-pointer transition ${
                        checked
                          ? 'border-indigo-200 bg-indigo-50/60'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setEnrollSelectedIds((prev) =>
                              prev.includes(stu.id)
                                ? prev.filter((id) => id !== stu.id)
                                : [...prev, stu.id]
                            )
                          }
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {stu.student_name}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {stu.class_name}
                          </p>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="shrink-0 flex justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setShowEnrollModal(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                disabled={enrollSelectedIds.length === 0}
                onClick={() => {
                  enrollStudentsInSemester(enrollSelectedIds, activeSemester);
                  setShowEnrollModal(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                style={{ backgroundColor: themeColor }}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {t('enrollConfirmBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
