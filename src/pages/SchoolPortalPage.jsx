import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  ClipboardCheck,
  FileSpreadsheet,
  Globe,
  LayoutDashboard,
  Loader2,
  Shield,
  Users,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import SchoolLogo from '../components/SchoolLogo';
import PortalDashboardTab from '../components/portal/PortalDashboardTab';
import PortalCurriculumTab from '../components/portal/PortalCurriculumTab';
import PortalLessonPlannerTab from '../components/portal/PortalLessonPlannerTab';
import PortalObservationTab from '../components/portal/PortalObservationTab';
import PortalLearningJournalTab from '../components/portal/PortalLearningJournalTab';
import PortalManageAccountsTab from '../components/portal/PortalManageAccountsTab';

export default function SchoolPortalPage() {
  const { slug } = useParams();

  const [project, setProject] = useState(null);
  const [students, setStudents] = useState([]);
  const [observations, setObservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [role, setRole] = useState('ADMIN'); // ADMIN | GURU
  const [lang, setLang] = useState('ID'); // ID | EN
  const [selectedClass, setSelectedClass] = useState('ALL');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [quickObserveStudentId, setQuickObserveStudentId] = useState(null);

  const loadPortalData = useCallback(async () => {
    setLoading(true);
    setError('');

    const { data: projectData, error: projError } = await supabase
      .from('school_projects')
      .select('*')
      .eq('slug', slug)
      .single();

    if (projError || !projectData) {
      setError('Portal sekolah dengan slug tersebut tidak ditemukan.');
      setLoading(false);
      return;
    }

    const [{ data: studentsData }, { data: obsData }] = await Promise.all([
      supabase
        .from('students')
        .select('*')
        .eq('project_id', projectData.id)
        .order('student_name', { ascending: true }),
      supabase
        .from('student_observations')
        .select('*')
        .eq('project_id', projectData.id)
        .order('updated_at', { ascending: false }),
    ]);

    setProject(projectData);
    setStudents(studentsData || []);
    setObservations(obsData || []);
    setLoading(false);
  }, [slug]);

  useEffect(() => {
    loadPortalData();
  }, [loadPortalData]);

  const classOptions = useMemo(() => {
    const set = new Set(students.map((s) => s.class_name).filter(Boolean));
    return Array.from(set).sort();
  }, [students]);

  const subNavTabs = useMemo(() => {
    if (!project) return [];
    const features = project.enabled_features || {};
    const tabs = [];

    if (features.dashboard !== false) {
      tabs.push({
        key: 'dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
      });
    }
    if (features.curriculum !== false) {
      tabs.push({
        key: 'curriculum',
        label: 'Curriculum',
        icon: BookOpen,
      });
    }
    if (features.lesson_planner !== false) {
      tabs.push({
        key: 'planner',
        label: 'Lesson Planner',
        icon: Calendar,
      });
    }
    if (features.observation_checklist !== false) {
      tabs.push({
        key: 'observation',
        label: 'Observation & Checklist',
        icon: ClipboardCheck,
      });
    }
    if (features.learning_journal !== false) {
      tabs.push({
        key: 'journal',
        label: 'Learning Journal',
        icon: FileSpreadsheet,
      });
    }
    if (role === 'ADMIN' && features.manage_accounts !== false) {
      tabs.push({
        key: 'accounts',
        label: 'Manage Accounts',
        icon: Users,
      });
    }
    return tabs;
  }, [project, role]);

  useEffect(() => {
    if (subNavTabs.length > 0 && !subNavTabs.some((t) => t.key === activeTab)) {
      setActiveTab(subNavTabs[0].key);
    }
  }, [subNavTabs, activeTab]);

  const handleQuickLogStudent = (studentId) => {
    setQuickObserveStudentId(studentId);
    setActiveTab('observation');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
          <p className="text-sm text-slate-500">Memuat Portal Sekolah...</p>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900">
            Portal Sekolah Tidak Ditemukan
          </h1>
          <p className="text-sm text-slate-500">{error}</p>
          <Link
            to="/dashboard"
            className="inline-block mt-2 text-xs font-semibold text-indigo-600 hover:underline"
          >
            Kembali ke EduForge Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const themeColor = project.theme_color || '#4f46e5';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <SchoolLogo
              logoUrl={project.logo_url}
              schoolName={project.school_name}
              themeColor={themeColor}
              size="sm"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {project.school_name}
                </h1>
                <span
                  className={`hidden sm:inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
                    role === 'ADMIN'
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  <Shield className="w-3 h-3" />
                  {role === 'ADMIN' ? 'ADMINISTRATOR' : 'TUTOR / GURU'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono">
                /s/{project.slug}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Class View Dropdown */}
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="hidden md:block rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="ALL">Class View: All Classes</option>
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>
                  {project.school_name} - {cls}
                </option>
              ))}
            </select>

            {/* Toggle Bahasa ID / EN */}
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'ID' ? 'EN' : 'ID'))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              title="Ganti Bahasa"
            >
              <Globe className="w-3.5 h-3.5 text-slate-500" />
              {lang}
            </button>

            {/* Role Switcher untuk Demo Admin / Guru */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setRole('ADMIN')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                  role === 'ADMIN'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => setRole('GURU')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                  role === 'GURU'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                Guru
              </button>
            </div>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 border-t border-slate-100 overflow-x-auto">
          <nav className="flex items-center gap-1 py-2">
            {subNavTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition ${
                    active
                      ? 'text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                  style={active ? { backgroundColor: themeColor } : undefined}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7">
        {subNavTabs.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-sm text-slate-600">
              Belum ada modul Portal Sekolah yang diaktifkan pada project ini.
            </p>
            <Link
              to={`/builder/edit/${project.id}`}
              className="mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: themeColor }}
            >
              Aktifkan Modul di Builder
            </Link>
          </div>
        )}

        {activeTab === 'dashboard' && subNavTabs.some((t) => t.key === 'dashboard') && (
          <PortalDashboardTab
            lang={lang}
            role={role}
            schoolName={project.school_name}
            themeColor={themeColor}
            students={students}
            observations={observations}
            selectedClass={selectedClass}
            onNavigateTab={setActiveTab}
            onQuickLogStudent={handleQuickLogStudent}
          />
        )}

        {activeTab === 'curriculum' && (
          <PortalCurriculumTab lang={lang} themeColor={themeColor} />
        )}

        {activeTab === 'planner' && (
          <PortalLessonPlannerTab lang={lang} themeColor={themeColor} />
        )}

        {activeTab === 'observation' && (
          <PortalObservationTab
            lang={lang}
            projectId={project.id}
            themeColor={themeColor}
            students={students}
            observations={observations}
            selectedClass={selectedClass}
            initialObserveStudentId={quickObserveStudentId}
            onClearInitialObserve={() => setQuickObserveStudentId(null)}
            onStudentAdded={(newStu) =>
              setStudents((prev) =>
                [...prev, newStu].sort((a, b) =>
                  a.student_name.localeCompare(b.student_name)
                )
              )
            }
            onStudentDeleted={(stuId) => {
              setStudents((prev) => prev.filter((s) => s.id !== stuId));
              setObservations((prev) =>
                prev.filter((o) => o.student_id !== stuId)
              );
            }}
            onObservationSaved={(savedObs) => {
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

        {activeTab === 'journal' && (
          <PortalLearningJournalTab
            schoolName={project.school_name}
            logoUrl={project.logo_url}
            themeColor={themeColor}
            students={students}
            observations={observations}
          />
        )}

        {activeTab === 'accounts' && role === 'ADMIN' && (
          <PortalManageAccountsTab themeColor={themeColor} />
        )}
      </main>
    </div>
  );
}
