import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Calendar,
  CalendarRange,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  Globe,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Shield,
  Users,
} from 'lucide-react';
import { supabase, supabaseAuthCreator } from '../lib/supabase';
import { isInfoCalendarEnabled } from '../constants/features';
import { useLanguage } from '../context/LanguageContext';
import { validateEmail } from '../utils/validation';
import SchoolLogo from '../components/SchoolLogo';
import PasswordInput from '../components/PasswordInput';
import PortalDashboardTab from '../components/portal/PortalDashboardTab';
import PortalCurriculumTab from '../components/portal/PortalCurriculumTab';
import PortalLessonPlannerTab from '../components/portal/PortalLessonPlannerTab';
import PortalObservationTab from '../components/portal/PortalObservationTab';
import PortalLearningJournalTab from '../components/portal/PortalLearningJournalTab';
import PortalInfoCalendarTab from '../components/portal/PortalInfoCalendarTab';
import PortalManageAccountsTab from '../components/portal/PortalManageAccountsTab';
import ParentPortalPage from './ParentPortalPage';

function readStoredSchoolSession(slug) {
  try {
    const raw = localStorage.getItem(`school_session_${slug}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.id && parsed.role && parsed.project_id) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export default function SchoolPortalPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { lang, toggleLanguage, t } = useLanguage();
  const isEn = lang === 'EN';

  // Sesi khusus sekolah di localStorage (nilai awal wajib null jika belum login di /s/:slug)
  const [schoolSession, setSchoolSession] = useState(() =>
    readStoredSchoolSession(slug)
  );

  const [project, setProject] = useState(null);
  const [classes, setClasses] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [students, setStudents] = useState([]);
  const [observations, setObservations] = useState([]);
  const [journals, setJournals] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [curriculumMissions, setCurriculumMissions] = useState([]);
  const [lessonPlans, setLessonPlans] = useState([]);

  const [loadingProject, setLoadingProject] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState('');

  // Login & Parent Self-Activation form state
  const isActivateParam = searchParams.get('activate') === '1';
  const activateEmailParam = searchParams.get('email') || '';

  const [activationMode, setActivationMode] = useState(isActivateParam);
  const [loginEmail, setLoginEmail] = useState(activateEmailParam);
  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [activationSuccess, setActivationSuccess] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [selectedClass, setSelectedClass] = useState('ALL');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [quickObserveStudentId, setQuickObserveStudentId] = useState(null);

  // Sync session jika slug berubah
  useEffect(() => {
    setSchoolSession(readStoredSchoolSession(slug));
  }, [slug]);

  // 1. Load school branding by slug (aman untuk halaman login sebelum masuk)
  useEffect(() => {
    let mounted = true;
    const loadSchoolBranding = async () => {
      setLoadingProject(true);
      setError('');

      const { data: projectData, error: projError } = await supabase
        .from('school_projects')
        .select('*')
        .eq('slug', slug)
        .single();

      if (!mounted) return;
      if (projError || !projectData) {
        setError('Portal sekolah dengan slug tersebut tidak ditemukan.');
        setProject(null);
      } else {
        setProject(projectData);
      }
      setLoadingProject(false);
    };

    loadSchoolBranding();
    return () => {
      mounted = false;
    };
  }, [slug]);

  // Normalize role dari schoolSession
  const normalizedRole = useMemo(() => {
    const r = String(schoolSession?.role || '').toUpperCase();
    if (r === 'ADMIN') return 'ADMIN';
    if (r === 'TUTOR' || r === 'GURU') return 'GURU';
    if (r === 'PARENT' || r === 'ORANG_TUA') return 'PARENT';
    return null;
  }, [schoolSession]);

  // 2. Hanya load data portal jika schoolSession sudah valid & bukan PARENT
  const loadWorkspaceData = useCallback(async () => {
    if (!project || !schoolSession || normalizedRole === 'PARENT') {
      return;
    }

    setLoadingData(true);
    const [
      { data: classesData },
      { data: accountsData },
      { data: studentsData },
      { data: obsData },
      { data: journalsData },
      { data: recData },
      { data: annData },
      { data: calData },
      { data: missionsData },
      { data: plansData },
    ] = await Promise.all([
      supabase
        .from('classes')
        .select('*')
        .eq('project_id', project.id)
        .order('class_name', { ascending: true }),
      supabase
        .from('school_accounts')
        .select('*')
        .eq('project_id', project.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('students')
        .select('*')
        .eq('project_id', project.id)
        .order('student_name', { ascending: true }),
      supabase
        .from('student_observations')
        .select('*')
        .eq('project_id', project.id)
        .order('updated_at', { ascending: false }),
      supabase
        .from('learning_journals')
        .select('*')
        .eq('project_id', project.id),
      supabase
        .from('daily_attendance_records')
        .select('*')
        .eq('project_id', project.id)
        .order('attendance_date', { ascending: false }),
      supabase
        .from('school_announcements')
        .select('*')
        .eq('project_id', project.id)
        .order('published_at', { ascending: false }),
      supabase
        .from('academic_calendar_events')
        .select('*')
        .eq('project_id', project.id)
        .order('event_date', { ascending: true }),
      supabase
        .from('curriculum_missions')
        .select('*')
        .eq('project_id', project.id)
        .order('created_at', { ascending: true }),
      supabase
        .from('lesson_plans')
        .select('*')
        .eq('project_id', project.id)
        .order('plan_date', { ascending: true }),
    ]);

    let finalMissions = missionsData || [];
    if (finalMissions.length === 0) {
      const defaultMissions = [
        {
          project_id: project.id,
          mission_number: 'Misi 1',
          semester: 'Ganjil',
          title: 'Exploring Shapes, Balance & Simple Towers',
          description:
            'Siswa mengenal prinsip keseimbangan dan struktur dasar melalui eksperimen menara balok STEM secara kolaboratif.',
          canva_url: '',
          drive_video_url: '',
        },
        {
          project_id: project.id,
          mission_number: 'Misi 2',
          semester: 'Genap',
          title: 'Push, Pull & Motion Ramp Discovery',
          description:
            'Mengamati pengaruh kemiringan lintasan terhadap kecepatan gerak benda dan mencatat hasil pengamatan.',
          canva_url: '',
          drive_video_url: '',
        },
        {
          project_id: project.id,
          mission_number: 'Misi 3',
          semester: 'Ganjil',
          title: 'Simple Machines: Levers & Gear Ratios',
          description:
            'Membangun mekanisme pengungkit dan roda gigi sederhana untuk menyelesaikan tantangan angkat beban.',
          canva_url: '',
          drive_video_url: '',
        },
      ];
      const { data: seededMissions } = await supabase
        .from('curriculum_missions')
        .insert(defaultMissions)
        .select();
      finalMissions = seededMissions || defaultMissions.map((m, i) => ({ ...m, id: `local-m-${i}` }));
    }

    setClasses(classesData || []);
    setAccounts(accountsData || []);
    setStudents(studentsData || []);
    setObservations(obsData || []);
    setJournals(journalsData || []);
    setAttendanceRecords(recData || []);
    setAnnouncements(annData || []);
    setCalendarEvents(calData || []);
    setCurriculumMissions(finalMissions);
    setLessonPlans(plansData || []);
    setLoadingData(false);
  }, [project, schoolSession, normalizedRole]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  // Supabase Realtime untuk sinkronisasi card "Perlu Observasi" & data observasi secara langsung
  useEffect(() => {
    if (!project || !schoolSession || normalizedRole === 'PARENT') return;

    const channel = supabase
      .channel(`school-obs-realtime-${project.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'student_observations',
          filter: `project_id=eq.${project.id}`,
        },
        async () => {
          const { data } = await supabase
            .from('student_observations')
            .select('*')
            .eq('project_id', project.id)
            .order('updated_at', { ascending: false });
          if (data) setObservations(data);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [project, schoolSession, normalizedRole]);

  const classOptions = useMemo(() => {
    return classes.map((c) => c.class_name).filter(Boolean);
  }, [classes]);

  const subNavTabs = useMemo(() => {
    if (!project) return [];
    const features = project.enabled_features || {};
    const tabs = [];

    if (features.dashboard !== false) {
      tabs.push({
        key: 'dashboard',
        label: t('tabDashboard'),
        icon: LayoutDashboard,
      });
    }
    if (features.curriculum !== false) {
      tabs.push({
        key: 'curriculum',
        label: t('tabCurriculum'),
        icon: BookOpen,
      });
    }
    if (features.lesson_planner !== false) {
      tabs.push({
        key: 'planner',
        label: t('tabPlanner'),
        icon: Calendar,
      });
    }
    if (
      features.observation_checklist !== false ||
      features.daily_attendance !== false
    ) {
      tabs.push({
        key: 'observation',
        label: t('tabObservation'),
        icon: ClipboardCheck,
      });
    }
    if (features.learning_journal !== false) {
      tabs.push({
        key: 'journal',
        label: t('tabJournal'),
        icon: FileSpreadsheet,
      });
    }
    if (isInfoCalendarEnabled(features)) {
      tabs.push({
        key: 'info_calendar',
        label: t('tabInfoCalendar'),
        icon: CalendarRange,
      });
    }
    if (normalizedRole === 'ADMIN' && features.manage_accounts !== false) {
      tabs.push({
        key: 'accounts',
        label: t('tabAccounts'),
        icon: Users,
      });
    }
    return tabs;
  }, [project, normalizedRole, t]);

  useEffect(() => {
    if (subNavTabs.length > 0 && !subNavTabs.some((t) => t.key === activeTab)) {
      setActiveTab(subNavTabs[0].key);
    }
  }, [subNavTabs, activeTab]);

  // Validasi login murni terhadap tabel school_accounts milik project.id ini
  const handleSchoolLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setActivationSuccess('');
    const trimmedEmail = loginEmail.trim();

    const emailCheck = validateEmail(trimmedEmail, isEn);
    if (!emailCheck.valid) {
      setLoginError(emailCheck.error);
      return;
    }

    if (!loginPassword) {
      setLoginError(
        isEn ? 'Password is required.' : 'Password wajib diisi.'
      );
      return;
    }

    setLoggingIn(true);
    try {
      const { data: accountRow, error: accErr } = await supabase
        .from('school_accounts')
        .select('*')
        .eq('project_id', project.id)
        .ilike('email', trimmedEmail)
        .maybeSingle();

      if (accErr || !accountRow) {
        setLoggingIn(false);
        setLoginError(
          isEn
            ? 'Invalid email or password, or account not registered at this school.'
            : 'Email atau password salah, atau akun tidak terdaftar di sekolah ini.'
        );
        return;
      }

      // Jika akun Orang Tua belum pernah diaktivasi (password masih kosong)
      if (accountRow.role === 'PARENT' && (!accountRow.password || accountRow.password.length === 0)) {
        setLoggingIn(false);
        setLoginError(
          isEn
            ? 'Your parent account is not activated yet. Please click "Parent Account Activation" below to set your password.'
            : 'Akun orang tua Anda belum diaktivasi. Silakan klik "Aktivasi Akun Orang Tua" di bawah untuk membuat kata sandi.'
        );
        return;
      }

      let isPasswordValid = false;
      if (accountRow.password && accountRow.password.length > 0) {
        isPasswordValid = accountRow.password === loginPassword;
      } else {
        // Fallback jika akun lama belum menyimpan kolom password
        const { error: authCheckErr } =
          await supabaseAuthCreator.auth.signInWithPassword({
            email: trimmedEmail,
            password: loginPassword,
          });
        isPasswordValid = !authCheckErr;
      }

      if (!isPasswordValid) {
        setLoggingIn(false);
        setLoginError(
          isEn
            ? 'Invalid email or password, or account not registered at this school.'
            : 'Email atau password salah, atau akun tidak terdaftar di sekolah ini.'
        );
        return;
      }

      const sessionPayload = {
        id: accountRow.id,
        project_id: accountRow.project_id,
        auth_user_id: accountRow.auth_user_id,
        full_name: accountRow.full_name,
        email: accountRow.email,
        role: accountRow.role,
        assigned_class_id: accountRow.assigned_class_id,
        assigned_class_name: accountRow.assigned_class_name,
      };

      localStorage.setItem(
        `school_session_${slug}`,
        JSON.stringify(sessionPayload)
      );
      setSchoolSession(sessionPayload);
      setLoginPassword('');
    } catch {
      setLoginError(
        isEn
          ? 'An error occurred while verifying your account.'
          : 'Terjadi kesalahan saat memverifikasi akun.'
      );
    } finally {
      setLoggingIn(false);
    }
  };

  // Aktivasi Mandiri Orang Tua: verifikasi email terdaftar lalu atur kata sandi sendiri
  const handleParentActivate = async (e) => {
    e.preventDefault();
    setLoginError('');
    setActivationSuccess('');
    const trimmedEmail = loginEmail.trim();

    const emailCheck = validateEmail(trimmedEmail, isEn);
    if (!emailCheck.valid) {
      setLoginError(emailCheck.error);
      return;
    }

    if (loginPassword.length < 6) {
      setLoginError(
        isEn
          ? 'Password must be at least 6 characters.'
          : 'Kata sandi minimal 6 karakter.'
      );
      return;
    }

    if (loginPassword !== confirmPassword) {
      setLoginError(
        isEn
          ? 'Password confirmation does not match.'
          : 'Konfirmasi kata sandi tidak cocok.'
      );
      return;
    }

    setLoggingIn(true);
    try {
      const { data: accountRow, error: accErr } = await supabase
        .from('school_accounts')
        .select('*')
        .eq('project_id', project.id)
        .ilike('email', trimmedEmail)
        .eq('role', 'PARENT')
        .maybeSingle();

      if (accErr || !accountRow) {
        setLoggingIn(false);
        setLoginError(
          isEn
            ? 'Parent email not found in this school. Please contact your school Admin.'
            : 'Email orang tua tidak ditemukan di sekolah ini. Hubungi Admin sekolah.'
        );
        return;
      }

      // Daftarkan ke Supabase Auth (jika belum ada) agar sinkron
      let authUserId = accountRow.auth_user_id || null;
      if (!authUserId) {
        const { data: authData } = await supabaseAuthCreator.auth.signUp({
          email: trimmedEmail,
          password: loginPassword,
          options: {
            data: {
              full_name: accountRow.full_name,
              school_role: 'PARENT',
              project_id: project.id,
            },
          },
        });
        authUserId = authData?.user?.id || null;
      }

      // Simpan password baru ke school_accounts
      await supabase
        .from('school_accounts')
        .update({
          password: loginPassword,
          auth_user_id: authUserId,
        })
        .eq('id', accountRow.id);

      // Pastikan relasi parent_student ter-update auth_user_id-nya agar sinkron penuh
      if (authUserId) {
        await supabase
          .from('parent_student')
          .update({ parent_auth_user_id: authUserId })
          .eq('project_id', project.id)
          .eq('parent_account_id', accountRow.id);
      }

      const sessionPayload = {
        id: accountRow.id,
        project_id: accountRow.project_id,
        auth_user_id: authUserId,
        full_name: accountRow.full_name,
        email: accountRow.email,
        role: accountRow.role,
        assigned_class_id: accountRow.assigned_class_id,
        assigned_class_name: accountRow.assigned_class_name,
      };

      localStorage.setItem(
        `school_session_${slug}`,
        JSON.stringify(sessionPayload)
      );
      setSchoolSession(sessionPayload);
      setLoginPassword('');
      setConfirmPassword('');
      setActivationMode(false);
    } catch {
      setLoginError(
        isEn
          ? 'Failed to activate parent account.'
          : 'Gagal mengaktivasi akun orang tua.'
      );
    } finally {
      setLoggingIn(false);
    }
  };

  // Reset seluruh input form login setiap kali schoolSession berubah menjadi null
  useEffect(() => {
    if (!schoolSession && !isActivateParam) {
      setLoginEmail('');
      setLoginPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setLoginError('');
    }
  }, [schoolSession, isActivateParam]);

  const handleSchoolLogout = () => {
    localStorage.removeItem(`school_session_${slug}`);
    setSchoolSession(null);
    setActivationMode(false);
    setLoginEmail('');
    setLoginPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setLoginError('');
    setActivationSuccess('');
    navigate(`/s/${slug}`, { replace: true });
  };

  const handleQuickLogStudent = (studentId) => {
    setQuickObserveStudentId(studentId);
    setActiveTab('observation');
  };

  if (loadingProject) {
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
            to="/login"
            className="inline-block mt-2 text-xs font-semibold text-indigo-600 hover:underline"
          >
            Masuk ke Report Sekolah by Plego
          </Link>
        </div>
      </div>
    );
  }

  const themeColor = project.theme_color || '#4f46e5';

  // GUARD PALING ATAS: Wajib tampilkan Halaman Login Sekolah jika belum ada schoolSession
  if (!schoolSession || schoolSession.project_id !== project.id) {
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
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            {project.school_name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {activationMode
              ? isEn
                ? 'Activate your Parent account and set your own password'
                : 'Aktivasi akun Orang Tua dan atur kata sandi Anda sendiri'
              : isEn
                ? 'Sign in as Admin, Tutor, or Parent'
                : 'Masuk sebagai Admin, Guru/Tutor, atau Orang Tua'}
          </p>
        </div>

        <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-6 shadow-sm ring-1 ring-slate-200 rounded-2xl sm:px-8">
            {loginError && (
              <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            {activationSuccess && (
              <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{activationSuccess}</span>
              </div>
            )}

            <form
              onSubmit={activationMode ? handleParentActivate : handleSchoolLogin}
              autoComplete="off"
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    name="school-login-email"
                    required
                    autoComplete="off"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="email@sekolah.com"
                    className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {activationMode
                    ? isEn
                      ? 'Create New Password (min. 6 chars)'
                      : 'Buat Kata Sandi Baru (min. 6 karakter)'
                    : 'Password'}
                </label>
                <PasswordInput
                  name="school-login-password"
                  required
                  autoComplete="new-password"
                  visible={showPassword}
                  onToggleVisible={() => setShowPassword((prev) => !prev)}
                  leftIcon={Lock}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              {activationMode && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isEn ? 'Confirm Password' : 'Konfirmasi Kata Sandi'}
                  </label>
                  <PasswordInput
                    name="school-activate-confirm"
                    required
                    autoComplete="new-password"
                    visible={showPassword}
                    onToggleVisible={() => setShowPassword((prev) => !prev)}
                    leftIcon={Lock}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loggingIn}
                className="btn-tactile w-full mt-2 flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
                style={{ backgroundColor: themeColor }}
              >
                {loggingIn ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {isEn ? 'Verifying...' : 'Memverifikasi...'}
                  </>
                ) : (
                  <>
                    {activationMode
                      ? isEn
                        ? 'Activate & Sign In'
                        : 'Aktivasi & Masuk'
                      : isEn
                        ? 'Sign In'
                        : 'Masuk'}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-slate-100 text-center">
              <button
                type="button"
                onClick={() => {
                  setLoginError('');
                  setActivationSuccess('');
                  setLoginPassword('');
                  setConfirmPassword('');
                  setActivationMode((prev) => !prev);
                }}
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                {activationMode
                  ? isEn
                    ? 'Already have a password? Back to Sign In'
                    : 'Sudah punya kata sandi? Kembali ke Masuk'
                  : t('parentSelfActivateBtn')}
              </button>
            </div>
          </div>
          <p className="mt-6 text-center text-xs text-slate-400">
            Powered by Plego
          </p>
        </div>
      </div>
    );
  }

  // Jika Role adalah PARENT, arahkan ke tampilan Parent Portal
  if (normalizedRole === 'PARENT') {
    return (
      <ParentPortalPage
        embeddedProject={project}
        embeddedSession={schoolSession}
        onEmbeddedLogout={handleSchoolLogout}
      />
    );
  }

  if (loadingData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
          <p className="text-sm text-slate-500">Menyiapkan ruang kerja...</p>
        </div>
      </div>
    );
  }

  // Tampilan Portal Sekolah (Role ADMIN & GURU)
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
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
                    normalizedRole === 'ADMIN'
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  <Shield className="w-3 h-3" />
                  {normalizedRole === 'ADMIN' ? t('roleAdmin') : t('roleTutor')}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {schoolSession.full_name} ({schoolSession.email})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="hidden md:block rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="ALL">
                {t('classView')}: {t('allClasses')}
              </option>
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>
                  {project.school_name} - {cls}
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

            <button
              type="button"
              onClick={handleSchoolLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t('logout')}</span>
            </button>
          </div>
        </div>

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
                  className={`btn-tactile inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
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

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7">
        <div key={activeTab} className="animate-fadeInUp">
        {subNavTabs.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-sm text-slate-600">
              Belum ada modul Portal Sekolah yang diaktifkan pada project ini.
            </p>
          </div>
        )}

        {activeTab === 'dashboard' &&
          subNavTabs.some((t) => t.key === 'dashboard') && (
            <PortalDashboardTab
              role={normalizedRole}
              schoolName={project.school_name}
              themeColor={themeColor}
              students={students}
              observations={observations}
              lessonPlans={lessonPlans}
              selectedClass={selectedClass}
              onNavigateTab={setActiveTab}
              onQuickLogStudent={handleQuickLogStudent}
            />
          )}

        {activeTab === 'curriculum' && (
          <PortalCurriculumTab
            projectId={project.id}
            themeColor={themeColor}
            classes={classes}
            missions={curriculumMissions}
            selectedClass={selectedClass}
            onSelectClass={setSelectedClass}
            canEditMissions={
              normalizedRole === 'ADMIN' || normalizedRole === 'GURU'
            }
            onClassAdded={(newCls) =>
              setClasses((prev) =>
                [...prev, newCls].sort((a, b) =>
                  a.class_name.localeCompare(b.class_name)
                )
              )
            }
            onClassDeleted={(clsId) =>
              setClasses((prev) => prev.filter((c) => c.id !== clsId))
            }
            onMissionAdded={(newM) =>
              setCurriculumMissions((prev) => [...prev, newM])
            }
            onMissionUpdated={(updM) =>
              setCurriculumMissions((prev) =>
                prev.map((m) => (m.id === updM.id ? updM : m))
              )
            }
          />
        )}

        {activeTab === 'planner' && (
          <PortalLessonPlannerTab
            projectId={project.id}
            themeColor={themeColor}
            classes={classes}
            missions={curriculumMissions}
            lessonPlans={lessonPlans}
            selectedClass={selectedClass}
            authorId={schoolSession.id}
            authorName={schoolSession.full_name}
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
            onPlanUpdated={(updatedPlan) =>
              setLessonPlans((prev) =>
                prev
                  .map((p) => (p.id === updatedPlan.id ? updatedPlan : p))
                  .sort((a, b) =>
                    String(a.plan_date || '').localeCompare(
                      String(b.plan_date || '')
                    )
                  )
              )
            }
            onPlanDeleted={(planId) =>
              setLessonPlans((prev) => prev.filter((p) => p.id !== planId))
            }
          />
        )}

        {activeTab === 'observation' && (
          <PortalObservationTab
            projectId={project.id}
            themeColor={themeColor}
            classes={classes}
            missions={curriculumMissions}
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
            projectId={project.id}
            schoolName={project.school_name}
            logoUrl={project.logo_url}
            themeColor={themeColor}
            students={students}
            observations={observations}
            missions={curriculumMissions}
            attendanceRecords={attendanceRecords}
            journals={journals}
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

        {activeTab === 'info_calendar' && (
          <PortalInfoCalendarTab
            projectId={project.id}
            themeColor={themeColor}
            announcements={announcements}
            events={calendarEvents}
            canEdit={normalizedRole === 'ADMIN' || normalizedRole === 'GURU'}
            authorName={schoolSession.full_name}
            onAnnouncementAdded={(item) =>
              setAnnouncements((prev) => [item, ...prev])
            }
            onAnnouncementUpdated={(item) =>
              setAnnouncements((prev) =>
                prev.map((a) => (a.id === item.id ? item : a))
              )
            }
            onAnnouncementDeleted={(id) =>
              setAnnouncements((prev) => prev.filter((a) => a.id !== id))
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
              setCalendarEvents((prev) => prev.filter((e) => e.id !== id))
            }
          />
        )}

        {activeTab === 'accounts' && normalizedRole === 'ADMIN' && (
          <PortalManageAccountsTab
            projectId={project.id}
            schoolSlug={slug}
            themeColor={themeColor}
            accounts={accounts}
            classes={classes}
            onAccountAdded={(newAcc) =>
              setAccounts((prev) => [newAcc, ...prev])
            }
            onAccountUpdated={(updatedAcc) =>
              setAccounts((prev) =>
                prev.map((a) => (a.id === updatedAcc.id ? updatedAcc : a))
              )
            }
            onAccountDeleted={(accId) =>
              setAccounts((prev) => prev.filter((a) => a.id !== accId))
            }
          />
        )}
        </div>
      </main>
      <footer className="py-4 text-center text-xs text-slate-400 print:hidden">
        Powered by Plego
      </footer>
    </div>
  );
}
