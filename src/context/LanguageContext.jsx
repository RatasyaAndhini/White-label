import { createContext, useContext, useState } from 'react';
import { TRANSLATIONS } from '../constants/translations';

const LanguageContext = createContext(null);

function readStoredLang() {
  try {
    const saved = localStorage.getItem('app_lang');
    return saved === 'EN' ? 'EN' : 'ID';
  } catch {
    return 'ID';
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readStoredLang); // 'ID' | 'EN'

  const setLang = (nextLang) => {
    const normalized = nextLang === 'EN' ? 'EN' : 'ID';
    setLangState(normalized);
    try {
      localStorage.setItem('app_lang', normalized);
    } catch {
      // ignore storage errors
    }
  };

  const toggleLanguage = () => {
    setLang(lang === 'ID' ? 'EN' : 'ID');
  };

  const t = (key) => {
    return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.ID[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage harus digunakan di dalam LanguageProvider');
  }
  return context;
}
