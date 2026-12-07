import { supabase } from '../lib/supabase';

const DUMMY_CLASSES = [
  { class_name: 'Explorer A', description: 'Kelas dasar eksplorasi STEM usia 6-8 tahun' },
  { class_name: 'Explorer B', description: 'Kelas menengah eksperimen mekanika & logika' },
  { class_name: 'Pioneer C', description: 'Kelas lanjutan proyek prototipe & inovasi' },
];

const DUMMY_STUDENTS = [
  { student_name: 'Alya Putri Ramadhani', class_name: 'Explorer A' },
  { student_name: 'Bima Pratama Wijaya', class_name: 'Explorer A' },
  { student_name: 'Citra Kirana Lestari', class_name: 'Explorer B' },
  { student_name: 'Danish Faizul Haq', class_name: 'Explorer B' },
  { student_name: 'Elena Saffira Putri', class_name: 'Pioneer C' },
];

const DUMMY_OBSERVATION_TEMPLATES = [
  {
    mission_name: 'Misi 4',
    attendance_status: 'Hadir',
    observation_notes:
      'Siswa sangat antusias menyelesaikan tantangan logika dasar dan aktif berdiskusi dengan teman sekelompoknya.',
    gdrive_photo_url: 'https://drive.google.com/drive/folders/demo-dokumentasi-alya',
    is_published_to_parent: true,
  },
  {
    mission_name: 'Misi 3',
    attendance_status: 'Hadir',
    observation_notes:
      'Mampu merangkai proyek mini dengan mandiri, perlu sedikit pendampingan saat presentasi hasil.',
    gdrive_photo_url: 'https://drive.google.com/drive/folders/demo-dokumentasi-bima',
    is_published_to_parent: true,
  },
  {
    mission_name: 'Misi 5',
    attendance_status: 'Izin',
    observation_notes:
      'Izin kegiatan keluarga, materi Misi 5 sudah dibagikan untuk dipelajari di rumah.',
    gdrive_photo_url: '',
    is_published_to_parent: false,
  },
  {
    mission_name: 'Misi 2',
    attendance_status: 'Hadir',
    observation_notes: '',
    gdrive_photo_url: '',
    is_published_to_parent: false,
  },
];

export async function seedInitialProjectData(projectId) {
  const classesPayload = DUMMY_CLASSES.map((c) => ({
    project_id: projectId,
    class_name: c.class_name,
    description: c.description,
  }));

  const { data: insertedClasses } = await supabase
    .from('classes')
    .insert(classesPayload)
    .select();

  const classIdByName = {};
  for (const cls of insertedClasses || []) {
    classIdByName[cls.class_name] = cls.id;
  }

  const studentsPayload = DUMMY_STUDENTS.map((student) => ({
    project_id: projectId,
    class_id: classIdByName[student.class_name] || null,
    student_name: student.student_name,
    class_name: student.class_name,
  }));

  const { data: insertedStudents, error: studentError } = await supabase
    .from('students')
    .insert(studentsPayload)
    .select();

  if (studentError || !insertedStudents?.length) {
    return;
  }

  const observationsPayload = insertedStudents
    .slice(0, DUMMY_OBSERVATION_TEMPLATES.length)
    .map((student, index) => ({
      project_id: projectId,
      student_id: student.id,
      ...DUMMY_OBSERVATION_TEMPLATES[index],
    }));

  await supabase.from('student_observations').insert(observationsPayload);
}
