import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Link2,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Search,
  Shield,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { supabase, supabaseAuthCreator } from '../../lib/supabase';
import { useLanguage } from '../../context/LanguageContext';
import { formatTitleCaseInput, toTitleCase } from '../../utils/text';
import { validateEmail } from '../../utils/validation';
import PasswordInput from '../PasswordInput';

export default function PortalManageAccountsTab({
  projectId,
  schoolSlug,
  themeColor,
  accounts,
  classes,
  onAccountAdded,
  onAccountUpdated,
  onAccountDeleted,
  isPreview = false,
}) {
  const { lang, t } = useLanguage();
  const isEn = lang === 'EN';

  const [activeSubTab, setActiveSubTab] = useState('ADMIN');
  const [searchQuery, setSearchQuery] = useState('');
  const [generatedActivationUrl, setGeneratedActivationUrl] = useState('');
  const [generatedActivationEmail, setGeneratedActivationEmail] = useState('');
  const [copiedId, setCopiedId] = useState('');

  // Modal Create / Edit
  const [showModal, setShowModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('ADMIN');
  const [assignedClassId, setAssignedClassId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const ACCOUNT_TABS = [
    { key: 'ADMIN', label: t('tabDataAdmin'), icon: Shield },
    { key: 'TUTOR', label: t('tabDataTutor'), icon: UserCheck },
    { key: 'PARENT', label: t('tabDataParent'), icon: Users },
  ];

  const normalizeTabRole = (rawRole) => {
    const r = String(rawRole || '').trim().toUpperCase();
    if (r === 'ADMIN' || r === 'ADMINISTRATOR') return 'ADMIN';
    if (
      r === 'TUTOR' ||
      r === 'GURU' ||
      r === 'TEACHER' ||
      r === 'ASTOR' ||
      r === 'ASISTEN_TUTOR' ||
      r === 'FACILITATOR'
    ) {
      return 'TUTOR';
    }
    if (r === 'PARENT' || r === 'ORANG_TUA' || r === 'ORANG TUA') return 'PARENT';
    return r;
  };

  const formatRoleBadge = (rawRole) => {
    const r = String(rawRole || '').trim().toUpperCase();
    if (r === 'ASTOR' || r === 'ASISTEN_TUTOR' || r === 'ASSISTANT_TUTOR') {
      return 'ASTOR';
    }
    if (r === 'TUTOR' || r === 'GURU' || r === 'TEACHER' || r === 'FACILITATOR') {
      return 'TUTOR';
    }
    return r || 'USER';
  };

  const normalizeDbRole = (rawRole) => {
    const r = String(rawRole || '').trim().toUpperCase();
    if (r === 'ADMIN' || r === 'ADMINISTRATOR') return 'ADMIN';
    if (r === 'ASTOR' || r === 'ASISTEN_TUTOR' || r === 'ASSISTANT_TUTOR') {
      return 'ASTOR';
    }
    if (r === 'TUTOR' || r === 'GURU' || r === 'TEACHER' || r === 'FACILITATOR') {
      return 'TUTOR';
    }
    if (r === 'PARENT' || r === 'ORANG_TUA' || r === 'ORANG TUA') {
      return 'PARENT';
    }
    return 'TUTOR';
  };

  const formatAccountSaveError = (errMsg = '') => {
    if (String(errMsg).includes('school_accounts_role_check')) {
      return isEn
        ? 'Database role constraint needs an update to allow ASTOR. Please run the school_accounts_role_check SQL migration in Supabase SQL Editor.'
        : 'Constraint role di Supabase perlu diperbarui agar menerima role ASTOR. Jalankan query ALTER TABLE school_accounts_role_check di Supabase SQL Editor.';
    }
    return errMsg || (isEn ? 'Failed to save account.' : 'Gagal menyimpan akun.');
  };

  const filteredAccounts = useMemo(() => {
    return accounts.filter(
      (acc) =>
        normalizeTabRole(acc.role) === activeSubTab &&
        (String(acc.full_name || '')
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
          String(acc.email || '')
            .toLowerCase()
            .includes(searchQuery.toLowerCase()))
    );
  }, [accounts, activeSubTab, searchQuery]);

  const openCreateModal = () => {
    setEditingAccount(null);
    setFullName('');
    setEmail('');
    setPassword('');
    setRole(activeSubTab);
    setAssignedClassId(classes[0]?.id || '');
    setFormError('');
    setShowModal(true);
  };

  const openEditModal = (acc) => {
    setEditingAccount(acc);
    setFullName(acc.full_name);
    setEmail(acc.email);
    setPassword('');
    const upper = String(acc.role || '').trim().toUpperCase();
    if (upper === 'ASTOR' || upper === 'ASISTEN_TUTOR') setRole('ASTOR');
    else if (upper === 'TUTOR' || upper === 'GURU' || upper === 'TEACHER') setRole('TUTOR');
    else if (upper === 'PARENT' || upper === 'ORANG_TUA' || upper === 'ORANG TUA') setRole('PARENT');
    else setRole('ADMIN');
    setAssignedClassId(acc.assigned_class_id || '');
    setFormError('');
    setShowModal(true);
  };

  const buildActivationUrl = (targetEmail) => {
    const slugPart = schoolSlug || '';
    return `${window.location.origin}/s/${slugPart}?activate=1&email=${encodeURIComponent(
      String(targetEmail || '').trim()
    )}`;
  };

  const handleCopyText = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId(''), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const formattedName = toTitleCase(fullName);
    const cleanEmail = email.trim().toLowerCase();

    if (!formattedName) {
      setFormError(isEn ? 'Full name is required.' : 'Nama lengkap wajib diisi.');
      return;
    }

    const emailCheck = validateEmail(cleanEmail, isEn);
    if (!emailCheck.valid) {
      setFormError(emailCheck.error);
      return;
    }

    const selectedCls = classes.find((c) => c.id === assignedClassId);
    const assignedClassName =
      role === 'ADMIN' ? '' : selectedCls?.class_name || '';

    setSubmitting(true);

    if (isPreview) {
      setSubmitting(false);
      if (editingAccount) {
        onAccountUpdated({
          ...editingAccount,
          full_name: formattedName,
          email: cleanEmail,
          role,
          assigned_class_id: role === 'ADMIN' ? null : assignedClassId || null,
          assigned_class_name: assignedClassName,
        });
      } else {
        onAccountAdded({
          id: `local-acc-${Date.now()}`,
          project_id: projectId,
          full_name: formattedName,
          email: cleanEmail,
          password: password || '',
          role,
          assigned_class_id: role === 'ADMIN' ? null : assignedClassId || null,
          assigned_class_name: assignedClassName,
          created_at: new Date().toISOString(),
        });
        setActiveSubTab(normalizeTabRole(role));
      }
      setShowModal(false);
      return;
    }

    if (editingAccount) {
      const normalizedRoleValue = normalizeDbRole(role);
      const updatePayload = {
        full_name: formattedName,
        email: cleanEmail,
        role: normalizedRoleValue,
        assigned_class_id:
          normalizedRoleValue === 'ADMIN' ? null : assignedClassId || null,
        assigned_class_name: assignedClassName,
      };

      try {
        const { data, error } = await supabase
          .from('school_accounts')
          .update(updatePayload)
          .eq('id', editingAccount.id)
          .select()
          .single();

        if (error) {
          setFormError(formatAccountSaveError(error.message));
          return;
        }

        onAccountUpdated?.(data || { ...editingAccount, ...updatePayload });
        setShowModal(false);
      } catch (err) {
        setFormError(formatAccountSaveError(err?.message));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // CREATE: Untuk ADMIN & TUTOR password wajib >= 6 karakter; untuk PARENT opsional (aktivasi mandiri)
    const isParentInvite = role === 'PARENT' && !password;
    if (!isParentInvite && password.length < 6) {
      setSubmitting(false);
      setFormError(
        isEn
          ? 'Initial password must be at least 6 characters.'
          : 'Password awal minimal 6 karakter.'
      );
      return;
    }

    let authUserId = null;
    if (!isParentInvite) {
      const { data: authData, error: authError } =
        await supabaseAuthCreator.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: formattedName,
              school_role: role,
              project_id: projectId,
            },
          },
        });

      if (authError && !authError.message.toLowerCase().includes('already')) {
        setSubmitting(false);
        setFormError(`Gagal mendaftarkan ke Supabase Auth: ${authError.message}`);
        return;
      }
      authUserId = authData?.user?.id || null;
    }

    const normalizedRoleValue = normalizeDbRole(role);

    const insertPayload = {
      project_id: projectId,
      auth_user_id: authUserId,
      full_name: formattedName,
      email: cleanEmail,
      password: isParentInvite ? '' : password,
      role: normalizedRoleValue,
      assigned_class_id:
        normalizedRoleValue === 'ADMIN' ? null : assignedClassId || null,
      assigned_class_name: assignedClassName,
    };

    try {
      const { data: insertedAccount, error: insertError } = await supabase
        .from('school_accounts')
        .insert(insertPayload)
        .select()
        .single();

      if (insertError) {
        setFormError(formatAccountSaveError(insertError.message));
        return;
      }

      if (isParentInvite) {
        const url = buildActivationUrl(cleanEmail);
        setGeneratedActivationUrl(url);
        setGeneratedActivationEmail(cleanEmail);
      }

      if (insertedAccount) {
        onAccountAdded?.(insertedAccount);
      }
      setActiveSubTab(normalizeTabRole(normalizedRoleValue));
      setShowModal(false);
    } catch (err) {
      setFormError(formatAccountSaveError(err?.message));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (accountId) => {
    if (isPreview) {
      onAccountDeleted(accountId);
      return;
    }
    const { error } = await supabase
      .from('school_accounts')
      .delete()
      .eq('id', accountId);

    if (!error) {
      onAccountDeleted(accountId);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {t('accountsTitle')}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {t('accountsSubtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="btn-tactile inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:opacity-95 shrink-0"
          style={{ backgroundColor: themeColor }}
        >
          <Plus className="w-4 h-4" />
          {t('addAccountBtn')}
        </button>
      </div>

      {/* Banner Tautan Aktivasi Orang Tua yang baru dibuat */}
      {generatedActivationUrl && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeInUp">
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-indigo-600 shrink-0" />
              {isEn
                ? `Activation link ready for ${generatedActivationEmail}`
                : `Tautan aktivasi mandiri siap dikirim ke ${generatedActivationEmail}`}
            </p>
            <p className="text-[11px] text-indigo-700 truncate font-mono">
              {generatedActivationUrl}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                handleCopyText('banner-act', generatedActivationUrl)
              }
              className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              {copiedId === 'banner-act' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedId === 'banner-act'
                ? t('activationLinkCopied')
                : t('copyActivationLink')}
            </button>
            <button
              type="button"
              onClick={() => setGeneratedActivationUrl('')}
              className="p-1.5 rounded-lg text-indigo-400 hover:bg-indigo-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Sub-Tabs & Search */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {ACCOUNT_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveSubTab(tab.key)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'text-white shadow-xs'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
                style={active ? { backgroundColor: themeColor } : undefined}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('searchAccountPlaceholder')}
            className="w-full sm:w-60 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Accounts Grid */}
      {filteredAccounts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          {isEn
            ? `No accounts for this role yet. Click "${t('addAccountBtn')}" to register a new account.`
            : `Belum ada akun untuk role ini. Klik "${t('addAccountBtn')}" untuk mendaftarkan akun baru.`}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAccounts.map((acc) => (
            <div
              key={acc.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-full text-white font-bold text-sm flex items-center justify-center shrink-0"
                    style={{ backgroundColor: themeColor }}
                  >
                    {acc.full_name[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {acc.full_name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {acc.email}
                    </p>
                    {acc.assigned_class_name && (
                      <span className="mt-1.5 inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                        Kelas: {acc.assigned_class_name}
                      </span>
                    )}
                  </div>
                </div>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold shrink-0 ${
                    acc.role === 'PARENT' && !acc.password
                      ? 'bg-amber-50 border-amber-200 text-amber-700'
                      : formatRoleBadge(acc.role) === 'ASTOR'
                        ? 'bg-sky-50 border-sky-200 text-sky-700'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  }`}
                >
                  {acc.role === 'PARENT' && !acc.password
                    ? t('pendingActivation')
                    : formatRoleBadge(acc.role)}
                </span>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                {acc.role === 'PARENT' && !acc.password && (
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(acc.id, buildActivationUrl(acc.email))
                    }
                    className="btn-tactile mr-auto inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    {copiedId === acc.id ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <Link2 className="w-3 h-3" />
                    )}
                    {copiedId === acc.id
                      ? t('activationLinkCopied')
                      : t('copyActivationLink')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEditModal(acc)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="w-3 h-3" />
                  {t('editAccount')}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(acc.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-3 h-3" />
                  {t('deleteAccount')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Create / Edit Akun */}
      {showModal && (
        <div
          onClick={() => setShowModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingAccount
                  ? t('editAccountTitle')
                  : t('createAccountTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('fullNameLabel')}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(formatTitleCaseInput(e.target.value))}
                onBlur={() => setFullName((prev) => toTitleCase(prev))}
                placeholder="Nama lengkap..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('emailLabel')}
              </label>
              <input
                type="email"
                required
                disabled={Boolean(editingAccount)}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@sekolah.sch.id"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm disabled:bg-slate-50"
              />
            </div>

            {!editingAccount && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {role === 'PARENT'
                    ? isEn
                      ? 'Initial Password (Optional — leave blank for self-activation)'
                      : 'Password Awal (Opsional — kosongkan untuk aktivasi mandiri)'
                    : t('passwordLabel')}
                </label>
                <PasswordInput
                  required={role !== 'PARENT'}
                  minLength={role === 'PARENT' ? undefined : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    role === 'PARENT'
                      ? isEn
                        ? 'Leave blank to send activation link'
                        : 'Kosongkan agar orang tua buat password sendiri'
                      : 'Minimal 6 karakter'
                  }
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t('roleLabel')}
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="ADMIN">Admin</option>
                <option value="TUTOR">Tutor</option>
                <option value="ASTOR">Asisten Tutor (Astor)</option>
                <option value="PARENT">Orang Tua (Parent)</option>
              </select>
            </div>

            {(role === 'TUTOR' || role === 'ASTOR' || role === 'PARENT') && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('assignedClassLabel')}
                </label>
                <select
                  value={assignedClassId}
                  onChange={(e) => setAssignedClassId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="">{t('noClassAssigned')}</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.class_name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                style={{ backgroundColor: themeColor }}
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {t('saveAccount')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
