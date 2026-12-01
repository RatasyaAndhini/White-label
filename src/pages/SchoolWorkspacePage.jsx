import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Copy,
  Check,
  ExternalLink,
  Globe,
  Loader2,
  Menu,
  Pencil,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { FEATURE_MODULES } from '../constants/features';
import FeatureIcon from '../components/FeatureIcon';
import SchoolLogo from '../components/SchoolLogo';
import ObservasiRaporModule from '../components/workspace/ObservasiRaporModule';
import ManajemenKelasModule from '../components/workspace/ManajemenKelasModule';
import KanalRapatModule from '../components/workspace/KanalRapatModule';
import JadwalMateriModule from '../components/workspace/JadwalMateriModule';

export default function SchoolWorkspacePage() {
  const { projectId } = useParams();

  const [project, setProject] = useState(null);
  const [students, setStudents] = useState([]);
  const [observations, setObservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    setError('');

    const { data: projectData, error: projError } = await supabase
      .from('school_projects')
      .select('*')
      .eq('id', projectId)
      .single();

    if (projError || !projectData) {
      setError('Workspace sekolah tidak ditemukan atau akses ditolak.');
      setLoading(false);
      return;
    }

    const [{ data: studentsData }, { data: obsData }] = await Promise.all([
      supabase
        .from('students')
        .select('*')
        .eq('project_id', projectId)
        .order('student_name', { ascending: true }),
      supabase
        .from('student_observations')
        .select('*')
        .eq('project_id', projectId)
        .order('updated_at', { ascending: false }),
    ]);

    setProject(projectData);
    setStudents(studentsData || []);
    setObservations(obsData || []);
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  const enabledModules = useMemo(() => {
    if (!project) return [];
    return FEATURE_MODULES.filter((mod) =>
      Boolean(project.enabled_features?.[mod.key])
    );
  }, [project]);

  useEffect(() => {
    if (enabledModules.length > 0 && !activeTab) {
      // Prioritaskan observasi_rapor jika aktif, atau modul pertama
      const hasObservasi = enabledModules.some(
        (m) => m.key === 'observasi_rapor'
      );
      setActiveTab(hasObservasi ? 'observasi_rapor' : enabledModules[0].key);
    }
  }, [enabledModules, activeTab]);

  const handleObservationSaved = (savedObs) => {
    setObservations((prev) => {
      const exists = prev.some((o) => o.id === savedObs.id);
      if (exists) {
        return prev.map((o) => (o.id === savedObs.id ? savedObs : o));
      }
      return [savedObs, ...prev];
    });
  };

  const handleStudentAdded = (newStudent) => {
    setStudents((prev) =>
      [...prev, newStudent].sort((a, b) =>
        a.student_name.localeCompare(b.student_name)
      )
    );
  };

  const handleStudentDeleted = (studentId) => {
    setStudents((prev) => prev.filter((s) => s.id !== studentId));
    setObservations((prev) => prev.filter((o) => o.student_id !== studentId));
  };

  const handleCopyParentPortalLink = async () => {
    const url = `${window.location.origin}/school/${projectId}/parent-portal`;
    await navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
          <p className="text-sm text-slate-500">Memuat workspace sekolah...</p>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">
            Gagal Membuka Workspace
          </h2>
          <p className="text-sm text-slate-500">{error}</p>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const themeColor = project.theme_color || '#4f46e5';

  const SidebarContent = (
    <div className="flex flex-col h-full justify-between p-4">
      <div>
        {/* School Branding Top-Left */}
        <div className="flex items-center gap-3 pb-4 mb-4 border-b border-slate-100">
          <SchoolLogo
            logoUrl={project.logo_url}
            schoolName={project.school_name}
            themeColor={themeColor}
            size="md"
          />
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-slate-900 truncate">
              {project.school_name}
            </h1>
            <p className="text-[11px] text-slate-400">School LMS Workspace</p>
          </div>
        </div>

        <p className="px-2.5 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Modul Aktif
        </p>

        {enabledModules.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
            Belum ada modul yang diaktifkan pada project ini.
          </div>
        ) : (
          <nav className="space-y-1">
            {enabledModules.map((mod) => {
              const isActive = activeTab === mod.key;
              return (
                <button
                  key={mod.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(mod.key);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-sm font-medium transition ${
                    isActive
                      ? 'text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                  style={isActive ? { backgroundColor: themeColor } : undefined}
                >
                  <FeatureIcon
                    name={mod.iconName}
                    className="w-4 h-4 shrink-0"
                  />
                  <span className="truncate">{mod.shortLabel}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* Bottom Builder Links */}
      <div className="pt-4 border-t border-slate-100 space-y-1.5">
        <Link
          to={`/builder/edit/${project.id}`}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 transition"
        >
          <Pencil className="w-3.5 h-3.5" />
          Edit Konfigurasi
        </Link>
        <Link
          to="/dashboard"
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Kembali ke Dashboard
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-white border-r border-slate-200 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-xl z-10">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Topbar */}
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <SchoolLogo
              logoUrl={project.logo_url}
              schoolName={project.school_name}
              themeColor={themeColor}
              size="xs"
            />
            <span className="text-sm font-bold text-slate-900 truncate">
              {project.school_name}
            </span>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7">
          {activeTab === 'observasi_rapor' && (
            <ObservasiRaporModule
              projectId={project.id}
              themeColor={themeColor}
              students={students}
              observations={observations}
              parentPortalEnabled={Boolean(
                project.enabled_features?.parent_portal
              )}
              onObservationSaved={handleObservationSaved}
            />
          )}

          {activeTab === 'manajemen_kelas' && (
            <ManajemenKelasModule
              projectId={project.id}
              themeColor={themeColor}
              students={students}
              onStudentAdded={handleStudentAdded}
              onStudentDeleted={handleStudentDeleted}
            />
          )}

          {activeTab === 'kanal_rapat' && (
            <KanalRapatModule
              schoolName={project.school_name}
              themeColor={themeColor}
            />
          )}

          {activeTab === 'jadwal_materi' && (
            <JadwalMateriModule themeColor={themeColor} />
          )}

          {activeTab === 'parent_portal' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Parent Portal (Portal Orang Tua)
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  Bagikan tautan publik ini kepada orang tua siswa agar mereka dapat memantau hasil observasi yang telah dipublikasikan.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-white"
                    style={{ backgroundColor: themeColor }}
                  >
                    <Globe className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Tautan Akses Orang Tua
                    </h3>
                    <p className="text-xs text-slate-500">
                      Hanya menampilkan laporan siswa yang tombol &ldquo;Publish ke Parent Portal&rdquo;-nya diaktifkan.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <code className="flex-1 text-xs text-slate-700 truncate font-mono">
                    {window.location.origin}/school/{project.id}/parent-portal
                  </code>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyParentPortalLink}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Salin Link
                        </>
                      )}
                    </button>
                    <Link
                      to={`/school/${project.id}/parent-portal`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white"
                      style={{ backgroundColor: themeColor }}
                    >
                      Buka Portal
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          {enabledModules.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="text-sm text-slate-600">
                Tidak ada modul aktif. Silakan edit konfigurasi project untuk mengaktifkan modul.
              </p>
              <Link
                to={`/builder/edit/${project.id}`}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Edit Konfigurasi
              </Link>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
