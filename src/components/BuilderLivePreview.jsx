import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CalendarCheck2,
  CalendarRange,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  ExternalLink,
  FolderOpen,
  Globe,
  Home,
  Link2,
  Megaphone,
  MessageSquare,
  Shield,
  Sparkles,
  Sprout,
  Trees,
  UserCheck,
  Users,
} from 'lucide-react';
import { FEATURE_MODULES, isInfoCalendarEnabled } from '../constants/features';
import FeatureIcon from './FeatureIcon';
import SchoolLogo from './SchoolLogo';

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

export default function BuilderLivePreview({
  schoolName,
  slug: customSlug,
  adminEmail,
  themeColor,
  logoUrl,
  enabledFeatures,
}) {
  const [rolePreview, setRolePreview] = useState('admin'); // 'admin' | 'tutor' | 'parent'
  const [parentTab, setParentTab] = useState('portfolio'); // 'portfolio' | 'journal'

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

  const displayName = schoolName?.trim() || 'Citra Alam';
  const slug =
    customSlug?.trim() ||
    displayName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') ||
    'citra-alam';

  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'http://localhost:5173';
  const addressUrl = `${origin}/s/${slug}`;
  const parentPortalEnabled = Boolean(enabledFeatures?.parent_portal);
  const displayAdminEmail = adminEmail?.trim() || `admin@${slug}.sch.id`;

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
          <div className="w-8 hidden sm:block" />
        </div>

        {/* ============================================================
            MODE 1 & 2: PREVIEW ADMIN & PREVIEW GURU (/s/:slug)
           ============================================================ */}
        {rolePreview !== 'parent' ? (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Top Navigation Bar */}
            <div className="bg-white border-b border-slate-200 shrink-0">
              <div className="px-4 h-12 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <SchoolLogo
                    logoUrl={logoUrl}
                    schoolName={displayName}
                    themeColor={themeColor}
                    size="xs"
                  />
                  <span className="text-xs font-bold text-slate-900 truncate">
                    {displayName}
                  </span>
                  <span
                    className={`hidden sm:inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                      rolePreview === 'admin'
                        ? 'bg-indigo-50 border border-indigo-200 text-indigo-700'
                        : 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                    }`}
                  >
                    <Shield className="w-2.5 h-2.5" />
                    {rolePreview === 'admin' ? 'ADMINISTRATOR' : 'TUTOR / GURU'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="hidden sm:inline-block rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-600">
                    {displayName} - Explorer A
                  </span>
                  <span className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-600">
                    ID
                  </span>
                  <span className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-semibold text-rose-700">
                    Keluar
                  </span>
                </div>
              </div>

              {/* Sub-Navigation Tabs */}
              <div className="px-4 border-t border-slate-100 py-1.5 flex items-center gap-1 overflow-x-auto">
                {activeModulesForRole.length === 0 ? (
                  <span className="text-[11px] text-slate-400 italic py-1">
                    Centang minimal 1 modul Portal Sekolah di panel kiri...
                  </span>
                ) : (
                  activeModulesForRole.map((mod) => {
                    const isActive = schoolTab === mod.key;
                    return (
                      <button
                        key={mod.key}
                        type="button"
                        onClick={() => setSchoolTab(mod.key)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap transition ${
                          isActive
                            ? 'text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                        style={
                          isActive ? { backgroundColor: themeColor } : undefined
                        }
                      >
                        <FeatureIcon
                          name={mod.iconName}
                          className="w-3 h-3 shrink-0"
                        />
                        {mod.shortLabel}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Scrollable Content Area */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
              {activeModulesForRole.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
                  Tidak ada modul aktif. Centang modul di panel kiri untuk melihat pratinjau.
                </div>
              ) : (
                <>
                  {schoolTab === 'dashboard' && (
                    <div className="space-y-4">
                      <div
                        className="rounded-xl p-4 text-white"
                        style={{
                          background: `linear-gradient(135deg, ${themeColor} 0%, #1e293b 100%)`,
                        }}
                      >
                        <p className="text-[10px] font-semibold uppercase tracking-wider opacity-80">
                          {rolePreview === 'admin'
                            ? `${displayName} Admin Overview`
                            : `${displayName} Teacher Workspace`}
                        </p>
                        <h4 className="text-sm font-bold mt-0.5">
                          {rolePreview === 'admin'
                            ? `Selamat pagi, ${displayName} Admin!`
                            : 'Selamat pagi, Kak Dinda (Tutor)!'}
                        </h4>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {[
                            '+ Jadwal Hari Ini',
                            '+ Catat Observasi',
                            'Buka Planner',
                            'Learning Journal',
                          ].map((btn, i) => (
                            <span
                              key={btn}
                              className={`rounded-lg px-2 py-1 text-[10px] font-semibold ${
                                i === 0
                                  ? 'bg-white text-slate-900'
                                  : 'bg-white/15 text-white border border-white/25'
                              }`}
                            >
                              {btn}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {[
                          { label: 'Siswa di Kelas', val: '18' },
                          { label: 'Sesi Mingguan', val: '12' },
                          { label: 'Observasi Tercatat', val: '14' },
                          { label: 'Perlu Observasi', val: '4' },
                        ].map((st) => (
                          <div
                            key={st.label}
                            className="rounded-xl border border-slate-200 bg-white p-3"
                          >
                            <p className="text-[10px] text-slate-500 truncate">
                              {st.label}
                            </p>
                            <p className="text-base font-bold text-slate-900 mt-0.5">
                              {st.val}
                            </p>
                          </div>
                        ))}
                      </div>

                      {/* Jadwal Mengajar & Daftar Siswa Siap Observasi */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                          <p className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-indigo-600" />
                            Jadwal Mengajar Hari Ini
                          </p>
                          {[
                            {
                              cls: 'Explorer A',
                              time: '08:30 - 09:45',
                              title: 'Misi 4: Simple Machines & Gear Ratios',
                            },
                            {
                              cls: 'Explorer B',
                              time: '10:15 - 11:30',
                              title: 'Misi 5: Smart Sensor Challenge',
                            },
                          ].map((sch) => (
                            <div
                              key={sch.title}
                              className="rounded-lg bg-slate-50 p-2.5 border border-slate-100"
                            >
                              <div className="flex items-center justify-between">
                                <span
                                  className="rounded px-1.5 py-0.5 text-[9px] font-semibold text-white"
                                  style={{ backgroundColor: themeColor }}
                                >
                                  {sch.cls}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {sch.time}
                                </span>
                              </div>
                              <p className="text-[11px] font-semibold text-slate-800 mt-1">
                                {sch.title}
                              </p>
                            </div>
                          ))}
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                          <p className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                            <ClipboardCheck className="w-3.5 h-3.5 text-amber-600" />
                            Siswa Siap Diobservasi
                          </p>
                          {[
                            { name: 'Danish Faizul Haq', cls: 'Explorer B' },
                            { name: 'Elena Saffira Putri', cls: 'Pioneer C' },
                          ].map((stu) => (
                            <div
                              key={stu.name}
                              className="rounded-lg border border-slate-200 p-2.5 flex items-center justify-between"
                            >
                              <div>
                                <p className="text-[11px] font-semibold text-slate-800">
                                  {stu.name}
                                </p>
                                <p className="text-[10px] text-slate-400">
                                  {stu.cls}
                                </p>
                              </div>
                              <span
                                className="rounded-md px-2 py-1 text-[10px] font-semibold text-white"
                                style={{ backgroundColor: themeColor }}
                              >
                                + Catat
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Khusus Preview Admin: Ringkasan Daftar Akun (Admin, Guru, Orang Tua) */}
                      {rolePreview === 'admin' && (
                        <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <p className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5 text-indigo-600" />
                              Ringkasan Akun Terdaftar (Manage Accounts)
                            </p>
                            <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                              3 Role Aktif
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {[
                              {
                                role: 'ADMIN',
                                name: `Admin ${displayName}`,
                                email: displayAdminEmail,
                              },
                              {
                                role: 'TUTOR',
                                name: 'Kak Dinda Permata',
                                email: `dinda@${slug}.sch.id`,
                              },
                              {
                                role: 'PARENT',
                                name: 'Bapak Hendra (Wali Alya)',
                                email: 'hendra.ortu@gmail.com',
                              },
                            ].map((acc) => (
                              <div
                                key={acc.email}
                                className="rounded-lg border border-slate-200 bg-slate-50 p-2.5"
                              >
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                                  {acc.role}
                                </span>
                                <p className="text-[11px] font-bold text-slate-900 mt-1 truncate">
                                  {acc.name}
                                </p>
                                <p className="text-[10px] text-slate-500 truncate">
                                  {acc.email}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {schoolTab === 'curriculum' && (
                    <div className="space-y-3">
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
                        <p className="text-[11px] font-bold text-slate-900">
                          Daftar Kelas Aktif (Sinkron ke Dropdown Header)
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {['Explorer A', 'Explorer B', 'Pioneer C'].map(
                            (cls) => (
                              <span
                                key={cls}
                                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-slate-700"
                              >
                                {cls}
                              </span>
                            )
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {[
                          {
                            m: 'Misi 3 • Ganjil',
                            t: 'Simple Machines: Levers & Gear Ratios',
                          },
                          {
                            m: 'Misi 4 • Genap',
                            t: 'Energy Transfer & Wind-Powered Cart',
                          },
                          {
                            m: 'Misi 5 • Ganjil',
                            t: 'Smart Sensor & Logic Sequencing',
                          },
                          {
                            m: 'Misi 6 • Genap',
                            t: 'Eco-City Prototype & Pitch',
                          },
                        ].map((u) => (
                          <div
                            key={u.t}
                            className="rounded-xl border border-slate-200 bg-white p-3.5"
                          >
                            <p
                              className="text-[10px] font-bold uppercase"
                              style={{ color: themeColor }}
                            >
                              {u.m}
                            </p>
                            <p className="text-xs font-bold text-slate-900 mt-1">
                              {u.t}
                            </p>
                            <p className="text-[10px] text-slate-500 mt-1">
                              Hands-on STEM Kit • Learning Pathway
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {schoolTab === 'lesson_planner' && (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900">
                          Kalender Lesson Planner (Day / Week / Month / Year)
                        </span>
                        <span
                          className="rounded-lg px-2 py-1 text-[10px] font-semibold text-white"
                          style={{ backgroundColor: themeColor }}
                        >
                          Cetak PDF
                        </span>
                      </div>
                      <div className="grid grid-cols-7 gap-1 text-center text-[10px]">
                        {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(
                          (d) => (
                            <div key={d} className="font-bold text-slate-400 py-1">
                              {d}
                            </div>
                          )
                        )}
                        {Array.from({ length: 21 }, (_, i) => i + 1).map((d) => (
                          <div
                            key={d}
                            className="rounded-lg border border-slate-100 p-1.5 min-h-[46px] text-left"
                          >
                            <span className="font-semibold text-slate-600">
                              {d}
                            </span>
                            {(d === 3 || d === 10 || d === 17) && (
                              <div
                                className="mt-0.5 rounded px-1 py-0.5 text-[8px] font-semibold text-white truncate"
                                style={{ backgroundColor: themeColor }}
                              >
                                Misi {d === 3 ? '1' : d === 10 ? '4' : '6'}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {schoolTab === 'observation_checklist' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-3 gap-2.5">
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <p className="text-[10px] text-slate-500">
                            Siswa Terdaftar
                          </p>
                          <p className="text-base font-bold text-slate-900">5</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <p className="text-[10px] text-slate-500">
                            Catatan Tersimpan
                          </p>
                          <p className="text-base font-bold text-emerald-600">
                            3
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <p className="text-[10px] text-slate-500">
                            Kehadiran
                          </p>
                          <p className="text-xs font-bold text-emerald-700 mt-1">
                            92% Hadir
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {[
                          {
                            name: 'Alya Putri Ramadhani',
                            pct: 85,
                            link: true,
                          },
                          {
                            name: 'Bima Pratama Wijaya',
                            pct: 90,
                            link: false,
                          },
                        ].map((st) => {
                          const r = 22;
                          const circ = 2 * Math.PI * r;
                          const dash = (st.pct / 100) * circ;
                          return (
                            <div
                              key={st.name}
                              className="card-lift rounded-xl border border-slate-200 bg-white p-3 space-y-2.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-900 truncate">
                                  {st.name}
                                </span>
                                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">
                                  Semester 1
                                </span>
                              </div>

                              <div className="flex items-center gap-3">
                                <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                                  <svg width="56" height="56" viewBox="0 0 56 56" className="-rotate-90">
                                    <circle cx="28" cy="28" r={r} fill="none" stroke="#e2e8f0" strokeWidth="7" />
                                    <circle
                                      cx="28"
                                      cy="28"
                                      r={r}
                                      fill="none"
                                      stroke="#059669"
                                      strokeWidth="7"
                                      strokeDasharray={`${dash} ${circ}`}
                                    />
                                  </svg>
                                  <span className="absolute text-[10px] font-extrabold text-slate-900">
                                    {st.pct}%
                                  </span>
                                </div>
                                <div className="space-y-1 text-[10px] flex-1">
                                  <div className="flex items-center justify-between text-emerald-700 font-semibold">
                                    <span className="inline-flex items-center gap-1">
                                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                                      Hadir
                                    </span>
                                    <span>{st.pct}% (17x)</span>
                                  </div>
                                  <div className="flex items-center justify-between text-sky-700 font-semibold">
                                    <span className="inline-flex items-center gap-1">
                                      <span className="w-1.5 h-1.5 rounded-full bg-sky-600" />
                                      Sakit
                                    </span>
                                    <span>{100 - st.pct}% (2x)</span>
                                  </div>
                                  <div className="flex items-center justify-between text-amber-700 font-semibold">
                                    <span className="inline-flex items-center gap-1">
                                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                      Izin
                                    </span>
                                    <span>0% (0x)</span>
                                  </div>
                                  <div className="flex items-center justify-between text-rose-700 font-semibold">
                                    <span className="inline-flex items-center gap-1">
                                      <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                                      Alpha
                                    </span>
                                    <span>0% (0x)</span>
                                  </div>
                                </div>
                              </div>

                              <div className="pt-1 flex items-center justify-between gap-1.5">
                                <span
                                  className="inline-block rounded-lg px-2.5 py-1 text-[10px] font-semibold text-white"
                                  style={{ backgroundColor: themeColor }}
                                >
                                  Absensi &amp; Observasi
                                </span>
                                <span className="inline-flex items-center gap-1 text-[9px] font-medium text-slate-500">
                                  <Link2 className="w-2.5 h-2.5" />
                                  {st.link ? 'GDrive OK' : 'Belum Ada Link'}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {schoolTab === 'learning_journal' && (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                        <div className="flex items-center gap-2.5">
                          <SchoolLogo
                            logoUrl={logoUrl}
                            schoolName={displayName}
                            themeColor={themeColor}
                            size="sm"
                          />
                          <div>
                            <p className="text-[9px] font-bold uppercase text-slate-400">
                              Learning Journal Resmi
                            </p>
                            <p className="text-xs font-bold text-slate-900">
                              {displayName} — Alya Putri Ramadhani
                            </p>
                          </div>
                        </div>
                        <Award
                          className="w-4 h-4"
                          style={{ color: themeColor }}
                        />
                      </div>
                      <div className="rounded-lg bg-slate-50 p-3 border border-slate-100 text-[11px] text-slate-700 space-y-1">
                        <p className="font-bold">Learning Objectives:</p>
                        <p>• Mengembangkan kemampuan berpikir kritis &amp; kreativitas rekayasa.</p>
                        <p>• Melatih kolaborasi tim dalam proyek STEM berbasis misi.</p>
                      </div>
                      <div className="space-y-1.5 text-[11px] text-slate-600">
                        <p className="font-bold text-slate-800">
                          Skills, Abilities &amp; Descriptions:
                        </p>
                        <p>• Keterlibatan Aktif — Sangat Baik</p>
                        <p>• Kreatif &amp; Digital Innovation — Sangat Baik</p>
                        <p>• Problem Solving &amp; Collaboration — Berkembang Pesat</p>
                      </div>
                    </div>
                  )}

                  {schoolTab === 'manage_accounts' && rolePreview === 'admin' && (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          {['Data Admin', 'Data Tutor/Guru', 'Data Orang Tua'].map(
                            (tab, i) => (
                              <span
                                key={tab}
                                className={`rounded-lg px-2.5 py-1 text-[10px] font-semibold ${
                                  i === 0
                                    ? 'text-white'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                                style={
                                  i === 0
                                    ? { backgroundColor: themeColor }
                                    : undefined
                                }
                              >
                                {tab}
                              </span>
                            )
                          )}
                        </div>
                        <span
                          className="rounded-lg px-2.5 py-1 text-[10px] font-semibold text-white"
                          style={{ backgroundColor: themeColor }}
                        >
                          + Tambah Akun
                        </span>
                      </div>

                      <div className="space-y-2">
                        {[
                          {
                            role: 'ADMIN',
                            name: `Admin ${displayName}`,
                            email: displayAdminEmail,
                          },
                          {
                            role: 'TUTOR',
                            name: 'Kak Dinda Permata (Explorer A)',
                            email: `dinda@${slug}.sch.id`,
                          },
                          {
                            role: 'PARENT',
                            name: 'Bapak Hendra (Wali Alya)',
                            email: 'hendra.ortu@gmail.com',
                          },
                        ].map((acc) => (
                          <div
                            key={acc.email}
                            className="rounded-lg border border-slate-200 p-2.5 flex items-center justify-between"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className="w-7 h-7 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                                style={{ backgroundColor: themeColor }}
                              >
                                <UserCheck className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 truncate">
                                  {acc.name}
                                </p>
                                <p className="text-[10px] text-slate-500 truncate">
                                  {acc.email}
                                </p>
                              </div>
                            </div>
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-700 shrink-0">
                              {acc.role}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {schoolTab === 'info_calendar' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          <CalendarRange className="w-4 h-4 text-indigo-600" />
                          Info &amp; Kalender Sekolah
                        </span>
                        {rolePreview === 'admin' ? (
                          <div className="flex items-center gap-1.5">
                            <span className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700">
                              + Buat Pengumuman
                            </span>
                            <span
                              className="rounded-lg px-2 py-1 text-[10px] font-semibold text-white"
                              style={{ backgroundColor: themeColor }}
                            >
                              + Tambah Agenda
                            </span>
                          </div>
                        ) : (
                          <span className="text-[10px] font-semibold text-slate-400">
                            View-Only
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <div className="sm:col-span-7 rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                          <p className="text-[11px] font-bold text-slate-800">
                            Kalender Akademik 1 Semester
                          </p>
                          <div className="grid grid-cols-2 gap-1.5">
                            {[
                              { tag: 'Libur Sekolah', title: 'Libur Nasional', bg: 'bg-rose-50 text-rose-700' },
                              { tag: 'Ujian', title: 'Evaluasi Semester', bg: 'bg-amber-50 text-amber-700' },
                              { tag: 'Rapat', title: 'Rapat Orang Tua', bg: 'bg-indigo-50 text-indigo-700' },
                              { tag: 'Acara Khusus', title: 'STEM Expo Day', bg: 'bg-emerald-50 text-emerald-700' },
                            ].map((ev) => (
                              <div key={ev.title} className="rounded-lg border border-slate-200 p-2 space-y-0.5">
                                <span className={`rounded-full px-1.5 py-0.5 text-[8px] font-bold ${ev.bg}`}>
                                  {ev.tag}
                                </span>
                                <p className="text-[10px] font-bold text-slate-900 truncate">{ev.title}</p>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="sm:col-span-5 rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                          <p className="text-[11px] font-bold text-slate-800 flex items-center gap-1">
                            <Megaphone className="w-3 h-3 text-indigo-600" />
                            Pengumuman Sekolah
                          </p>
                          <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-2.5 space-y-1">
                            <span className="rounded-full bg-rose-50 px-1.5 py-0.5 text-[8px] font-bold text-rose-700">
                              Penting • Pinned
                            </span>
                            <p className="text-[10px] font-bold text-slate-900">
                              Pembagian Rapor &amp; Showcase
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ) : (
          /* ============================================================
             MODE 3: PREVIEW ORANG TUA (PARENT PORTAL)
             ============================================================ */
          <div className="flex-1 flex flex-col min-h-0">
            {!parentPortalEnabled ? (
              <div className="flex-1 flex items-center justify-center p-8 text-center">
                <div className="max-w-sm rounded-2xl border border-dashed border-slate-300 bg-white p-6 space-y-2">
                  <Globe className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-800">
                    Parent Portal Dinonaktifkan
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Centang modul <strong>Parent Portal (/p/:slug)</strong> di panel kiri untuk mengaktifkan tampilan Orang Tua ini.
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Parent Portal Top Bar (2 Tabs: Child Portfolio & Learning Journal) */}
                <div className="bg-white border-b border-slate-200 px-4 h-12 flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <SchoolLogo
                      logoUrl={logoUrl}
                      schoolName={displayName}
                      themeColor={themeColor}
                      size="xs"
                    />
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {displayName}
                    </span>
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[9px] font-bold text-emerald-700 uppercase shrink-0">
                      PARENT PORTAL
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                      <button
                        type="button"
                        onClick={() => setParentTab('portfolio')}
                        className={`px-2.5 py-1 rounded-md text-[10px] font-semibold transition ${
                          parentTab === 'portfolio'
                            ? 'text-white shadow-xs'
                            : 'text-slate-600'
                        }`}
                        style={
                          parentTab === 'portfolio'
                            ? { backgroundColor: themeColor }
                            : undefined
                        }
                      >
                        Portofolio &amp; Rapor
                      </button>
                      {isInfoCalendarEnabled(enabledFeatures) && (
                        <button
                          type="button"
                          onClick={() => setParentTab('info_calendar')}
                          className={`px-2.5 py-1 rounded-md text-[10px] font-semibold transition ${
                            parentTab === 'info_calendar'
                              ? 'text-white shadow-xs'
                              : 'text-slate-600'
                          }`}
                          style={
                            parentTab === 'info_calendar'
                              ? { backgroundColor: themeColor }
                              : undefined
                          }
                        >
                          Info &amp; Kalender
                        </button>
                      )}
                    </div>
                    <span className="hidden sm:inline-block rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-semibold text-rose-700">
                      Keluar
                    </span>
                  </div>
                </div>

                {/* Scrollable Parent Portal Body */}
                <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5">
                  {parentTab === 'portfolio' ? (
                    <>
                      {/* Header Profil Anak */}
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-10 h-10 rounded-xl text-white font-bold text-sm flex items-center justify-center shrink-0"
                            style={{ backgroundColor: themeColor }}
                          >
                            AP
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-900">
                                Alya Putri Ramadhani
                              </span>
                              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[9px] font-semibold text-indigo-700">
                                Portofolio &amp; Rapor
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500">
                              Kelas Explorer A • {displayName}
                            </p>
                          </div>
                        </div>

                        <span className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[10px] font-semibold text-slate-700">
                          <Download className="w-3 h-3" />
                          Unduh PDF
                        </span>
                      </div>

                      {/* 3 Kartu Ringkasan */}
                      <div className="grid grid-cols-3 gap-2.5">
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <p className="text-[10px] text-slate-500">
                            Catatan Observasi
                          </p>
                          <p className="text-sm font-bold text-slate-900 mt-0.5">
                            4
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <p className="text-[10px] text-slate-500">
                            Misi Selesai
                          </p>
                          <p className="text-sm font-bold text-indigo-600 mt-0.5">
                            4 / 12
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <p className="text-[10px] text-slate-500">
                            Lingkungan
                          </p>
                          <p className="text-[11px] font-bold text-slate-900 mt-0.5 flex items-center gap-1">
                            <Trees className="w-3.5 h-3.5 text-emerald-600" />
                            STEM Lab
                          </p>
                        </div>
                      </div>

                      {/* Kartu Kehadiran & Rekap Semester (Sinkron dari Absensi & Observasi) */}
                      {enabledFeatures?.observation_checklist !== false && (
                        <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-900 flex items-center gap-1.5">
                              <CalendarCheck2 className="w-3.5 h-3.5 text-indigo-600" />
                              Persentase Kehadiran — Semester 1
                            </span>
                            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[9px] font-bold text-emerald-700">
                              85% Hadir
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] font-bold">
                            <div className="rounded-lg bg-emerald-50 text-emerald-800 py-1">Hadir: 85% (17x)</div>
                            <div className="rounded-lg bg-sky-50 text-sky-800 py-1">Sakit: 10% (2x)</div>
                            <div className="rounded-lg bg-amber-50 text-amber-800 py-1">Izin: 5% (1x)</div>
                            <div className="rounded-lg bg-rose-50 text-rose-800 py-1">Alpha: 0% (0x)</div>
                          </div>
                        </div>
                      )}

                      {/* 2 Kolom: Progress Summary & Learning Garden */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <div className="sm:col-span-7 rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
                          <p className="text-[11px] font-bold text-slate-900 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                            Ringkasan Perkembangan Belajar
                          </p>
                          <p className="text-[11px] text-slate-600 leading-relaxed">
                            Ananda sangat antusias menyelesaikan tantangan logika dasar dan aktif berdiskusi bersama kelompoknya.
                          </p>
                          <div className="pt-1 space-y-1.5">
                            <div className="flex justify-between text-[10px] font-semibold text-slate-600">
                              <span>Skill Ladder: Exploring &amp; Building</span>
                              <span>78%</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: '78%',
                                  backgroundColor: themeColor,
                                }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="sm:col-span-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 flex flex-col justify-between">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-emerald-900 flex items-center gap-1">
                              <Sprout className="w-3.5 h-3.5 text-emerald-600" />
                              Learning Garden
                            </span>
                            <span className="text-[9px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-full">
                              Stage 2/4
                            </span>
                          </div>
                          <p className="text-[10px] text-emerald-700 mt-3">
                            Tanaman tumbuh subur seiring 4 misi yang telah diselesaikan!
                          </p>
                        </div>
                      </div>

                      {/* Weekend Extension & Message Admin */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 space-y-1">
                          <p className="text-[11px] font-bold text-slate-900 flex items-center gap-1.5">
                            <Home className="w-3.5 h-3.5 text-amber-600" />
                            Aktivitas Akhir Pekan di Rumah
                          </p>
                          <p className="text-[10px] text-slate-600">
                            Ajak ananda membuat jembatan mini dari stik es krim dan uji kekuatannya!
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1">
                          <p className="text-[11px] font-bold text-slate-900 flex items-center gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                            Kirim Pesan ke Tim Admin
                          </p>
                          <p className="text-[10px] text-slate-500">
                            Orang tua dapat langsung menghubungi fasilitator sekolah.
                          </p>
                        </div>
                      </div>

                      {/* Rapor Resmi & Evaluasi Observasi (Terpadu dari Learning Journal) */}
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-900 flex items-center gap-1.5">
                            <Award className="w-3.5 h-3.5 text-indigo-600" />
                            Learning Journal Resmi (View-Only)
                          </span>
                          <span className="text-[9px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                            Dipublikasikan
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-600 leading-relaxed">
                          Keterlibatan Aktif, Kreativitas, Digital Innovation, &amp; Problem Solving tercatat sangat baik selama sesi berlangsung.
                        </p>
                      </div>

                      {/* Dokumentasi Google Drive */}
                      <div className="rounded-xl border border-slate-200 bg-white p-3 flex items-center justify-between">
                        <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-700">
                          <FolderOpen className="w-3.5 h-3.5 text-indigo-600" />
                          Dokumentasi Misi 4 (Google Drive)
                        </div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-600">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <ExternalLink className="w-3 h-3" />
                        </span>
                      </div>
                    </>
                  ) : parentTab === 'info_calendar' ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                      <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <CalendarRange className="w-4 h-4 text-indigo-600" />
                        Info &amp; Kalender Sekolah (View-Only)
                      </p>
                      <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-3 space-y-1">
                        <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[9px] font-bold text-rose-700">
                          Penting • Pinned
                        </span>
                        <p className="text-xs font-bold text-slate-900">
                          Jadwal Pembagian Rapor &amp; STEM Showcase
                        </p>
                      </div>
                      <div className="rounded-lg border border-slate-200 p-3 space-y-1">
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-700">
                          Acara Khusus
                        </span>
                        <p className="text-xs font-bold text-slate-900">
                          STEM Expo Day — Akhir Semester
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                      <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                        <SchoolLogo
                          logoUrl={logoUrl}
                          schoolName={displayName}
                          themeColor={themeColor}
                          size="sm"
                        />
                        <div>
                          <p className="text-[9px] font-bold uppercase text-slate-400">
                            Learning Journal Resmi
                          </p>
                          <p className="text-xs font-bold text-slate-900">
                            {displayName} — Alya Putri Ramadhani
                          </p>
                        </div>
                      </div>
                      <div className="space-y-1.5 text-[11px] text-slate-600">
                        <p className="font-semibold text-slate-800">
                          Skills, Abilities &amp; Descriptions:
                        </p>
                        <p>• Keterlibatan Aktif — Sangat Baik</p>
                        <p>• Kreatif &amp; Digital Innovation — Sangat Baik</p>
                        <p>• Problem Solving &amp; Collaboration — Berkembang Pesat</p>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
