import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Globe,
  LogOut,
  Shield,
} from 'lucide-react';
import { FEATURE_MODULES, isInfoCalendarEnabled } from '../constants/features';
import { useLanguage } from '../context/LanguageContext';
import { getLocalDateString } from '../utils/date';
import FeatureIcon from './FeatureIcon';
import SchoolLogo from './SchoolLogo';
import PortalDashboardTab from './portal/PortalDashboardTab';
import PortalCurriculumTab from './portal/PortalCurriculumTab';
import PortalLessonPlannerTab from './portal/PortalLessonPlannerTab';
import PortalObservationTab from './portal/PortalObservationTab';
import PortalLearningJournalTab from './portal/PortalLearningJournalTab';
import PortalInfoCalendarTab from './portal/PortalInfoCalendarTab';
import PortalManageAccountsTab from './portal/PortalManageAccountsTab';
import ParentPortalPage from '../pages/ParentPortalPage';

const ADMIN_MODULE_KEYS = new Set([
  'dashboard',
  'curriculum',
  'lesson_planner',
  'observation_checklist',
  'learning_journal',
  'info_calendar',
  'manage_accounts',
]);

const TUTOR_MODULE_KEYS = new Set([
  'dashboard',
  'curriculum',
  'lesson_planner',
  'observation_checklist',
  'learning_journal',
  'info_calendar',
]);

function buildInitialDummyData(displayName, slug, displayAdminEmail) {
  const todayStr = getLocalDateString();
  const d1 = new Date();
  d1.setDate(d1.getDate() - 3);
  const prevStr = getLocalDateString(d1);

  const d2 = new Date();
  d2.setDate(d2.getDate() + 2);
  const nextStr = getLocalDateString(d2);

  const d3 = new Date();
  d3.setDate(d3.getDate() + 5);
  const nextWeekStr = getLocalDateString(d3);

  const classes = [
    {
      id: 'local-cls-1',
      project_id: 'preview-project',
      class_name: 'Explorer A',
      description: 'Kelas eksplorasi STEM dasar usia 6–8 tahun.',
    },
    {
      id: 'local-cls-2',
      project_id: 'preview-project',
      class_name: 'Explorer B',
      description: 'Kelas proyek mekanik & sensor usia 8–10 tahun.',
    },
    {
      id: 'local-cls-3',
      project_id: 'preview-project',
      class_name: 'Pioneer C',
      description: 'Kelas inovasi & prototipe robotik lanjutan.',
    },
  ];

  const missions = [
    {
      id: 'local-mis-1',
      project_id: 'preview-project',
      class_id: 'local-cls-1',
      mission_number: 'Misi 1',
      semester: 'Ganjil',
      title: 'Exploring Shapes, Balance & Simple Towers',
      description:
        'Siswa mengenal prinsip keseimbangan dan struktur dasar melalui eksperimen menara balok STEM secara kolaboratif.',
      canva_url: '',
      drive_video_url: '',
    },
    {
      id: 'local-mis-2',
      project_id: 'preview-project',
      class_id: 'local-cls-1',
      mission_number: 'Misi 2',
      semester: 'Genap',
      title: 'Push, Pull & Motion Ramp Discovery',
      description:
        'Mengamati pengaruh kemiringan lintasan terhadap kecepatan gerak benda dan mencatat hasil pengamatan.',
      canva_url: '',
      drive_video_url: '',
    },
    {
      id: 'local-mis-3',
      project_id: 'preview-project',
      class_id: 'local-cls-2',
      mission_number: 'Misi 3',
      semester: 'Ganjil',
      title: 'Simple Machines: Levers & Gear Ratios',
      description:
        'Membangun mekanisme pengungkit dan roda gigi sederhana untuk menyelesaikan tantangan angkat beban.',
      canva_url: '',
      drive_video_url: '',
    },
    {
      id: 'local-mis-4',
      project_id: 'preview-project',
      class_id: 'local-cls-3',
      mission_number: 'Misi 4',
      semester: 'Genap',
      title: 'Smart Sensor & Eco-City Prototype',
      description:
        'Merancang prototipe kota ramah lingkungan dengan rangkaian sensor dan logika otomatisasi.',
      canva_url: '',
      drive_video_url: '',
    },
  ];

  const students = [
    {
      id: 'local-stu-1',
      project_id: 'preview-project',
      class_id: 'local-cls-1',
      student_name: 'Alya Putri Ramadhani',
      class_name: 'Explorer A',
    },
    {
      id: 'local-stu-2',
      project_id: 'preview-project',
      class_id: 'local-cls-1',
      student_name: 'Bima Pratama Wijaya',
      class_name: 'Explorer A',
    },
    {
      id: 'local-stu-3',
      project_id: 'preview-project',
      class_id: 'local-cls-2',
      student_name: 'Danish Faizul Haq',
      class_name: 'Explorer B',
    },
    {
      id: 'local-stu-4',
      project_id: 'preview-project',
      class_id: 'local-cls-3',
      student_name: 'Elena Saffira Putri',
      class_name: 'Pioneer C',
    },
  ];

  const observations = [
    {
      id: 'local-obs-1',
      project_id: 'preview-project',
      student_id: 'local-stu-1',
      observation_date: todayStr,
      mission_name: 'Misi 1: Exploring Shapes, Balance & Simple Towers',
      attendance_status: 'Hadir',
      observation_notes:
        'Ananda sangat antusias menyusun struktur menara tertinggi bersama kelompok dan aktif menguji keseimbangan.',
      gdrive_photo_url: 'https://drive.google.com/drive/folders/demo-alya',
      is_published_to_parent: true,
      updated_at: new Date().toISOString(),
    },
    {
      id: 'local-obs-2',
      project_id: 'preview-project',
      student_id: 'local-stu-1',
      observation_date: prevStr,
      mission_name: 'Misi 2: Push, Pull & Motion Ramp Discovery',
      attendance_status: 'Hadir',
      observation_notes:
        'Mampu membandingkan kecepatan benda pada dua sudut kemiringan lintasan yang berbeda.',
      gdrive_photo_url: 'https://drive.google.com/drive/folders/demo-alya-2',
      is_published_to_parent: true,
      updated_at: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
    {
      id: 'local-obs-3',
      project_id: 'preview-project',
      student_id: 'local-stu-2',
      observation_date: prevStr,
      mission_name: 'Misi 1: Exploring Shapes, Balance & Simple Towers',
      attendance_status: 'Sakit',
      observation_notes:
        'Beristirahat di rumah, materi sudah dibagikan ke orang tua.',
      gdrive_photo_url: '',
      is_published_to_parent: true,
      updated_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
  ];

  const journals = [
    {
      id: 'local-j-1',
      project_id: 'preview-project',
      student_id: 'local-stu-1',
      facilitator_name: `Kak Dinda Permata (${displayName})`,
      semester: 'Semester 1 • 2026/2027',
      learning_objectives: [
        'Mengembangkan kemampuan berpikir kritis dan kreativitas rekayasa STEM.',
        'Melatih kolaborasi tim serta komunikasi dalam eksperimen proyek berbasis misi.',
      ],
      skills_data: [
        {
          skill: 'Keterlibatan Aktif (Engagement)',
          level: 'Sangat Baik',
          description:
            'Selalu bersemangat mengikuti eksperimen dan aktif mengajukan pertanyaan.',
        },
        {
          skill: 'Kreativitas & Inovasi Digital',
          level: 'Sangat Baik',
          description:
            'Mampu memodifikasi desain struktur menara dengan ide orisinal.',
        },
        {
          skill: 'Problem Solving & Kolaborasi',
          level: 'Berkembang Pesat',
          description:
            'Bekerja sama dengan baik saat membagi peran di dalam kelompok.',
        },
      ],
      additional_notes:
        'Alya menunjukkan ketekunan luar biasa sepanjang semester ini.',
      updated_at: new Date().toISOString(),
    },
  ];

  const lessonPlans = [
    {
      id: 'local-lp-1',
      project_id: 'preview-project',
      class_id: 'local-cls-1',
      class_name: 'Explorer A',
      plan_date: todayStr,
      plan_time: '08:30',
      title: 'Misi 1: Exploring Shapes, Balance & Simple Towers',
      notes: 'Siapkan balok kayu dan penggaris ukur.',
      created_by_name: 'Kak Dinda Permata',
    },
    {
      id: 'local-lp-2',
      project_id: 'preview-project',
      class_id: 'local-cls-2',
      class_name: 'Explorer B',
      plan_date: todayStr,
      plan_time: '10:15',
      title: 'Misi 3: Simple Machines: Levers & Gear Ratios',
      notes: 'Eksperimen katrol dan roda gigi.',
      created_by_name: 'Kak Dinda Permata',
    },
    {
      id: 'local-lp-3',
      project_id: 'preview-project',
      class_id: 'local-cls-3',
      class_name: 'Pioneer C',
      plan_date: nextStr,
      plan_time: '13:30',
      title: 'Misi 4: Smart Sensor & Eco-City Prototype',
      notes: 'Uji coba prototipe kota pintar.',
      created_by_name: 'Kak Dinda Permata',
    },
  ];

  const announcements = [
    {
      id: 'local-ann-1',
      project_id: 'preview-project',
      title: `Pembagian Rapor & STEM Showcase ${displayName}`,
      category: 'Penting',
      content:
        'Orang tua diundang menghadiri pameran hasil karya misi siswa sekaligus pengambilan rapor semester.',
      is_pinned: true,
      author_name: `Admin ${displayName}`,
      published_at: new Date().toISOString(),
    },
    {
      id: 'local-ann-2',
      project_id: 'preview-project',
      title: 'Persiapan Eksperimen Minggu Ini',
      category: 'Umum',
      content:
        'Mohon membawa botol plastik bekas bersih untuk proyek energi terbarukan.',
      is_pinned: false,
      author_name: 'Kak Dinda Permata',
      published_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
  ];

  const calendarEvents = [
    {
      id: 'local-ev-1',
      project_id: 'preview-project',
      title: 'STEM Expo & Showcase Orang Tua',
      event_date: nextStr,
      end_date: null,
      event_type: 'Acara Khusus',
      description: 'Presentasi karya siswa bersama seluruh orang tua.',
    },
    {
      id: 'local-ev-2',
      project_id: 'preview-project',
      title: 'Evaluasi Tengah Semester',
      event_date: nextWeekStr,
      end_date: null,
      event_type: 'Ujian',
      description: 'Penilaian capaian misi dan observasi skill siswa.',
    },
  ];

  const accounts = [
    {
      id: 'local-acc-1',
      project_id: 'preview-project',
      full_name: `Admin ${displayName}`,
      email: displayAdminEmail,
      role: 'ADMIN',
      assigned_class_name: 'Semua Kelas',
    },
    {
      id: 'local-acc-2',
      project_id: 'preview-project',
      full_name: 'Kak Dinda Permata',
      email: `dinda@${slug}.sch.id`,
      role: 'GURU',
      assigned_class_name: 'Explorer A',
    },
    {
      id: 'local-acc-3',
      project_id: 'preview-project',
      full_name: 'Bapak Hendra (Wali Alya)',
      email: 'hendra.ortu@gmail.com',
      role: 'PARENT',
      assigned_class_name: 'Explorer A',
    },
  ];

  return {
    classes,
    missions,
    students,
    observations,
    journals,
    lessonPlans,
    announcements,
    calendarEvents,
    accounts,
  };
}

export default function BuilderLivePreview({
  schoolName,
  slug: customSlug,
  adminEmail,
  themeColor,
  logoUrl,
  enabledFeatures,
}) {
  const { lang, toggleLanguage, t } = useLanguage();
  const [rolePreview, setRolePreview] = useState('admin'); // 'admin' | 'tutor' | 'parent'
  const [selectedClass, setSelectedClass] = useState('ALL');
  const [quickObserveStudentId, setQuickObserveStudentId] = useState(null);

  const displayName = schoolName?.trim() || 'Citra Alam';
  const slug =
    customSlug?.trim() ||
    displayName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') ||
    'citra-alam';
  const displayAdminEmail = adminEmail?.trim() || `admin@${slug}.sch.id`;
  const effectiveColor = themeColor || '#4f46e5';

  const initialDummy = useMemo(
    () => buildInitialDummyData(displayName, slug, displayAdminEmail),
    [displayName, slug, displayAdminEmail]
  );

  const [classes, setClasses] = useState(initialDummy.classes);
  const [missions, setMissions] = useState(initialDummy.missions);
  const [students, setStudents] = useState(initialDummy.students);
  const [observations, setObservations] = useState(initialDummy.observations);
  const [journals, setJournals] = useState(initialDummy.journals);
  const [lessonPlans, setLessonPlans] = useState(initialDummy.lessonPlans);
  const [announcements, setAnnouncements] = useState(initialDummy.announcements);
  const [calendarEvents, setCalendarEvents] = useState(
    initialDummy.calendarEvents
  );
  const [accounts, setAccounts] = useState(initialDummy.accounts);

  useEffect(() => {
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === 'local-acc-1'
          ? { ...a, full_name: `Admin ${displayName}`, email: displayAdminEmail }
          : a
      )
    );
  }, [displayName, displayAdminEmail]);

  const activeModulesForRole = useMemo(() => {
    const allowedKeys =
      rolePreview === 'admin' ? ADMIN_MODULE_KEYS : TUTOR_MODULE_KEYS;
    return FEATURE_MODULES.filter((mod) => {
      if (!allowedKeys.has(mod.key)) return false;
      if (mod.key === 'info_calendar') {
        return isInfoCalendarEnabled(enabledFeatures);
      }
      return Boolean(enabledFeatures?.[mod.key]);
    });
  }, [enabledFeatures, rolePreview]);

  const [schoolTab, setSchoolTab] = useState(
    activeModulesForRole[0]?.key || 'empty'
  );

  useEffect(() => {
    if (rolePreview === 'parent') return;
    if (activeModulesForRole.length === 0) {
      setSchoolTab('empty');
      return;
    }
    if (!activeModulesForRole.some((m) => m.key === schoolTab)) {
      setSchoolTab(activeModulesForRole[0].key);
    }
  }, [activeModulesForRole, schoolTab, rolePreview]);

  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'http://localhost:5173';
  const addressUrl = `${origin}/s/${slug}`;

  // Mapping key antara FEATURE_MODULES dan tab key asli di SchoolPortalPage
  const portalTabKeyMap = {
    dashboard: 'dashboard',
    curriculum: 'curriculum',
    lesson_planner: 'planner',
    observation_checklist: 'observation',
    learning_journal: 'journal',
    info_calendar: 'info_calendar',
    manage_accounts: 'accounts',
  };

  const reversePortalTabKeyMap = {
    dashboard: 'dashboard',
    curriculum: 'curriculum',
    planner: 'lesson_planner',
    observation: 'observation_checklist',
    journal: 'learning_journal',
    info_calendar: 'info_calendar',
    accounts: 'manage_accounts',
  };

  const tabTranslatedLabel = (modKey) => {
    const map = {
      dashboard: t('tabDashboard'),
      curriculum: t('tabCurriculum'),
      lesson_planner: t('tabPlanner'),
      observation_checklist: t('tabObservation'),
      learning_journal: t('tabJournal'),
      info_calendar: t('tabInfoCalendar'),
      manage_accounts: t('tabAccounts'),
    };
    return map[modKey] || modKey;
  };

  const handleNavigateFromDashboard = (portalKey) => {
    const modKey = reversePortalTabKeyMap[portalKey] || portalKey;
    if (activeModulesForRole.some((m) => m.key === modKey)) {
      setSchoolTab(modKey);
    }
  };

  const previewProject = useMemo(
    () => ({
      id: 'preview-project',
      school_name: displayName,
      slug,
      theme_color: effectiveColor,
      logo_url: logoUrl,
      enabled_features: { ...enabledFeatures, parent_portal: true },
    }),
    [displayName, slug, effectiveColor, logoUrl, enabledFeatures]
  );

  const previewParentData = useMemo(
    () => ({
      students: [students[0]].filter(Boolean),
      observations,
      journals,
      dailySessions: [],
      dailyRecords: [],
      announcements,
      calendarEvents,
      missions,
    }),
    [students, observations, journals, announcements, calendarEvents, missions]
  );

  const previewRoleUpper = rolePreview === 'admin' ? 'ADMIN' : 'GURU';

  const DESKTOP_WIDTH = 1024;
  const viewportRef = useRef(null);
  const innerRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const [zoomMode, setZoomMode] = useState('auto'); // 'auto' | '0.75' | '0.9' | '1'

  useEffect(() => {
    const vpEl = viewportRef.current;
    const inEl = innerRef.current;
    if (!vpEl) return;

    const updateMetrics = () => {
      setContainerWidth(vpEl.clientWidth);
      if (inEl) {
        setContentHeight(inEl.scrollHeight);
      }
    };

    updateMetrics();
    const observer = new ResizeObserver(updateMetrics);
    observer.observe(vpEl);
    if (inEl) observer.observe(inEl);

    return () => observer.disconnect();
  }, [rolePreview, schoolTab, zoomMode]);

  const autoScale =
    containerWidth > 0 ? Math.min(1, containerWidth / DESKTOP_WIDTH) : 1;
  const scale = zoomMode === 'auto' ? autoScale : Number(zoomMode);

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Top Switcher Bar: 3 Tab Role Terpisah */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3 shrink-0">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Live Visual Preview
          </span>
        </div>

        <div className="inline-flex rounded-xl bg-slate-200/80 p-1 self-start sm:self-auto">
          {[
            { key: 'admin', label: 'Preview Admin' },
            { key: 'tutor', label: 'Preview Guru' },
            { key: 'parent', label: 'Preview Orang Tua' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setRolePreview(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition ${
                rolePreview === tab.key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Browser Mockup Frame (Scrollable Independen) */}
      <div className="flex-1 min-h-0 rounded-2xl border border-slate-200 bg-slate-50 shadow-lg overflow-hidden flex flex-col">
        {/* Browser Chrome */}
        <div className="bg-slate-100 border-b border-slate-200 px-4 py-2.5 flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          </div>
          <div className="flex-1 max-w-lg mx-auto bg-white border border-slate-200 rounded-lg px-3 py-1 flex items-center gap-2 text-[11px] text-slate-600 font-mono">
            <Globe className="w-3 h-3 text-slate-400 shrink-0" />
            <span className="truncate">{addressUrl}</span>
          </div>
          <div className="hidden sm:inline-flex items-center rounded-lg bg-slate-200/70 p-0.5 shrink-0">
            {[
              { key: 'auto', label: 'Fit' },
              { key: '0.75', label: '75%' },
              { key: '0.9', label: '90%' },
              { key: '1', label: '100%' },
            ].map((z) => (
              <button
                key={z.key}
                type="button"
                onClick={() => setZoomMode(z.key)}
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold transition ${
                  zoomMode === z.key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {z.label}
              </button>
            ))}
          </div>
        </div>

        {/* ============================================================
            SCALED VIRTUAL DESKTOP VIEWPORT (1280px -> Auto-Scale)
           ============================================================ */}
        <div
          ref={viewportRef}
          className={`flex-1 min-h-0 overflow-y-auto bg-slate-50 ${
            zoomMode === 'auto' ? 'overflow-x-hidden' : 'overflow-x-auto'
          }`}
        >
            <div
              style={{
                height: contentHeight
                  ? `${Math.ceil(contentHeight * scale)}px`
                  : 'auto',
                overflow: 'hidden',
              }}
            >
              <div
                ref={innerRef}
                style={{
                  width: `${DESKTOP_WIDTH}px`,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                }}
              >
                {rolePreview !== 'parent' ? (
                  <div className="min-h-[720px] bg-slate-50 flex flex-col">
                    {/* Header Persis SchoolPortalPage.jsx */}
                    <header className="bg-white border-b border-slate-200">
                      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <SchoolLogo
                            logoUrl={logoUrl}
                            schoolName={displayName}
                            themeColor={effectiveColor}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h1 className="text-base font-bold text-slate-900 truncate">
                                {displayName}
                              </h1>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase shrink-0 ${
                                  rolePreview === 'admin'
                                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                }`}
                              >
                                <Shield className="w-3 h-3" />
                                {rolePreview === 'admin'
                                  ? t('roleAdmin')
                                  : t('roleTutor')}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 truncate">
                              {rolePreview === 'admin'
                                ? `Admin ${displayName} (${displayAdminEmail})`
                                : `Kak Dinda Permata (dinda@${slug}.sch.id)`}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0 pointer-events-none select-none">
                          <select
                            value={selectedClass}
                            onChange={(e) => setSelectedClass(e.target.value)}
                            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
                          >
                            <option value="ALL">
                              {t('classView')}: {t('allClasses')}
                            </option>
                            {classes.map((cls) => (
                              <option key={cls.id} value={cls.class_name}>
                                {displayName} - {cls.class_name}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={toggleLanguage}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                            title="Ganti Bahasa (ID / EN)"
                          >
                            <Globe className="w-3.5 h-3.5 text-indigo-600" />
                            {lang}
                          </button>

                          <span className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 shrink-0">
                            <LogOut className="w-3.5 h-3.5" />
                            <span>{t('logout')}</span>
                          </span>
                        </div>
                      </div>

                      {/* Sub-Navigation Tabs Persis SchoolPortalPage.jsx */}
                      <div className="max-w-7xl mx-auto px-6 border-t border-slate-100">
                        <nav className="flex items-center gap-1 py-2">
                          {activeModulesForRole.length === 0 ? (
                            <span className="text-xs text-slate-400 italic py-1">
                              Centang minimal 1 modul Portal Sekolah di panel kiri...
                            </span>
                          ) : (
                            activeModulesForRole.map((mod) => {
                              const active = schoolTab === mod.key;
                              return (
                                <button
                                  key={mod.key}
                                  type="button"
                                  onClick={() => setSchoolTab(mod.key)}
                                  className={`btn-tactile inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
                                    active
                                      ? 'text-white shadow-xs'
                                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                  }`}
                                  style={
                                    active
                                      ? { backgroundColor: effectiveColor }
                                      : undefined
                                  }
                                >
                                  <FeatureIcon
                                    name={mod.iconName}
                                    className="w-3.5 h-3.5 shrink-0"
                                  />
                                  {tabTranslatedLabel(mod.key)}
                                </button>
                              );
                            })
                          )}
                        </nav>
                      </div>
                    </header>

                    {/* Body: Render Komponen Asli (Read-Only di Preview) */}
                    <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-7 pointer-events-none select-none">
              {activeModulesForRole.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
                  Tidak ada modul aktif. Centang modul di panel kiri untuk melihat pratinjau.
                </div>
              ) : (
                <div key={`${rolePreview}-${schoolTab}`} className="animate-fadeInUp">
                  {portalTabKeyMap[schoolTab] === 'dashboard' && (
                    <PortalDashboardTab
                      role={previewRoleUpper}
                      schoolName={displayName}
                      themeColor={effectiveColor}
                      students={students}
                      observations={observations}
                      lessonPlans={lessonPlans}
                      selectedClass={selectedClass}
                      onNavigateTab={handleNavigateFromDashboard}
                      onQuickLogStudent={(studentId) => {
                        setQuickObserveStudentId(studentId);
                        handleNavigateFromDashboard('observation');
                      }}
                    />
                  )}

                  {portalTabKeyMap[schoolTab] === 'curriculum' && (
                    <PortalCurriculumTab
                      projectId="preview-project"
                      themeColor={effectiveColor}
                      classes={classes}
                      accounts={accounts}
                      missions={missions}
                      selectedClass={selectedClass}
                      onSelectClass={setSelectedClass}
                      canEditMissions
                      isAdmin={rolePreview === 'admin'}
                      currentAccount={
                        rolePreview === 'admin'
                          ? accounts[0]
                          : accounts[1] || null
                      }
                      isPreview
                      onOpenAccountsTab={
                        rolePreview === 'admin'
                          ? () => handleNavigateFromDashboard('accounts')
                          : undefined
                      }
                      onClassAdded={(newCls) =>
                        setClasses((prev) =>
                          [...prev, newCls].sort((a, b) =>
                            a.class_name.localeCompare(b.class_name)
                          )
                        )
                      }
                      onClassUpdated={(updCls) =>
                        setClasses((prev) =>
                          prev
                            .map((c) => (c.id === updCls.id ? updCls : c))
                            .sort((a, b) =>
                              a.class_name.localeCompare(b.class_name)
                            )
                        )
                      }
                      onClassDeleted={(clsId) =>
                        setClasses((prev) => prev.filter((c) => c.id !== clsId))
                      }
                      onMissionAdded={(newM) =>
                        setMissions((prev) => [...prev, newM])
                      }
                      onMissionUpdated={(updM) =>
                        setMissions((prev) =>
                          prev.map((m) => (m.id === updM.id ? updM : m))
                        )
                      }
                    />
                  )}

                  {portalTabKeyMap[schoolTab] === 'planner' && (
                    <PortalLessonPlannerTab
                      projectId="preview-project"
                      themeColor={effectiveColor}
                      classes={classes}
                      missions={missions}
                      lessonPlans={lessonPlans}
                      selectedClass={selectedClass}
                      authorId="local-acc-1"
                      authorName={`Admin ${displayName}`}
                      isPreview
                      onPlanAdded={(plan) =>
                        setLessonPlans((prev) =>
                          [...prev, plan].sort((a, b) =>
                            String(a.plan_date || '').localeCompare(
                              String(b.plan_date || '')
                            )
                          )
                        )
                      }
                      onPlansAdded={(plans) =>
                        setLessonPlans((prev) =>
                          [...prev, ...plans].sort((a, b) =>
                            String(a.plan_date || '').localeCompare(
                              String(b.plan_date || '')
                            )
                          )
                        )
                      }
                      onPlanUpdated={(updPlan) =>
                        setLessonPlans((prev) =>
                          prev.map((p) => (p.id === updPlan.id ? updPlan : p))
                        )
                      }
                      onPlanDeleted={(planId) =>
                        setLessonPlans((prev) =>
                          prev.filter((p) => p.id !== planId)
                        )
                      }
                    />
                  )}

                  {portalTabKeyMap[schoolTab] === 'observation' && (
                    <PortalObservationTab
                      projectId="preview-project"
                      themeColor={effectiveColor}
                      classes={classes}
                      missions={missions}
                      students={students}
                      observations={observations}
                      selectedClass={selectedClass}
                      initialObserveStudentId={quickObserveStudentId}
                      onClearInitialObserve={() => setQuickObserveStudentId(null)}
                      isPreview
                      onStudentAdded={(newStu) =>
                        setStudents((prev) =>
                          [...prev, newStu].sort((a, b) =>
                            a.student_name.localeCompare(b.student_name)
                          )
                        )
                      }
                      onAccountAdded={(newAcc) =>
                        setAccounts((prev) => [newAcc, ...prev])
                      }
                      onStudentDeleted={(stuId) => {
                        setStudents((prev) => prev.filter((s) => s.id !== stuId));
                        setObservations((prev) =>
                          prev.filter((o) => o.student_id !== stuId)
                        );
                      }}
                      onObservationSaved={(savedObs) => {
                        if (!savedObs) return;
                        setObservations((prev) => {
                          const exists = prev.some((o) => o.id === savedObs.id);
                          if (exists) {
                            return prev.map((o) =>
                              o.id === savedObs.id ? savedObs : o
                            );
                          }
                          return [savedObs, ...prev];
                        });
                      }}
                    />
                  )}

                  {portalTabKeyMap[schoolTab] === 'journal' && (
                    <PortalLearningJournalTab
                      projectId="preview-project"
                      schoolName={displayName}
                      logoUrl={logoUrl}
                      themeColor={effectiveColor}
                      students={students}
                      observations={observations}
                      missions={missions}
                      attendanceRecords={[]}
                      journals={journals}
                      isPreview
                      onJournalSaved={(savedJ) => {
                        setJournals((prev) => {
                          const exists = prev.some(
                            (j) => j.student_id === savedJ.student_id
                          );
                          if (exists) {
                            return prev.map((j) =>
                              j.student_id === savedJ.student_id ? savedJ : j
                            );
                          }
                          return [...prev, savedJ];
                        });
                      }}
                    />
                  )}

                  {portalTabKeyMap[schoolTab] === 'info_calendar' && (
                    <PortalInfoCalendarTab
                      projectId="preview-project"
                      themeColor={effectiveColor}
                      announcements={announcements}
                      events={calendarEvents}
                      canEdit
                      authorName={
                        rolePreview === 'admin'
                          ? `Admin ${displayName}`
                          : 'Kak Dinda Permata'
                      }
                      isPreview
                      onAnnouncementAdded={(item) =>
                        setAnnouncements((prev) => [item, ...prev])
                      }
                      onAnnouncementUpdated={(item) =>
                        setAnnouncements((prev) =>
                          prev.map((a) => (a.id === item.id ? item : a))
                        )
                      }
                      onAnnouncementDeleted={(id) =>
                        setAnnouncements((prev) =>
                          prev.filter((a) => a.id !== id)
                        )
                      }
                      onEventAdded={(ev) =>
                        setCalendarEvents((prev) => [...prev, ev])
                      }
                      onEventUpdated={(ev) =>
                        setCalendarEvents((prev) =>
                          prev.map((e) => (e.id === ev.id ? ev : e))
                        )
                      }
                      onEventDeleted={(id) =>
                        setCalendarEvents((prev) =>
                          prev.filter((e) => e.id !== id)
                        )
                      }
                    />
                  )}

                  {portalTabKeyMap[schoolTab] === 'accounts' &&
                    rolePreview === 'admin' && (
                      <PortalManageAccountsTab
                        projectId="preview-project"
                        schoolSlug={slug}
                        themeColor={effectiveColor}
                        accounts={accounts}
                        classes={classes}
                        isPreview
                        onAccountAdded={(newAcc) =>
                          setAccounts((prev) => [newAcc, ...prev])
                        }
                        onAccountUpdated={(updAcc) =>
                          setAccounts((prev) =>
                            prev.map((a) => (a.id === updAcc.id ? updAcc : a))
                          )
                        }
                        onAccountDeleted={(accId) =>
                          setAccounts((prev) =>
                            prev.filter((a) => a.id !== accId)
                          )
                        }
                      />
                    )}
                </div>
              )}
                    </main>
                  </div>
                ) : (
                  <ParentPortalPage
                    embeddedProject={previewProject}
                    embeddedSession={{
                      id: 'local-acc-3',
                      full_name: 'Bapak Hendra',
                      email: 'hendra.ortu@gmail.com',
                      role: 'PARENT',
                    }}
                    isPreview
                    previewData={previewParentData}
                  />
                )}
              </div>
            </div>
        </div>
      </div>
    </div>
  );
}
