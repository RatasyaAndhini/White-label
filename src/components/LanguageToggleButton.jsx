import { Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function LanguageToggleButton({ className = '' }) {
  const { lang, toggleLanguage } = useLanguage();

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      className={`btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shrink-0 ${className}`}
      title={lang === 'ID' ? 'Switch to English' : 'Ganti ke Bahasa Indonesia'}
    >
      <Globe className="w-3.5 h-3.5 text-indigo-600" />
      <span>{lang}</span>
    </button>
  );
}
