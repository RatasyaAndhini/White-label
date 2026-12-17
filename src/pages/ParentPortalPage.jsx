import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  BookCheck,
  BookOpen,
  CalendarCheck2,
  CalendarRange,
  CheckCircle2,
  Download,
  ExternalLink,
  FolderOpen,
  Globe,
  Home,
  Loader2,
  LogOut,
  MessageSquare,
  Send,
  Sparkles,
  Trees,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { isInfoCalendarEnabled } from '../constants/features';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import SemesterAttendanceDonut from '../components/SemesterAttendanceDonut';
import SchoolLogo from '../components/SchoolLogo';
import AttendanceDonutChart from '../components/AttendanceDonutChart';
import LearningGardenVisual from '../components/portal/LearningGardenVisual';
import PortalLearningJournalTab from '../components/portal/PortalLearningJournalTab';
import PortalInfoCalendarTab from '../components/portal/PortalInfoCalendarTab';

function parseMissionNumber(missionName = 'Misi 1') {
  const match = String(missionName).match(/\d+/);
  return match ? Number(match[0]) : 1;
}

export default function ParentPortalPage({
  embeddedProject = null,
  embeddedSession = null,
  onEmbeddedLogout,
}) {
  const { slug, projectId } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading, signOut } = useAuth();
  const { lang, toggleLanguage, t } = useLanguage();

  const [project, setProject] = useState(embeddedProject);
  const [students, setStudents] = useState([]);
  const [observations, setObservations] = useState([]);
  const [journals, setJournals] = useState([]);
  const [dailySessions, setDailySessions] = useState([]);
  const [dailyRecords, setDailyRecords] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [curriculumMissions, setCurriculumMissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('portfolio');
  const [selectedStudentId, setSelectedStudentId] = useState('');

  const [messageText, setMessageText] = useState('');
  const [messageSent, setMessageSent] = useState(false);

  useEffect(() => {
    const activeUserId = embeddedSession?.auth_user_id || user?.id;
    const activeAccountId = embeddedSession?.id;
    if (!embeddedSession && (authLoading || !user)) return;

    let mounted = true;
    const loadPortal = async () => {
      setLoading(true);
      setError('');

      let projectData = embeddedProject;
      if (!projectData) {
        let query = supabase.from('school_projects').select('*');
        if (slug) query = query.eq('slug', slug);
        else if (projectId) query = query.eq('id', projectId);

        const { data, error: projError } = await query.single();
        if (!mounted) return;
        if (projError || !data) {
          setError('Portal Orang Tua tidak ditemukan.');
          setLoading(false);
          return;
        }
        projectData = data;
      }

      if (projectData.enabled_features?.parent_portal === false) {
        setError('Modul Parent Portal belum diaktifkan oleh admin sekolah.');
        setLoading(false);
        return;
      }

      // Cari relasi anak milik orang tua ini di parent_student
      let linkedStudentIds = [];
      if (activeAccountId) {
        const { data: links } = await supabase
          .from('parent_student')
          .select('student_id')
          .eq('project_id', projectData.id)
          .eq('parent_account_id', activeAccountId);
        linkedStudentIds = (links || []).map((l) => l.student_id);
      } else if (activeUserId) {
        const { data: links } = await supabase
          .from('parent_student')
          .select('student_id')
          .eq('project_id', projectData.id)
          .eq('parent_auth_user_id', activeUserId);
        linkedStudentIds = (links || []).map((l) => l.student_id);
      }

      let studentsData = [];
      let obsData = [];
      let journalsData = [];
      let dailyRecordsData = [];

      const [sessRes, annRes, calRes, missionsRes] = await Promise.all([
        supabase
          .from('daily_attendance_sessions')
          .select('*')
          .eq('project_id', projectData.id)
          .order('session_date', { ascending: false }),
        supabase
          .from('school_announcements')
          .select('*')
          .eq('project_id', projectData.id)
          .order('published_at', { ascending: false }),
        supabase
          .from('academic_calendar_events')
          .select('*')
          .eq('project_id', projectData.id)
          .order('event_date', { ascending: true }),
        supabase
          .from('curriculum_missions')
          .select('*')
          .eq('project_id', projectData.id)
          .order('created_at', { ascending: true }),
      ]);

      if (linkedStudentIds.length > 0) {
        const [stuRes, obsRes, jRes, dRecRes] = await Promise.all([
          supabase
            .from('students')
            .select('*')
            .eq('project_id', projectData.id)
            .in('id', linkedStudentIds)
            .order('student_name', { ascending: true }),
          supabase
            .from('student_observations')
            .select('*')
            .eq('project_id', projectData.id)
            .in('student_id', linkedStudentIds)
            .eq('is_published_to_parent', true)
            .order('updated_at', { ascending: false }),
          supabase
            .from('learning_journals')
            .select('*')
            .eq('project_id', projectData.id)
            .in('student_id', linkedStudentIds),
          supabase
            .from('daily_attendance_records')
            .select('*')
            .eq('project_id', projectData.id)
            .in('student_id', linkedStudentIds)
            .order('attendance_date', { ascending: false }),
        ]);
        studentsData = stuRes.data || [];
        obsData = obsRes.data || [];
        journalsData = jRes.data || [];
        dailyRecordsData = dRecRes.data || [];
      }

      if (!mounted) return;
      setProject(projectData);
      setStudents(studentsData);
      setObservations(obsData);
      setJournals(journalsData);
      setDailySessions(sessRes.data || []);
      setDailyRecords(dailyRecordsData);
      setAnnouncements(annRes.data || []);
      setCalendarEvents(calRes.data || []);
      setCurriculumMissions(missionsRes.data || []);
      if (studentsData.length > 0) {
        setSelectedStudentId(studentsData[0].id);
      }
      setLoading(false);
    };

    loadPortal();
    return () => {
      mounted = false;
    };
  }, [slug, projectId, user, authLoading, embeddedProject, embeddedSession]);

  const activeStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || students[0] || null,
    [students, selectedStudentId]
  );

  const childObservations = useMemo(() => {
    if (!activeStudent) return [];
    return observations.filter((o) => o.student_id === activeStudent.id);
  }, [observations, activeStudent]);

  const latestObs = childObservations[0] || null;
  const completedMissions = latestObs
    ? parseMissionNumber(latestObs.mission_name)
    : 1;

  const attendanceCounts = useMemo(() => {
    if (childObservations.length === 0) {
      return { present: 1, excused: 0, sick: 0 };
    }
    let present = 0;
    let excused = 0;
    let sick = 0;
    for (const o of childObservations) {
      if (o.attendance_status === 'Hadir') present += 1;
      else if (o.attendance_status === 'Izin') excused += 1;
      else if (o.attendance_status === 'Sakit') sick += 1;
    }
    return { present, excused, sick };
  }, [childObservations]);

  // Wajib login: jika tidak ada embeddedSession maupun user, redirect ke /s/:slug
  if (!embeddedSession && !authLoading && !user) {
    if (slug) {
      return <Navigate to={`/s/${slug}`} replace />;
    }
    return <Navigate to="/login" replace />;
  }

  const handleLogout = async () => {
    if (onEmbeddedLogout) {
      await onEmbeddedLogout();
      return;
    }
    await signOut();
    if (slug) {
      navigate(`/p/${slug}/login`, { replace: true });
    } else {
      navigate('/login', { replace: true });
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!messageText.trim()) return;
    setMessageSent(true);
    setMessageText('');
    setTimeout(() => setMessageSent(false), 3500);
  };

  if ((!embeddedSession && authLoading) || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
          <p className="text-sm text-slate-500">Memuat Parent Portal...</p>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900">
            Parent Portal Tidak Tersedia
          </h1>
          <p className="text-sm text-slate-500">{error}</p>
          <Link
            to="/login"
            className="inline-block mt-2 text-xs font-semibold text-indigo-600 hover:underline"
          >
            Kembali ke Halaman Login
          </Link>
        </div>
      </div>
    );
  }

  const themeColor = project.theme_color || '#4f46e5';
  const childInitials = (activeStudent?.student_name || 'A')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  const skillProgress = [
    {
      label: '1. Introduction & Trying',
      pct: Math.min(100, 55 + completedMissions * 8),
    },
    {
      label: '2. Exploring & Building',
      pct: Math.min(100, 40 + completedMissions * 7),
    },
    {
      label: '3. Collaborating & Completing',
      pct: Math.min(100, 30 + completedMissions * 6),
    },
  ];

  const gdriveHighlights = childObservations.filter((o) =>
    Boolean(o.gdrive_photo_url?.trim())
  );

  // Hitung Status Absensi Hari Ini & Rekap 1 Semester dari daily_attendance_records
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')}`;

  const childDailyRecords = dailyRecords.filter(
    (r) => r.student_id === activeStudent?.id
  );
  const todayRecord =
    childDailyRecords.find((r) => r.attendance_date === todayStr) || null;
  const todaySession = todayRecord
    ? dailySessions.find((s) => s.id === todayRecord.session_id)
    : dailySessions.find(
        (s) =>
          s.class_name === activeStudent?.class_name &&
          s.session_date === todayStr
      );

  const semesterRecap = { Hadir: 0, Sakit: 0, Izin: 0, Alpha: 0 };
  for (const r of childDailyRecords) {
    if (semesterRecap[r.status] !== undefined) {
      semesterRecap[r.status] += 1;
    }
  }
  const absenceHistory = childDailyRecords.filter(
    (r) => r.status !== 'Hadir'
  );

  const todayStatusBadge = (() => {
    if (!todayRecord) {
      return {
        label: 'Belum diabsen hari ini',
        cls: 'bg-slate-100 text-slate-600 border-slate-200',
      };
    }
    if (todayRecord.status === 'Hadir') {
      return {
        label: 'Status Hari Ini: Hadir',
        cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    }
    if (todayRecord.status === 'Izin') {
      return {
        label: 'Status Hari Ini: Izin',
        cls: 'bg-amber-50 text-amber-700 border-amber-200',
      };
    }
    if (todayRecord.status === 'Sakit') {
      return {
        label: 'Status Hari Ini: Sakit',
        cls: 'bg-sky-50 text-sky-700 border-sky-200',
      };
    }
    return {
      label: 'Status Hari Ini: Alpha',
      cls: 'bg-rose-50 text-rose-700 border-rose-200',
    };
  })();

  const showInfoCalendarTab = isInfoCalendarEnabled(project.enabled_features);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header Khusus Parent Portal (Hanya 2 Tab Navigasi + Toggle Bahasa + Tombol Keluar) */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <SchoolLogo
              logoUrl={project.logo_url}
              schoolName={project.school_name}
              themeColor={themeColor}
              size="sm"
            />
            <div className="flex items-center gap-2.5 min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {project.school_name}
              </h1>
              <span className="hidden sm:inline-flex rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-700 uppercase shrink-0">
                {t('parentPortalBadge')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {students.length > 1 && (
              <select
                value={activeStudent?.id || ''}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.student_name}
                  </option>
                ))}
              </select>
            )}

            <nav className="inline-flex rounded-xl bg-slate-100 p-1 overflow-x-auto max-w-full">
              <button
                type="button"
                onClick={() => setActiveTab('portfolio')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  activeTab === 'portfolio'
                    ? 'text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                style={
                  activeTab === 'portfolio'
                    ? { backgroundColor: themeColor }
                    : undefined
                }
              >
                {t('childPortfolioTab')}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('journal')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  activeTab === 'journal'
                    ? 'text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                style={
                  activeTab === 'journal'
                    ? { backgroundColor: themeColor }
                    : undefined
                }
              >
                {t('learningJournalTab')}
              </button>
              {showInfoCalendarTab && (
                <button
                  type="button"
                  onClick={() => setActiveTab('info_calendar')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                    activeTab === 'info_calendar'
                      ? 'text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  style={
                    activeTab === 'info_calendar'
                      ? { backgroundColor: themeColor }
                      : undefined
                  }
                >
                  <CalendarRange className="w-3.5 h-3.5" />
                  {t('tabInfoCalendar')}
                </button>
              )}
            </nav>

            <button
              type="button"
              onClick={toggleLanguage}
              className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Globe className="w-3.5 h-3.5 text-indigo-600" />
              {lang}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('logout')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7">
        <div key={activeTab} className="animate-fadeInUp">
        {activeTab === 'info_calendar' && showInfoCalendarTab ? (
          <PortalInfoCalendarTab
            projectId={project.id}
            themeColor={themeColor}
            announcements={announcements}
            events={calendarEvents}
            canEdit={false}
          />
        ) : !activeStudent ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <BookCheck className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h2 className="text-base font-semibold text-slate-900">
              Belum ada data anak yang terhubung dengan akun ini
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Hubungi Admin {project.school_name} untuk menghubungkan akun Anda dengan data siswa.
            </p>
          </div>
        ) : activeTab === 'journal' ? (
          <PortalLearningJournalTab
            projectId={project.id}
            schoolName={project.school_name}
            logoUrl={project.logo_url}
            themeColor={themeColor}
            students={students}
            observations={observations}
            missions={curriculumMissions}
            attendanceRecords={dailyRecords}
            journals={journals}
            selectedStudentId={activeStudent.id}
            hideStudentSelector
          />
        ) : (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  className="w-14 h-14 rounded-2xl text-white font-bold text-xl flex items-center justify-center shadow-sm shrink-0"
                  style={{ backgroundColor: themeColor }}
                >
                  {childInitials}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold text-slate-900">
                      {activeStudent.student_name}
                    </h2>
                    <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                      {t('childPortfolioTab')}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 mt-0.5">
                    {activeStudent.class_name} • {project.school_name}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t('downloadPortfolioPdf')}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('journal')}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95 transition"
                  style={{ backgroundColor: themeColor }}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {t('learningJournalTab')}
                </button>
              </div>
            </div>

            <div className="stagger-children grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="card-lift rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">
                  {t('observationNotesCard')}
                </p>
                <p className="mt-1.5 text-2xl font-bold text-slate-900">
                  {childObservations.length}
                </p>
                <p className="mt-1 text-xs text-emerald-600 font-medium">
                  Terverifikasi fasilitator
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">
                  {t('completedMissionsCard')}
                </p>
                <p className="mt-1.5 text-2xl font-bold text-indigo-600">
                  {completedMissions} / 12
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Progres: {latestObs?.mission_name || 'Misi 1'}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">
                  {t('learningEnvCard')}
                </p>
                <p className="mt-1.5 text-lg font-bold text-slate-900 flex items-center gap-1.5">
                  <Trees className="w-5 h-5 text-emerald-600" />
                  Hands-On STEM Lab
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Kolaboratif &amp; Eksploratif
                </p>
              </div>
            </div>

            {/* Kartu Menonjol: Kehadiran & Rekap Semester (Absensi Harian) */}
            {project.enabled_features?.daily_attendance !== false && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0"
                      style={{ backgroundColor: themeColor }}
                    >
                      <CalendarCheck2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Kehadiran &amp; Rekap Semester
                      </h3>
                      <p className="text-xs text-slate-500">
                        Pembaruan absensi harian langsung dari guru kelas
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center rounded-full border px-3.5 py-1 text-xs font-bold shrink-0 ${todayStatusBadge.cls}`}
                  >
                    {todayStatusBadge.label}
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* Info Materi Hari Ini */}
                  <div className="lg:col-span-5 rounded-xl bg-slate-50 border border-slate-100 p-4 space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Materi Hari Ini ({todayStr})
                    </p>
                    <p className="text-sm font-semibold text-slate-900">
                      {todaySession?.material_taught ||
                        'Belum ada materi tercatat untuk hari ini.'}
                    </p>
                    {todayRecord?.note && (
                      <p className="text-xs text-slate-600 pt-1">
                        Catatan guru: {todayRecord.note}
                      </p>
                    )}
                  </div>

                  {/* Rekap Total 1 Semester */}
                  <div className="lg:col-span-7 space-y-3">
                    <div className="stagger-children grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="card-lift rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-center">
                        <p className="text-[11px] font-medium text-emerald-700">
                          {t('statusHadir')}
                        </p>
                        <p className="text-lg font-bold text-emerald-900 mt-0.5">
                          {semesterRecap.Hadir}x
                        </p>
                      </div>
                      <div className="card-lift rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-center">
                        <p className="text-[11px] font-medium text-sky-700">
                          {t('statusSakit')}
                        </p>
                        <p className="text-lg font-bold text-sky-900 mt-0.5">
                          {semesterRecap.Sakit}x
                        </p>
                      </div>
                      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-center">
                        <p className="text-[11px] font-medium text-amber-700">
                          Izin
                        </p>
                        <p className="text-lg font-bold text-amber-900 mt-0.5">
                          {semesterRecap.Izin}x
                        </p>
                      </div>
                      <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-center">
                        <p className="text-[11px] font-medium text-rose-700">
                          Alpha
                        </p>
                        <p className="text-lg font-bold text-rose-900 mt-0.5">
                          {semesterRecap.Alpha}x
                        </p>
                      </div>
                    </div>

                    {absenceHistory.length > 0 && (
                      <div className="rounded-xl border border-slate-200 p-3 space-y-1.5">
                        <p className="text-[11px] font-bold text-slate-600">
                          Riwayat Tanggal Ketidakhadiran:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {absenceHistory.slice(0, 6).map((abs) => (
                            <span
                              key={abs.id}
                              className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700"
                            >
                              {abs.attendance_date} ({abs.status})
                              {abs.note ? ` — ${abs.note}` : ''}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  <h3 className="text-sm font-bold text-slate-900">
                    {t('progressSummaryTitle')}
                  </h3>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {latestObs?.observation_notes ||
                    `${activeStudent.student_name} menunjukkan antusiasme yang baik dalam mengikuti sesi eksplorasi STEM bersama teman-teman di kelas ${activeStudent.class_name}.`}
                </p>
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 text-xs text-slate-600 leading-relaxed">
                  Ananda aktif bertanya, mencoba merangkai purwarupa, serta berlatih menyampaikan ide secara percaya diri di depan kelompok.
                </div>
              </div>

              <div className="lg:col-span-5">
                <LearningGardenVisual
                  completedMissions={completedMissions}
                  themeColor={themeColor}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
                  {t('attendanceSummaryTitle')}
                </h3>
                <AttendanceDonutChart
                  present={attendanceCounts.present}
                  excused={attendanceCounts.excused}
                  sick={attendanceCounts.sick}
                  size={120}
                  label="Sessions"
                />
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
                  {t('skillLadderTitle')}
                </h3>
                <div className="space-y-3.5">
                  {skillProgress.map((sk) => (
                    <div key={sk.label}>
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
                        <span>{sk.label}</span>
                        <span>{sk.pct}%</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="progress-bar-smooth h-full rounded-full"
                          style={{
                            width: `${sk.pct}%`,
                            backgroundColor: themeColor,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-6 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Home className="w-4 h-4 text-amber-600" />
                  {t('weekendExtTitle')}
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed">
                  Ajak ananda membuat jembatan mini dari stik es krim atau kardus bekas di rumah, lalu uji berapa banyak mainan kecil yang bisa ditahan oleh jembatan tersebut!
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-indigo-600" />
                  {t('messageAdminTitle')}
                </h3>
                {messageSent && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-medium text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    Pesan Anda telah terkirim ke tim admin {project.school_name}.
                  </div>
                )}
                <form onSubmit={handleSendMessage} className="space-y-2.5">
                  <textarea
                    rows={3}
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Tulis pertanyaan atau pesan untuk fasilitator / admin sekolah..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:bg-white focus:outline-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95"
                      style={{ backgroundColor: themeColor }}
                    >
                      <Send className="w-3.5 h-3.5" />
                      {t('sendMessageBtn')}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Diagram Lingkaran Persentase Kehadiran (Semester 1 & Semester 2) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <SemesterAttendanceDonut
                observations={childObservations}
                attendanceRecords={dailyRecords}
                missions={curriculumMissions}
                studentId={activeStudent.id}
                size={136}
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-indigo-600" />
                  {t('highlightsTitle')}
                </h3>
                <span className="text-xs text-slate-400">
                  {gdriveHighlights.length} tautan tersedia
                </span>
              </div>

              {gdriveHighlights.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Belum ada tautan dokumentasi Google Drive yang dipublikasikan untuk siswa ini.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {gdriveHighlights.map((obs) => (
                    <a
                      key={obs.id}
                      href={obs.gdrive_photo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-center justify-between gap-3 hover:bg-slate-100 transition"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900">
                          Dokumentasi {obs.mission_name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {obs.gdrive_photo_url}
                        </p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-indigo-600 shrink-0" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        </div>
      </main>
      <footer className="py-4 text-center text-xs text-slate-400 print:hidden">
        Powered by Plego
      </footer>
    </div>
  );
}
