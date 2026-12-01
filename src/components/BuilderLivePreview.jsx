import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Search,
  Sparkles,
} from 'lucide-react';
import { FEATURE_MODULES } from '../constants/features';
import FeatureIcon from './FeatureIcon';
import SchoolLogo from './SchoolLogo';

export default function BuilderLivePreview({
  schoolName,
  slug: customSlug,
  themeColor,
  logoUrl,
  enabledFeatures,
}) {
  const activeModules = FEATURE_MODULES.filter(
    (mod) => enabledFeatures?.[mod.key]
  );
  const [previewTab, setPreviewTab] = useState(
    activeModules[0]?.key || 'empty'
  );

  useEffect(() => {
    if (activeModules.length === 0) {
      setPreviewTab('empty');
      return;
    }
    if (!activeModules.some((m) => m.key === previewTab)) {
      setPreviewTab(activeModules[0].key);
    }
  }, [activeModules, previewTab]);

  const displayName = schoolName?.trim() || 'Sekolah Nusantara Digital';
  const slug =
    customSlug?.trim() ||
    displayName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Live Visual Preview
          </span>
        </div>
        <span className="text-xs text-slate-400">
          {activeModules.length} modul aktif
        </span>
      </div>

      {/* Browser Mockup Frame */}
      <div className="flex-1 rounded-2xl border border-slate-200 bg-white shadow-lg overflow-hidden flex flex-col min-h-[540px]">
        {/* Browser Chrome */}
        <div className="bg-slate-100 border-b border-slate-200 px-4 py-2.5 flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          </div>
          <div className="flex-1 max-w-md mx-auto bg-white border border-slate-200 rounded-lg px-3 py-1 flex items-center gap-2 text-[11px] text-slate-500">
            <Globe className="w-3 h-3 text-slate-400 shrink-0" />
            <span className="truncate">
              {typeof window !== 'undefined' ? window.location.origin : 'https://eduforge.app'}/s/{slug || 'sekolah'}
            </span>
          </div>
          <div className="w-10" />
        </div>

        {/* Simulated App Body */}
        <div className="flex-1 flex min-h-0 bg-slate-50">
          {/* Simulated Sidebar */}
          <aside className="w-52 bg-white border-r border-slate-200 p-3.5 flex flex-col justify-between shrink-0">
            <div>
              {/* School Brand */}
              <div className="flex items-center gap-2.5 pb-3.5 mb-3.5 border-b border-slate-100">
                <SchoolLogo
                  logoUrl={logoUrl}
                  schoolName={displayName}
                  themeColor={themeColor}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {displayName}
                  </p>
                  <p className="text-[10px] text-slate-400">School Workspace</p>
                </div>
              </div>

              {/* Dynamic Navigation */}
              <p className="px-2 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Menu Modul
              </p>
              {activeModules.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 p-3 text-center text-[11px] text-slate-400">
                  Centang minimal 1 modul di panel kiri
                </div>
              ) : (
                <nav className="space-y-1">
                  {activeModules.map((mod) => {
                    const isActive = previewTab === mod.key;
                    return (
                      <button
                        key={mod.key}
                        type="button"
                        onClick={() => setPreviewTab(mod.key)}
                        className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs font-medium transition ${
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
                          className="w-3.5 h-3.5 shrink-0"
                        />
                        <span className="truncate">{mod.shortLabel}</span>
                      </button>
                    );
                  })}
                </nav>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100">
              <div className="rounded-lg bg-slate-50 p-2 flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded-full text-[10px] font-bold text-white flex items-center justify-center shrink-0"
                  style={{ backgroundColor: themeColor }}
                >
                  G
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-slate-700 truncate">
                    Admin Sekolah
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">Online</p>
                </div>
              </div>
            </div>
          </aside>

          {/* Simulated Content Area */}
          <div className="flex-1 p-5 overflow-y-auto">
            {/* Top Header */}
            <div className="flex items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {activeModules.find((m) => m.key === previewTab)?.label ||
                    'Belum Ada Modul Dipilih'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Pratinjau antarmuka {displayName}
                </p>
              </div>
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold text-white"
                style={{ backgroundColor: themeColor }}
              >
                <Sparkles className="w-3 h-3" />
                Live Theme
              </span>
            </div>

            {/* Dynamic Widget Preview based on active tab / enabled modules */}
            {activeModules.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <p className="text-xs font-medium text-slate-500">
                  Pilih fitur di sebelah kiri untuk melihat pratinjau widget secara real-time.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {previewTab === 'observasi_rapor' && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl p-2.5">
                      <Search className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-[11px] text-slate-400">
                        Cari siswa atau filter kelas...
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {['Alya Putri — Misi 4', 'Bima Pratama — Misi 3'].map(
                        (item, idx) => (
                          <div
                            key={item}
                            className="rounded-xl border border-slate-200 bg-white p-3"
                          >
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="text-xs font-semibold text-slate-800">
                                {item.split(' — ')[0]}
                              </span>
                              <span className="rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[10px] font-medium">
                                Hadir
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500">
                              Progres: {item.split(' — ')[1]}
                            </p>
                            <div className="mt-2 flex items-center gap-1 text-[10px] font-medium text-emerald-600">
                              <CheckCircle2 className="w-3 h-3" />
                              {idx === 0
                                ? 'Published ke Parent Portal'
                                : 'Draft Observasi'}
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}

                {previewTab === 'kanal_rapat' && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-800">
                        Pengumuman &amp; Agenda Rapat Guru
                      </span>
                      <span
                        className="text-[10px] font-semibold px-2 py-0.5 rounded-full text-white"
                        style={{ backgroundColor: themeColor }}
                      >
                        Terbaru
                      </span>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
                      <p className="text-xs font-medium text-slate-800">
                        Evaluasi Kurikulum &amp; Persiapan Rapor Tengah Semester
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Jumat, 14:00 WIB • Ruang Koordinasi Utama
                      </p>
                    </div>
                  </div>
                )}

                {previewTab === 'parent_portal' && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-slate-800">
                          Portal Orang Tua ({displayName})
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Akses publik tanpa login admin
                        </p>
                      </div>
                      <ExternalLink
                        className="w-4 h-4"
                        style={{ color: themeColor }}
                      />
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
                      <p className="text-xs font-semibold text-emerald-900">
                        Laporan Aktivitas Anak Tersedia
                      </p>
                      <p className="text-[11px] text-emerald-700 mt-0.5">
                        Orang tua dapat melihat progres misi, absensi, dan link dokumentasi Google Drive.
                      </p>
                    </div>
                  </div>
                )}

                {previewTab === 'manajemen_kelas' && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                    <p className="text-xs font-semibold text-slate-800">
                      Daftar Kelas &amp; Siswa Aktif
                    </p>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      {[
                        { name: 'Explorer A', count: '12 Siswa' },
                        { name: 'Explorer B', count: '10 Siswa' },
                        { name: 'Pioneer C', count: '8 Siswa' },
                      ].map((cls) => (
                        <div
                          key={cls.name}
                          className="rounded-lg bg-slate-50 border border-slate-100 p-2.5"
                        >
                          <p className="text-[11px] font-semibold text-slate-800">
                            {cls.name}
                          </p>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            {cls.count}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {previewTab === 'jadwal_materi' && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                    <p className="text-xs font-semibold text-slate-800">
                      Bank Materi &amp; Jadwal Mingguan
                    </p>
                    <div className="space-y-2">
                      {[
                        'Modul Misi 1: Pengenalan Logika Kreatif (PDF)',
                        'Video Panduan Proyek Kolaborasi Siswa (MP4)',
                      ].map((mat) => (
                        <div
                          key={mat}
                          className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 border border-slate-100"
                        >
                          <span className="text-[11px] font-medium text-slate-700">
                            {mat}
                          </span>
                          <span
                            className="text-[10px] font-semibold"
                            style={{ color: themeColor }}
                          >
                            Buka
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Summary of all enabled widgets */}
                <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <p className="text-[11px] font-semibold text-slate-500 mb-2">
                    Modul Terpasang di Sidebar ({activeModules.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeModules.map((mod) => (
                      <span
                        key={mod.key}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium border border-slate-200 bg-slate-50 text-slate-700"
                      >
                        <FeatureIcon name={mod.iconName} className="w-3 h-3" />
                        {mod.shortLabel}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
