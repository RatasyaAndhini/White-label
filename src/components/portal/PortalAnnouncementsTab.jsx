import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Megaphone,
  Pencil,
  Pin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useLanguage } from '../../context/LanguageContext';

const CATEGORIES = ['Info Umum', 'Kegiatan', 'Penting'];

const CATEGORY_BADGES = {
  Penting: 'bg-rose-50 text-rose-700 border-rose-200',
  Kegiatan: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Info Umum': 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export default function PortalAnnouncementsTab({
  projectId,
  themeColor,
  announcements,
  canEdit = false,
  authorName = 'Admin Sekolah',
  onAnnouncementAdded,
  onAnnouncementUpdated,
  onAnnouncementDeleted,
}) {
  const { lang } = useLanguage();
  const isEn = lang === 'EN';

  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Info Umum');
  const [content, setContent] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const sortedAnnouncements = useMemo(() => {
    const filtered =
      categoryFilter === 'ALL'
        ? announcements
        : announcements.filter((a) => a.category === categoryFilter);

    return [...filtered].sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
      return (
        new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
      );
    });
  }, [announcements, categoryFilter]);

  const openCreateModal = () => {
    setEditingItem(null);
    setTitle('');
    setCategory('Info Umum');
    setContent('');
    setIsPinned(false);
    setError('');
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setTitle(item.title);
    setCategory(item.category || 'Info Umum');
    setContent(item.content || '');
    setIsPinned(Boolean(item.is_pinned));
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim() || !content.trim()) {
      setError('Judul dan isi pengumuman wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingItem) {
        const { data, error: updErr } = await supabase
          .from('school_announcements')
          .update({
            title: title.trim(),
            category,
            content: content.trim(),
            is_pinned: isPinned,
          })
          .eq('id', editingItem.id)
          .select()
          .single();

        if (updErr) throw updErr;
        onAnnouncementUpdated?.(data);
      } else {
        const { data, error: insErr } = await supabase
          .from('school_announcements')
          .insert({
            project_id: projectId,
            title: title.trim(),
            category,
            content: content.trim(),
            is_pinned: isPinned,
            author_name: authorName,
          })
          .select()
          .single();

        if (insErr) throw insErr;
        onAnnouncementAdded?.(data);
      }
      setShowModal(false);
    } catch (err) {
      setError(err.message || 'Gagal menyimpan pengumuman.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePin = async (item) => {
    const { data, error: pinErr } = await supabase
      .from('school_announcements')
      .update({ is_pinned: !item.is_pinned })
      .eq('id', item.id)
      .select()
      .single();

    if (!pinErr && data) {
      onAnnouncementUpdated?.(data);
    }
  };

  const handleDelete = async (id) => {
    const { error: delErr } = await supabase
      .from('school_announcements')
      .delete()
      .eq('id', id);

    if (!delErr) {
      onAnnouncementDeleted?.(id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {isEn
              ? 'School Announcements & News'
              : 'Pengumuman & Berita Sekolah'}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {canEdit
              ? 'Kelola pengumuman resmi sekolah untuk guru dan orang tua.'
              : isEn
                ? 'Official school announcements and updates.'
                : 'Informasi dan pengumuman resmi dari pihak sekolah.'}
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:opacity-95 shrink-0"
            style={{ backgroundColor: themeColor }}
          >
            <Plus className="w-4 h-4" />
            + Buat Pengumuman
          </button>
        )}
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {['ALL', ...CATEGORIES].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
              categoryFilter === cat
                ? 'text-white border-transparent'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
            style={
              categoryFilter === cat
                ? { backgroundColor: themeColor }
                : undefined
            }
          >
            {cat === 'ALL' ? (isEn ? 'All' : 'Semua') : cat}
          </button>
        ))}
      </div>

      {/* Announcements List */}
      {sortedAnnouncements.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Megaphone className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900">
            {isEn ? 'No announcements yet' : 'Belum ada pengumuman'}
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            {canEdit
              ? 'Klik "+ Buat Pengumuman" untuk mempublikasikan informasi sekolah.'
              : 'Pengumuman resmi sekolah akan tampil di halaman ini.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedAnnouncements.map((item) => {
            const dateStr = new Date(item.published_at).toLocaleDateString(
              isEn ? 'en-US' : 'id-ID',
              {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              }
            );
            const badgeClass =
              CATEGORY_BADGES[item.category] || CATEGORY_BADGES['Info Umum'];

            return (
              <article
                key={item.id}
                className={`rounded-2xl border bg-white p-5 shadow-xs space-y-3 ${
                  item.is_pinned
                    ? 'border-indigo-300 ring-1 ring-indigo-100'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}
                      >
                        {item.category}
                      </span>
                      {item.is_pinned && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                          <Pin className="w-3 h-3" />
                          Disematkan
                        </span>
                      )}
                      <span className="text-xs text-slate-400">{dateStr}</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {item.title}
                    </h3>
                  </div>

                  {canEdit && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleTogglePin(item)}
                        title={item.is_pinned ? 'Lepas Sematan' : 'Sematkan'}
                        className={`p-1.5 rounded-lg border transition ${
                          item.is_pinned
                            ? 'border-amber-200 bg-amber-50 text-amber-700'
                            : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        title="Edit"
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        title="Hapus"
                        className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {item.content}
                </p>

                <p className="text-xs text-slate-400">
                  {isEn ? 'Published by' : 'Dipublikasikan oleh'}:{' '}
                  <span className="font-medium text-slate-600">
                    {item.author_name || 'Admin Sekolah'}
                  </span>
                </p>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Create / Edit Pengumuman (Khusus Admin) */}
      {canEdit && showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingItem ? 'Edit Pengumuman' : 'Buat Pengumuman Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Judul Pengumuman
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Jadwal Pembagian Rapor Semester Ganjil"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Isi Pengumuman
              </label>
              <textarea
                rows={4}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Tulis informasi lengkap untuk guru dan orang tua..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Sematkan di paling atas papan pengumuman
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                style={{ backgroundColor: themeColor }}
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Simpan Pengumuman
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
