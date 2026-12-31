import { getObservationDateString } from './date';

export function normalizeSemesterLabel(raw) {
  const val = String(raw || '').trim().toLowerCase();
  if (!val) return '';
  if (val.includes('1') || val.includes('ganjil') || val.includes('odd')) {
    return 'Semester 1';
  }
  if (val.includes('2') || val.includes('genap') || val.includes('even')) {
    return 'Semester 2';
  }
  return '';
}

export function formatMissionLabel(m) {
  if (!m) return '';
  const num = String(m.mission_number || '').trim();
  const title = String(m.title || '').trim();
  if (num && title) return `${num}: ${title}`;
  return title || num || 'Misi';
}

export function getMissionsForStudent(missions = [], classes = [], student) {
  if (!student) return missions;
  const matchedClass = classes.find(
    (c) =>
      (student.class_id && String(c.id) === String(student.class_id)) ||
      c.class_name === student.class_name
  );
  const classId = matchedClass?.id || student.class_id;
  if (classId) {
    const classMissions = missions.filter(
      (m) => String(m.class_id || '') === String(classId)
    );
    if (classMissions.length > 0) return classMissions;
  }
  const globalMissions = missions.filter((m) => !m.class_id);
  return globalMissions.length > 0 ? globalMissions : missions;
}

export function findObservationForMission(observations = [], studentId, mission) {
  if (!studentId || !mission) return null;
  const fullLabel = formatMissionLabel(mission).toLowerCase();
  const num = String(mission.mission_number || '').trim().toLowerCase();
  const title = String(mission.title || '').trim().toLowerCase();

  const studentObs = observations
    .filter((o) => o.student_id === studentId)
    .sort(
      (a, b) =>
        new Date(b.updated_at || b.observation_date || 0).getTime() -
        new Date(a.updated_at || a.observation_date || 0).getTime()
    );

  return (
    studentObs.find((o) => {
      const mName = String(o.mission_name || '').trim().toLowerCase();
      if (!mName) return false;
      if (mName === fullLabel) return true;
      if (title && mName.includes(title)) return true;
      if (num && (mName === num || mName.startsWith(`${num}:`) || mName.startsWith(`${num} `))) {
        return true;
      }
      return false;
    }) || null
  );
}

export function getSemesterFromDateStr(dateStr) {
  const parts = String(dateStr || '').split('-');
  const month = Number(parts[1]);
  if (!month || Number.isNaN(month)) return 1;
  // Juli–Desember => Semester 1, Januari–Juni => Semester 2
  return month >= 7 ? 1 : 2;
}

export function resolveObservationSemesterNumber(obs, missions = []) {
  if (!obs) return 1;
  if (obs.project_id && obs.id) {
    try {
      const savedSem = localStorage.getItem(
        `obs_sem_${obs.project_id}_${obs.id}`
      );
      const norm = normalizeSemesterLabel(savedSem);
      if (norm === 'Semester 1') return 1;
      if (norm === 'Semester 2') return 2;
    } catch {
      // ignore storage errors
    }
  }
  const mName = String(obs.mission_name || '').trim().toLowerCase();
  if (mName && missions.length > 0) {
    const matched = missions.find((m) => {
      const full = formatMissionLabel(m).toLowerCase();
      const title = String(m.title || '').trim().toLowerCase();
      const num = String(m.mission_number || '').trim().toLowerCase();
      return (
        mName === full ||
        (title && mName.includes(title)) ||
        (num && (mName === num || mName.startsWith(`${num}:`)))
      );
    });
    const normMission = normalizeSemesterLabel(matched?.semester);
    if (normMission === 'Semester 1') return 1;
    if (normMission === 'Semester 2') return 2;
  }
  if (mName.includes('semester 1') || mName.includes('ganjil')) return 1;
  if (mName.includes('semester 2') || mName.includes('genap')) return 2;
  return getSemesterFromDateStr(getObservationDateString(obs));
}
