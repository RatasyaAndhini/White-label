import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Globe,
  ImagePlus,
  Loader2,
  Palette,
  Rocket,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { supabase, supabaseAuthCreator } from '../lib/supabase';
import {
  DEFAULT_ENABLED_FEATURES,
  FEATURE_MODULES,
  THEME_PRESETS,
} from '../constants/features';
import { generateSlug } from '../utils/slug';
import { formatTitleCaseInput, toTitleCase } from '../utils/text';
import FeatureIcon from '../components/FeatureIcon';
import SchoolLogo from '../components/SchoolLogo';
import LanguageToggleButton from '../components/LanguageToggleButton';
import PasswordInput from '../components/PasswordInput';
import BuilderLivePreview from '../components/BuilderLivePreview';

export default function BuilderPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { lang } = useLanguage();
  const isEn = lang === 'EN';

  const [schoolName, setSchoolName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [themeColor, setThemeColor] = useState('#4f46e5');
  const [logoUrl, setLogoUrl] = useState('');
  const [logoPreview, setLogoPreview] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [enabledFeatures, setEnabledFeatures] = useState(
    DEFAULT_ENABLED_FEATURES
  );

  // Akun Admin Awal Sekolah
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [existingAdmins, setExistingAdmins] = useState([]);
  const [creatingFallbackAdmin, setCreatingFallbackAdmin] = useState(false);
  const [adminSuccessMsg, setAdminSuccessMsg] = useState('');

  const [loadingProject, setLoadingProject] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEditMode || !user) return;

    let mounted = true;
    const loadProject = async () => {
      setLoadingProject(true);
      const { data, error: fetchError } = await supabase
        .from('school_projects')
        .select('*')
        .eq('id', id)
        .eq('user_id', user.id)
        .single();

      if (!mounted) return;
      if (fetchError || !data) {
        setError('Project tidak ditemukan atau Anda tidak memiliki akses.');
        setLoadingProject(false);
        return;
      }

      setSchoolName(data.school_name || '');
      setSlug(data.slug || generateSlug(data.school_name || ''));
      setSlugTouched(true);
      setThemeColor(data.theme_color || '#4f46e5');
      setLogoUrl(data.logo_url || '');
      setLogoPreview(data.logo_url || '');
      setEnabledFeatures({
        ...DEFAULT_ENABLED_FEATURES,
        ...(data.enabled_features || {}),
      });

      const { data: adminRows } = await supabase
        .from('school_accounts')
        .select('*')
        .eq('project_id', id)
        .eq('role', 'ADMIN');
      if (mounted) {
        setExistingAdmins(adminRows || []);
      }

      setLoadingProject(false);
    };

    loadProject();
    return () => {
      mounted = false;
    };
  }, [id, isEditMode, user]);

  useEffect(() => {
    return () => {
      if (logoPreview && logoPreview.startsWith('blob:')) {
        URL.revokeObjectURL(logoPreview);
      }
    };
  }, [logoPreview]);

  const handleSchoolNameChange = (value) => {
    const formatted = formatTitleCaseInput(value);
    setSchoolName(formatted);
    if (!slugTouched) {
      setSlug(generateSlug(formatted));
    }
  };

  const handleSlugChange = (value) => {
    setSlugTouched(true);
    setSlug(generateSlug(value));
  };

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('File logo harus berupa gambar (PNG, JPG, SVG, atau WEBP).');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError('Ukuran file logo maksimal 2 MB.');
      return;
    }

    setError('');
    setLogoFile(file);
    const localUrl = URL.createObjectURL(file);
    setLogoPreview(localUrl);
  };

  const toggleFeature = (key) => {
    setEnabledFeatures((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const uploadLogoToStorage = async () => {
    if (!logoFile || !user) return logoUrl;

    const ext = logoFile.name.split('.').pop() || 'png';
    const filePath = `${user.id}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('school-logos')
      .upload(filePath, logoFile, { upsert: true });

    if (uploadError) {
      throw new Error(`Gagal mengunggah logo: ${uploadError.message}`);
    }

    const { data: publicUrlData } = supabase.storage
      .from('school-logos')
      .getPublicUrl(filePath);

    return publicUrlData?.publicUrl || '';
  };

  const handleCreateAdminAccount = async (targetProjectId, targetSchoolName) => {
    const cleanEmail = adminEmail.trim();
    if (!cleanEmail || adminPassword.length < 6) {
      throw new Error('Email Admin dan Password Admin (minimal 6 karakter) wajib diisi.');
    }

    const { data: authData } = await supabaseAuthCreator.auth.signUp({
      email: cleanEmail,
      password: adminPassword,
      options: {
        data: {
          full_name: `Admin ${targetSchoolName}`,
          school_role: 'ADMIN',
          project_id: targetProjectId,
        },
      },
    });

    const { data: insertedAdmin, error: accErr } = await supabase
      .from('school_accounts')
      .insert({
        project_id: targetProjectId,
        auth_user_id: authData?.user?.id || null,
        full_name: `Admin ${targetSchoolName}`,
        email: cleanEmail,
        password: adminPassword,
        role: 'ADMIN',
      })
      .select()
      .single();

    if (accErr) throw accErr;
    return insertedAdmin;
  };

  const handleFallbackCreateAdmin = async () => {
    setError('');
    setAdminSuccessMsg('');
    setCreatingFallbackAdmin(true);
    try {
      const created = await handleCreateAdminAccount(
        id,
        schoolName.trim() || 'Sekolah'
      );
      setExistingAdmins((prev) => [...prev, created]);
      setAdminEmail('');
      setAdminPassword('');
      setAdminSuccessMsg('Akun Admin awal berhasil dibuat!');
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingFallbackAdmin(false);
    }
  };

  const handleSaveAndPublish = async () => {
    setError('');
    const formattedSchoolName = toTitleCase(schoolName);
    if (!formattedSchoolName) {
      setError('Nama Sekolah wajib diisi sebelum mempublikasikan project.');
      return;
    }

    const cleanSlug = generateSlug(slug || formattedSchoolName);
    if (!cleanSlug) {
      setError('Slug URL sekolah wajib diisi dengan huruf atau angka.');
      return;
    }

    if (!isEditMode && (!adminEmail.trim() || adminPassword.length < 6)) {
      setError(
        'Email Admin Sekolah dan Password Admin Sekolah (minimal 6 karakter) wajib diisi untuk login pertama kali ke /s/' +
          cleanSlug
      );
      return;
    }

    setSaving(true);
    try {
      const finalLogoUrl = await uploadLogoToStorage();

      if (isEditMode) {
        const { error: updateError } = await supabase
          .from('school_projects')
          .update({
            school_name: formattedSchoolName,
            slug: cleanSlug,
            theme_color: themeColor,
            logo_url: finalLogoUrl || null,
            enabled_features: { ...enabledFeatures, parent_portal: true },
          })
          .eq('id', id)
          .eq('user_id', user.id);

        if (updateError) {
          if (updateError.code === '23505') {
            throw new Error(
              `Slug "${cleanSlug}" sudah dipakai sekolah lain. Silakan ubah slug URL.`
            );
          }
          throw updateError;
        }
        navigate(`/s/${cleanSlug}`);
      } else {
        const { data: created, error: insertError } = await supabase
          .from('school_projects')
          .insert({
            user_id: user.id,
            school_name: formattedSchoolName,
            slug: cleanSlug,
            theme_color: themeColor,
            logo_url: finalLogoUrl || null,
            enabled_features: { ...enabledFeatures, parent_portal: true },
          })
          .select()
          .single();

        if (insertError) {
          if (insertError.code === '23505') {
            throw new Error(
              `Slug "${cleanSlug}" sudah dipakai sekolah lain. Silakan ubah slug URL.`
            );
          }
          throw insertError;
        }

        await handleCreateAdminAccount(created.id, formattedSchoolName);
        navigate(`/s/${created.slug}`);
      }
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan saat menyimpan project.');
    } finally {
      setSaving(false);
    }
  };

  if (loadingProject) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
          <p className="text-sm text-slate-500">Memuat konfigurasi project...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:h-screen bg-slate-50 flex flex-col lg:overflow-hidden">
      {/* Top Action Header */}
      <header className="shrink-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Dashboard
            </Link>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {isEditMode
                  ? isEn
                    ? 'Edit School Configuration'
                    : 'Edit Konfigurasi Sekolah'
                  : isEn
                    ? 'Create New School Project'
                    : 'Buat Project Sekolah Baru'}
              </h1>
              <p className="hidden sm:block text-xs text-slate-500">
                {isEn
                  ? 'Configure branding, URL slug & modules on the left — instant preview on the right'
                  : 'Atur branding, URL slug, & modul di kiri — lihat hasil instan di kanan'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageToggleButton />
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveAndPublish}
              className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 shrink-0"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {isEn ? 'Saving...' : 'Menyimpan...'}
                </>
              ) : (
                <>
                  <Rocket className="w-4 h-4" />
                  {isEn
                    ? 'Save & Publish Project'
                    : 'Simpan & Publikasikan Project'}
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Split-Pane Dual Independent Scroll Content */}
      <main className="flex-1 min-h-0 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-5 flex flex-col lg:overflow-hidden">
        {error && (
          <div className="mb-4 shrink-0 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-6 lg:overflow-hidden">
          {/* Panel Kiri — Form Konfigurasi Sekolah (Scroll Independen) */}
          <div className="w-full lg:w-[38%] xl:w-[36%] lg:max-w-[440px] shrink-0 lg:h-full lg:overflow-y-auto lg:pr-2 space-y-6 pb-6">
            {/* Section 1: Identitas Sekolah */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  1. Identitas Sekolah &amp; URL Slug
                </h2>
              </div>

              {/* Nama Sekolah */}
              <div>
                <label
                  htmlFor="school-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Nama Sekolah / Lembaga
                </label>
                <input
                  id="school-name"
                  type="text"
                  value={schoolName}
                  onChange={(e) => handleSchoolNameChange(e.target.value)}
                  onBlur={() => setSchoolName((prev) => toTitleCase(prev))}
                  placeholder="Contoh: Citra Alam"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              {/* URL Slug */}
              <div>
                <label
                  htmlFor="school-slug"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Slug URL Unik (Otomatis / Bisa Diedit)
                </label>
                <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 overflow-hidden focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
                  <span className="px-3 py-2.5 text-xs font-mono text-slate-500 border-r border-slate-200 flex items-center gap-1.5 shrink-0">
                    <Globe className="w-3.5 h-3.5 text-slate-400" />
                    /s/
                  </span>
                  <input
                    id="school-slug"
                    type="text"
                    value={slug}
                    onChange={(e) => handleSlugChange(e.target.value)}
                    placeholder="citra-alam"
                    className="w-full bg-white px-3 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  URL Resmi Portal Sekolah (Admin, Guru &amp; Orang Tua):{' '}
                  <code className="text-indigo-600">/s/{slug || 'slug-sekolah'}</code>
                </p>
              </div>

              {/* Logo Sekolah Upload */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Logo Sekolah
                </label>
                <div className="flex items-center gap-4">
                  <SchoolLogo
                    logoUrl={logoPreview}
                    schoolName={schoolName || 'Sekolah'}
                    themeColor={themeColor}
                    size="lg"
                  />
                  <div className="flex-1">
                    <label
                      htmlFor="logo-upload"
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer transition"
                    >
                      <ImagePlus className="w-4 h-4 text-indigo-600" />
                      {logoPreview ? 'Ganti Logo' : 'Upload Logo'}
                    </label>
                    <input
                      id="logo-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleLogoChange}
                      className="hidden"
                    />
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      PNG, JPG, atau SVG (maks. 2 MB). Disimpan ke Supabase Storage.
                    </p>
                  </div>
                </div>
              </div>

              {/* Primary Color Picker */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Warna Tema Utama (Primary Color)
                </label>
                <div className="flex flex-wrap items-center gap-2.5">
                  {THEME_PRESETS.map((preset) => {
                    const selected =
                      themeColor.toLowerCase() === preset.value.toLowerCase();
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => setThemeColor(preset.value)}
                        title={preset.name}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition ring-offset-2 ${
                          selected ? 'ring-2 ring-slate-900 scale-105' : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: preset.value }}
                      >
                        {selected && <Check className="w-4 h-4 text-white" />}
                      </button>
                    );
                  })}

                  <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-100">
                    <Palette className="w-3.5 h-3.5 text-slate-500" />
                    <input
                      type="color"
                      value={themeColor}
                      onChange={(e) => setThemeColor(e.target.value)}
                      className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                    />
                    <span className="font-mono text-[11px] uppercase">
                      {themeColor}
                    </span>
                  </label>
                </div>
              </div>
            </section>

            {/* Section 2: Akun Admin Awal Sekolah */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  2. Akun Admin Awal Sekolah (Login /s/{slug || 'slug'})
                </h2>
              </div>

              {adminSuccessMsg && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                  {adminSuccessMsg}
                </div>
              )}

              {isEditMode && existingAdmins.length > 0 ? (
                <div className="space-y-2.5">
                  <p className="text-xs text-slate-500">
                    Akun Admin terdaftar untuk login ke portal sekolah ini:
                  </p>
                  {existingAdmins.map((adm) => (
                    <div
                      key={adm.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1"
                    >
                      <p className="font-bold text-slate-900">{adm.full_name}</p>
                      <p className="text-slate-600">
                        Email: <span className="font-mono font-semibold">{adm.email}</span>
                      </p>
                      {adm.password && (
                        <p className="text-slate-600">
                          Password: <span className="font-mono font-semibold">{adm.password}</span>
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-slate-500">
                    {isEditMode
                      ? 'Project ini belum memiliki akun Admin di school_accounts. Buat akun Admin awal agar bisa login ke /s/' +
                        (slug || 'slug') +
                        '.'
                      : 'Digunakan untuk login pertama kali ke portal sekolah (/s/' +
                        (slug || 'slug') +
                        ').'}
                  </p>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Admin Sekolah
                    </label>
                    <input
                      type="email"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin@sekolah.sch.id"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Password Admin Sekolah
                    </label>
                    <PasswordInput
                      minLength={6}
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                    />
                  </div>

                  {isEditMode && (
                    <button
                      type="button"
                      disabled={creatingFallbackAdmin}
                      onClick={handleFallbackCreateAdmin}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {creatingFallbackAdmin && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      )}
                      Buat Akun Admin Awal
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* Section 3: Checklist Modul Fitur */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-900">
                  3. Checklist Modul Fitur
                </h2>
                <span className="text-xs font-medium text-indigo-600">
                  {FEATURE_MODULES.filter(
                    (m) => m.key !== 'parent_portal' && Boolean(enabledFeatures[m.key])
                  ).length}{' '}
                  dipilih
                </span>
              </div>

              <div className="space-y-2.5">
                {FEATURE_MODULES.filter((mod) => mod.key !== 'parent_portal').map((mod) => {
                  const checked = Boolean(enabledFeatures[mod.key]);
                  return (
                    <label
                      key={mod.key}
                      className={`flex items-start gap-3.5 rounded-xl border p-3.5 cursor-pointer transition ${
                        checked
                          ? 'border-indigo-300 bg-indigo-50/40 ring-1 ring-indigo-200'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFeature(mod.key)}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <FeatureIcon
                            name={mod.iconName}
                            className={`w-4 h-4 shrink-0 ${
                              checked ? 'text-indigo-600' : 'text-slate-400'
                            }`}
                          />
                          <span className="text-sm font-semibold text-slate-900">
                            {mod.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                          {mod.description}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Panel Kanan — Live Visual Preview (Scroll Independen) */}
          <div className="flex-1 min-w-0 lg:h-full flex flex-col min-h-[540px] lg:min-h-0 lg:overflow-hidden">
            <BuilderLivePreview
              schoolName={schoolName}
              slug={slug}
              adminEmail={adminEmail || existingAdmins[0]?.email}
              themeColor={themeColor}
              logoUrl={logoPreview}
              enabledFeatures={enabledFeatures}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
