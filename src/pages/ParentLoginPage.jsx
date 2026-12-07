import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2, Lock, Mail, Users } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import SchoolLogo from '../components/SchoolLogo';

export default function ParentLoginPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, signIn } = useAuth();

  const [project, setProject] = useState(null);
  const [loadingProject, setLoadingProject] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let mounted = true;
    const loadSchool = async () => {
      const { data } = await supabase
        .from('school_projects')
        .select('*')
        .eq('slug', slug)
        .single();

      if (!mounted) return;
      setProject(data || null);
      setLoadingProject(false);
    };
    loadSchool();
    return () => {
      mounted = false;
    };
  }, [slug]);

  useEffect(() => {
    if (user && project) {
      navigate(`/p/${slug}`, { replace: true });
    }
  }, [user, project, slug, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Email dan password wajib diisi.');
      return;
    }

    setSubmitting(true);
    const { data: authData, error: authError } = await signIn(
      email.trim(),
      password
    );

    if (authError) {
      setSubmitting(false);
      setError('Email atau password tidak sesuai. Pastikan akun sudah didaftarkan oleh Admin sekolah.');
      return;
    }

    // Verifikasi apakah akun terdaftar di sekolah ini
    if (project && authData?.user) {
      const isOwner = project.user_id === authData.user.id;
      if (!isOwner) {
        const { data: acc } = await supabase
          .from('school_accounts')
          .select('id, role')
          .eq('project_id', project.id)
          .eq('auth_user_id', authData.user.id)
          .maybeSingle();

        if (!acc) {
          await supabase.auth.signOut();
          setSubmitting(false);
          setError('Akun ini tidak terdaftar pada Parent Portal sekolah ini.');
          return;
        }
      }
    }

    setSubmitting(false);
    navigate(`/p/${slug}`, { replace: true });
  };

  if (loadingProject) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900">
            Sekolah Tidak Ditemukan
          </h1>
          <p className="text-sm text-slate-500">
            Tautan Parent Portal (/p/{slug}) tidak valid.
          </p>
        </div>
      </div>
    );
  }

  const themeColor = project.theme_color || '#4f46e5';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center">
          <SchoolLogo
            logoUrl={project.logo_url}
            schoolName={project.school_name}
            themeColor={themeColor}
            size="lg"
          />
        </div>
        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold tracking-wider text-emerald-700 uppercase">
          <Users className="w-3.5 h-3.5" />
          Login Khusus Orang Tua
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
          {project.school_name}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Masuk dengan akun Orang Tua yang telah didaftarkan Admin untuk melihat portofolio &amp; rapor anak Anda.
        </p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm ring-1 ring-slate-200 rounded-2xl sm:px-8">
          {error && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Orang Tua
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ortu@gmail.com"
                  className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60 transition"
              style={{ backgroundColor: themeColor }}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Memverifikasi...
                </>
              ) : (
                <>
                  Masuk ke Parent Portal
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
