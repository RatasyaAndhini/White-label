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
