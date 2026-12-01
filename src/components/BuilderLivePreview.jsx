import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  ExternalLink,
  FolderOpen,
  Globe,
  Link2,
  Shield,
  Sparkles,
  Sprout,
  Trees,
} from 'lucide-react';
import { FEATURE_MODULES } from '../constants/features';
import FeatureIcon from './FeatureIcon';
import SchoolLogo from './SchoolLogo';

const SCHOOL_MODULE_KEYS = new Set([
  'dashboard',
  'curriculum',
  'lesson_planner',
  'observation_checklist',
  'learning_journal',
  'manage_accounts',
]);

export default function BuilderLivePreview({
  schoolName,
  slug: customSlug,
  themeColor,
  logoUrl,
  enabledFeatures,
}) {
  const [portalMode, setPortalMode] = useState('school'); // 'school' | 'parent'
  const [parentTab, setParentTab] = useState('portfolio'); // 'portfolio' | 'journal'

  const activeSchoolModules = useMemo(
    () =>
      FEATURE_MODULES.filter(
        (mod) => SCHOOL_MODULE_KEYS.has(mod.key) && enabledFeatures?.[mod.key]
      ),
    [enabledFeatures]
  );

  const [schoolTab, setSchoolTab] = useState(
    activeSchoolModules[0]?.key || 'empty'
  );

  useEffect(() => {
    if (activeSchoolModules.length === 0) {
      setSchoolTab('empty');
      return;
    }
    if (!activeSchoolModules.some((m) => m.key === schoolTab)) {
      setSchoolTab(activeSchoolModules[0].key);
    }
  }, [activeSchoolModules, schoolTab]);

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
  const addressUrl =
    portalMode === 'school' ? `${origin}/s/${slug}` : `${origin}/p/${slug}`;

  const parentPortalEnabled = Boolean(enabledFeatures?.parent_portal);

  return (
    <div className="flex flex-col h-full">
      {/* Top Switcher Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Live Visual Preview
          </span>
        </div>

        {/* Dual Portal Switcher */}
        <div className="inline-flex rounded-xl bg-slate-200/80 p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setPortalMode('school')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition ${
              portalMode === 'school'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Preview Portal Sekolah (/s/:slug)
          </button>
          <button
            type="button"
            onClick={() => setPortalMode('parent')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition ${
              portalMode === 'parent'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Preview Parent Portal (/p/:slug)
          </button>
        </div>
      </div>

      {/* Browser Mockup Frame */}
      <div className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 shadow-lg overflow-hidden flex flex-col min-h-[580px]">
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
            MODE 1: PREVIEW PORTAL SEKOLAH (/s/:slug)
           ============================================================ */}
        {portalMode === 'school' ? (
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
                  <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[9px] font-bold text-indigo-700 uppercase">
                    <Shield className="w-2.5 h-2.5" />
                    ADMINISTRATOR
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="hidden sm:inline-block rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-600">
                    {displayName} - Yellow
                  </span>
                  <span className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-600">
                    ID
                  </span>
                  <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[9px] font-bold">
                    <span className="rounded-md bg-white px-1.5 py-0.5 text-slate-900 shadow-xs">
                      Admin
                    </span>
                    <span className="px-1.5 py-0.5 text-slate-500">Guru</span>
                  </div>
                </div>
              </div>

              {/* Sub-Navigation Tabs */}
              <div className="px-4 border-t border-slate-100 py-1.5 flex items-center gap-1 overflow-x-auto">
                {activeSchoolModules.length === 0 ? (
                  <span className="text-[11px] text-slate-400 italic py-1">
                    Centang minimal 1 modul Portal Sekolah di panel kiri...
                  </span>
                ) : (
                  activeSchoolModules.map((mod) => {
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

            {/* Content Area */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4">
              {activeSchoolModules.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
                  Tidak ada modul aktif. Centang modul di panel kiri untuk melihat pratinjau.
                </div>
              ) : (
                <>
                  {schoolTab === 'dashboard' && (
                    <div className="space-y-3.5">
                      <div
                        className="rounded-xl p-4 text-white"
                        style={{
                          background: `linear-gradient(135deg, ${themeColor} 0%, #1e293b 100%)`,
                        }}
                      >
                        <p className="text-[10px] font-semibold uppercase tracking-wider opacity-80">
                          {displayName} STEM Workspace
                        </p>
                        <h4 className="text-sm font-bold mt-0.5">
                          Good morning, {displayName} Admin!
                        </h4>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {[
                            '+ Schedule Today',
                            '+ Log Observation',
                            'Open Planner',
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
                          { label: 'Children in Class', val: '18' },
                          { label: 'Weekly Lessons', val: '12' },
                          { label: 'Observations Logged', val: '14' },
                          { label: 'Needs Observation', val: '4' },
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

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                          <p className="text-[11px] font-bold text-slate-800">
                            Today&apos;s Exploration Schedule
                          </p>
                          <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                            <span
                              className="inline-block rounded px-1.5 py-0.5 text-[9px] font-semibold text-white"
                              style={{ backgroundColor: themeColor }}
                            >
                              Explorer A
                            </span>
                            <p className="text-[11px] font-semibold text-slate-800 mt-1">
                              Misi 4: Simple Machines &amp; Gear Ratios
                            </p>
                          </div>
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                          <p className="text-[11px] font-bold text-slate-800">
                            Needs Observation
                          </p>
                          <div className="rounded-lg border border-slate-200 p-2 flex items-center justify-between">
                            <div>
                              <p className="text-[11px] font-semibold text-slate-800">
                                Danish Faizul Haq
                              </p>
                              <p className="text-[10px] text-slate-400">
                                Explorer B
                              </p>
                            </div>
                            <span
                              className="rounded-md px-2 py-1 text-[10px] font-semibold text-white"
                              style={{ backgroundColor: themeColor }}
                            >
                              + Log
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {schoolTab === 'curriculum' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { label: 'Level 0 - Green', color: '#10b981' },
                          { label: 'Level 1 - Yellow', color: '#eab308' },
                          { label: 'Level 2 - Red', color: '#ef4444' },
                          { label: 'Level 3 - Blue', color: '#3b82f6' },
                        ].map((lvl) => (
                          <span
                            key={lvl.label}
                            className="rounded-full px-2.5 py-1 text-[10px] font-semibold text-white"
                            style={{ backgroundColor: lvl.color }}
                          >
                            {lvl.label}
                          </span>
                        ))}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {[
                          {
                            m: 'Misi 3 • Odd',
                            t: 'Simple Machines: Levers & Gear Ratios',
                          },
                          {
                            m: 'Misi 4 • Even',
                            t: 'Energy Transfer & Wind-Powered Cart',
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
                          Kalender Lesson Planner (Month View)
                        </span>
                        <span
                          className="rounded-lg px-2 py-1 text-[10px] font-semibold text-white"
                          style={{ backgroundColor: themeColor }}
                        >
                          Print PDF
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
                        {Array.from({ length: 14 }, (_, i) => i + 1).map((d) => (
                          <div
                            key={d}
                            className="rounded-lg border border-slate-100 p-1.5 min-h-[42px] text-left"
                          >
                            <span className="font-semibold text-slate-600">
                              {d}
                            </span>
                            {(d === 3 || d === 10) && (
                              <div
                                className="mt-0.5 rounded px-1 py-0.5 text-[8px] font-semibold text-white truncate"
                                style={{ backgroundColor: themeColor }}
                              >
                                Misi {d === 3 ? '1' : '4'}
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
                            Children listed
                          </p>
                          <p className="text-base font-bold text-slate-900">5</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <p className="text-[10px] text-slate-500">
                            Notes logged
                          </p>
                          <p className="text-base font-bold text-emerald-600">
                            3
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <p className="text-[10px] text-slate-500">
                            Attendance
                          </p>
                          <p className="text-xs font-bold text-emerald-700 mt-1">
                            92% Present
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {[
                          {
                            name: 'Alya Putri Ramadhani',
                            misi: 'Misi 4',
                            link: true,
                          },
                          {
                            name: 'Bima Pratama Wijaya',
                            misi: 'Misi 3',
                            link: false,
                          },
                        ].map((st) => (
                          <div
                            key={st.name}
                            className="rounded-xl border border-slate-200 bg-white p-3 space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-900">
                                {st.name}
                              </span>
                              <span className="text-[10px] font-semibold text-indigo-600">
                                {st.misi}
                              </span>
                            </div>
                            <span
                              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-medium ${
                                st.link
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              <Link2 className="w-2.5 h-2.5" />
                              {st.link
                                ? 'Link GDrive Lengkap'
                                : 'Belum Ada Link GDrive'}
                            </span>
                            <div className="pt-1">
                              <span
                                className="inline-block rounded-lg px-2.5 py-1 text-[10px] font-semibold text-white"
                                style={{ backgroundColor: themeColor }}
                              >
                                Let&apos;s observe
                              </span>
                            </div>
                          </div>
                        ))}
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
                              Official Learning Journal
                            </p>
                            <p className="text-xs font-bold text-slate-900">
                              {displayName} — Alya Putri
                            </p>
                          </div>
                        </div>
                        <Award
                          className="w-4 h-4"
                          style={{ color: themeColor }}
                        />
                      </div>
                      <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100 text-[11px] text-slate-700">
                        <span className="font-bold">Learning Objectives:</span>{' '}
                        Keterlibatan Aktif, Kreatif, Digital Innovation &amp;
                        Inquiry, Problem Solving, Collaboration.
                      </div>
                    </div>
                  )}

                  {schoolTab === 'manage_accounts' && (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                      <div className="flex items-center gap-2">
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
                      <div className="rounded-lg border border-slate-200 p-2.5 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            Admin {displayName}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            admin@{slug}.sch.id
                          </p>
                        </div>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Active
                        </span>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ) : (
          /* ============================================================
             MODE 2: PREVIEW PARENT PORTAL (/p/:slug)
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
                    Centang modul <strong>Parent Portal (/p/:slug)</strong> di panel kiri untuk mengaktifkan halaman khusus Orang Tua ini.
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

                  <div className="inline-flex rounded-lg bg-slate-100 p-0.5 shrink-0">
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
                      Child Portfolio
                    </button>
                    <button
                      type="button"
                      onClick={() => setParentTab('journal')}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-semibold transition ${
                        parentTab === 'journal'
                          ? 'text-white shadow-xs'
                          : 'text-slate-600'
                      }`}
                      style={
                        parentTab === 'journal'
                          ? { backgroundColor: themeColor }
                          : undefined
                      }
                    >
                      Learning Journal
                    </button>
                  </div>
                </div>

                {/* Parent Portal Body */}
                <div className="flex-1 p-4 overflow-y-auto space-y-3.5">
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
                                Child Portfolio
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500">
                              Kelas Explorer A • {displayName}
                            </p>
                          </div>
                        </div>

                        <span className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[10px] font-semibold text-slate-700">
                          <Download className="w-3 h-3" />
                          PDF
                        </span>
                      </div>

                      {/* 3 Kartu Ringkasan */}
                      <div className="grid grid-cols-3 gap-2.5">
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <p className="text-[10px] text-slate-500">
                            Observation notes
                          </p>
                          <p className="text-sm font-bold text-slate-900 mt-0.5">
                            4
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <p className="text-[10px] text-slate-500">
                            Completed missions
                          </p>
                          <p className="text-sm font-bold text-indigo-600 mt-0.5">
                            4 / 12
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <p className="text-[10px] text-slate-500">
                            Environment
                          </p>
                          <p className="text-[11px] font-bold text-slate-900 mt-0.5 flex items-center gap-1">
                            <Trees className="w-3.5 h-3.5 text-emerald-600" />
                            STEM Lab
                          </p>
                        </div>
                      </div>

                      {/* 2 Kolom: Progress Summary & Learning Garden */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <div className="sm:col-span-7 rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
                          <p className="text-[11px] font-bold text-slate-900 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                            Learning Progress Summary
                          </p>
                          <p className="text-[11px] text-slate-600 leading-relaxed">
                            Ananda sangat antusias menyelesaikan tantangan logika dasar dan aktif berdiskusi dalam kelompok.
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
                            Official Learning Journal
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
