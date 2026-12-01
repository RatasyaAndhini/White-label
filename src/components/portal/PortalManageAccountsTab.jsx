import { useMemo, useState } from 'react';
import { Plus, Search, Shield, UserCheck, Users, X } from 'lucide-react';

const INITIAL_ACCOUNTS = [
  {
    id: 'acc-1',
    roleType: 'ADMIN',
    name: 'Ratasya Andhini',
    email: 'admin@sekolah.sch.id',
    status: 'Active',
  },
  {
    id: 'acc-2',
    roleType: 'TUTOR',
    name: 'Kak Dinda Permata',
    email: 'dinda.tutor@sekolah.sch.id',
    status: 'Active',
  },
  {
    id: 'acc-3',
    roleType: 'TUTOR',
    name: 'Kak Bagas Saputra',
    email: 'bagas.tutor@sekolah.sch.id',
    status: 'Active',
  },
  {
    id: 'acc-4',
    roleType: 'PARENT',
    name: 'Bapak Hendra (Wali Alya)',
    email: 'hendra.parent@gmail.com',
    status: 'Active',
  },
  {
    id: 'acc-5',
    roleType: 'PARENT',
    name: 'Ibu Sari (Wali Bima)',
    email: 'sari.parent@gmail.com',
    status: 'Active',
  },
];

const ACCOUNT_TABS = [
  { key: 'ADMIN', label: 'Data Admin', icon: Shield },
  { key: 'TUTOR', label: 'Data Tutor/Guru', icon: UserCheck },
  { key: 'PARENT', label: 'Data Orang Tua', icon: Users },
];

export default function PortalManageAccountsTab({ themeColor }) {
  const [accounts, setAccounts] = useState(INITIAL_ACCOUNTS);
  const [activeSubTab, setActiveSubTab] = useState('ADMIN');
  const [searchQuery, setSearchQuery] = useState('');

  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');

  const filteredAccounts = useMemo(() => {
    return accounts.filter(
      (acc) =>
        acc.roleType === activeSubTab &&
        (acc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          acc.email.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [accounts, activeSubTab, searchQuery]);

  const handleAddAccount = (e) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;
    setAccounts((prev) => [
      {
        id: `acc-${Date.now()}`,
        roleType: activeSubTab,
        name: newName.trim(),
        email: newEmail.trim(),
        status: 'Active',
      },
      ...prev,
    ]);
    setNewName('');
    setNewEmail('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Manage Accounts
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola akun Administrator, Tutor/Guru, dan Orang Tua sekolah.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:opacity-95 shrink-0"
          style={{ backgroundColor: themeColor }}
        >
          <Plus className="w-4 h-4" />
          + Tambah Akun
        </button>
      </div>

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
            placeholder="Cari nama atau email..."
            className="w-full sm:w-60 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Accounts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredAccounts.map((acc) => (
          <div
            key={acc.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 flex items-start justify-between gap-3 shadow-xs"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-full text-white font-bold text-sm flex items-center justify-center shrink-0"
                style={{ backgroundColor: themeColor }}
              >
                {acc.name[0]?.toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">
                  {acc.name}
                </p>
                <p className="text-xs text-slate-500 truncate">{acc.email}</p>
              </div>
            </div>
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 shrink-0">
              {acc.status}
            </span>
          </div>
        ))}
      </div>

      {/* Modal Tambah Akun */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleAddAccount}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Tambah Akun ({activeSubTab})
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nama lengkap..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="email@sekolah.sch.id"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: themeColor }}
              >
                Simpan Akun
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
