import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Layers,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { countEnabledFeatures, FEATURE_MODULES } from '../constants/features';
import { generateSlug } from '../utils/slug';
import SchoolLogo from '../components/SchoolLogo';
import SupabaseConfigNotice from '../components/SupabaseConfigNotice';

export default function DashboardPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  const fetchProjects = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    const { data, error: fetchError } = await supabase
      .from('school_projects')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
    } else {
      setProjects(data || []);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleLogout = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error: delError } = await supabase
      .from('school_projects')
      .delete()
      .eq('id', deleteTarget.id);

    setDeleting(false);
    if (delError) {
      setError(delError.message);
      setDeleteTarget(null);
      return;
    }

    setProjects((prev) => prev.filter((item) => item.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const handleCopyLink = async (key, url) => {
    await navigator.clipboard.writeText(url);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 2000);
  };

  const displayName =
    user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Pengguna';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">
                EduForge
              </span>
              <span className="hidden sm:inline-block ml-2 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 border border-indigo-100">
                SaaS Builder
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2.5 pr-3 border-r border-slate-200">
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-xs flex items-center justify-center">
                {displayName[0]?.toUpperCase() || 'U'}
              </div>
              <div className="text-left leading-tight">
                <p className="text-xs font-semibold text-slate-900">{displayName}</p>
                <p className="text-[11px] text-slate-500">{user?.email}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <SupabaseConfigNotice />

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Daftar Project Sekolah
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Kelola instansi sekolah white-label, salin link portal Admin/Guru &amp; Portal Orang Tua untuk dibagikan.
            </p>
          </div>

          <Link
            to="/builder/new"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Project
          </Link>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-64 rounded-2xl border border-slate-200 bg-white p-6 animate-pulse flex flex-col justify-between"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-slate-200" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 bg-slate-200 rounded w-2/3" />
                    <div className="h-3 bg-slate-100 rounded w-1/3" />
                  </div>
                </div>
                <div className="h-16 bg-slate-100 rounded-xl w-full" />
              </div>
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
              <Sparkles className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">
              Belum ada project sekolah
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
              Buat project sekolah pertama Anda dengan memilih identitas brand, URL slug, warna tema, dan modul LMS.
            </p>
            <Link
              to="/builder/new"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
            >
              <Plus className="w-4 h-4" />
              Buat Project Pertama
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((project) => {
              const activeCount = countEnabledFeatures(project.enabled_features);
              const formattedDate = new Date(project.created_at).toLocaleDateString(
                'id-ID',
                {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                }
              );

              const projectSlug =
                project.slug || generateSlug(project.school_name);
              const schoolPortalUrl = `${window.location.origin}/s/${projectSlug}`;
              const parentPortalUrl = `${window.location.origin}/p/${projectSlug}`;

              return (
                <div
                  key={project.id}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:shadow-md hover:border-slate-300 transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <SchoolLogo
                          logoUrl={project.logo_url}
                          schoolName={project.school_name}
                          themeColor={project.theme_color}
                          size="md"
                        />
                        <div className="min-w-0">
                          <h3 className="text-base font-semibold text-slate-900 truncate">
                            {project.school_name}
                          </h3>
                          <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                            <span
                              className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                              style={{ backgroundColor: project.theme_color }}
                            />
                            <span className="font-mono text-[11px] text-slate-500 truncate">
                              /{projectSlug}
                            </span>
                            <span className="inline-flex items-center gap-1 shrink-0">
                              <Calendar className="w-3 h-3" />
                              {formattedDate}
                            </span>
                          </div>
                        </div>
                      </div>

                      <span className="shrink-0 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        {activeCount}/{FEATURE_MODULES.length} Modul
                      </span>
                    </div>

                    {/* 2 Tombol Copy Link Terpisah */}
                    <div className="mt-4 space-y-2 rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span className="text-[11px] font-semibold text-slate-700 truncate">
                            Portal Sekolah (Admin &amp; Guru)
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyLink(`s-${project.id}`, schoolPortalUrl)
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 transition"
                          >
                            {copiedKey === `s-${project.id}` ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                Tersalin
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                Copy Link
                              </>
                            )}
                          </button>
                          <Link
                            to={`/s/${projectSlug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Buka Portal Sekolah"
                            className="p-1 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-indigo-600 hover:bg-slate-100 transition"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Users className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="text-[11px] font-semibold text-slate-700 truncate">
                            Portal Orang Tua (Parents)
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyLink(`p-${project.id}`, parentPortalUrl)
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 transition"
                          >
                            {copiedKey === `p-${project.id}` ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                Tersalin
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                Copy Link
                              </>
                            )}
                          </button>
                          <Link
                            to={`/p/${projectSlug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Buka Portal Orang Tua"
                            className="p-1 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-emerald-600 hover:bg-slate-100 transition"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center gap-2">
                    <Link
                      to={`/s/${projectSlug}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Buka Workspace
                    </Link>

                    <Link
                      to={`/builder/edit/${project.id}`}
                      title="Edit Konfigurasi"
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Edit</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(project)}
                      title="Hapus Project"
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Hapus Project Sekolah?
                </h3>
                <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">
                  Anda yakin ingin menghapus{' '}
                  <span className="font-semibold text-slate-800">
                    {deleteTarget.school_name}
                  </span>
                  ? Seluruh data siswa dan observasi terkait di project ini akan terhapus permanen.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60 transition"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                Ya, Hapus Project
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
