import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import en from '../assets/i18/en.json';
import hi from '../assets/i18/hi.json';
import mr from '../assets/i18/mr.json';
import ta from '../assets/i18/ta.json';

const LANG_KEY = 'preferred_language';

export const LANGUAGES = [
  { code: 'en', label: 'English', nativeName: 'English', englishName: 'Default', script: 'Aa' },
  { code: 'hi', label: 'हिन्दी (Hindi)', nativeName: 'हिन्दी', englishName: 'Hindi', script: 'अ' },
  { code: 'mr', label: 'मराठी (Marathi)', nativeName: 'मराठी', englishName: 'Marathi', script: 'म' },
  { code: 'ta', label: 'தமிழ் (Tamil)', nativeName: 'தமிழ்', englishName: 'Tamil', script: 'த' },
];

const STRINGS = { en, hi, mr, ta };
const I18nContext = createContext({
  language: 'en',
  setLanguage: () => {},
  t: (key) => key,
});

export function I18nProvider({ children }) {
  const [language, setLangState] = useState('en');

  useEffect(() => {
    AsyncStorage.getItem(LANG_KEY).then((saved) => {
      if (saved && STRINGS[saved]) setLangState(saved);
    });
  }, []);

  const setLanguage = async (code) => {
    if (!STRINGS[code]) return;
    setLangState(code);
    await AsyncStorage.setItem(LANG_KEY, code);
  };

  const translate = (key, params = {}) => {
    let text = STRINGS[language]?.[key] || STRINGS.en[key] || key;
    Object.entries(params).forEach(([k, v]) => {
      text = text.replace(new RegExp(`{${k}}`, 'g'), String(v));
    });
    return text;
  };
  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t: translate,
    }),
    [language]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
