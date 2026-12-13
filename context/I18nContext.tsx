import React, { createContext, useContext, ReactNode, useCallback } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import { it, en } from '../locales/translations';

type Locale = 'it' | 'en';

const translations = { it, en };

interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: { [key: string]: string | number }) => string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export const I18nProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [locale, setLocale] = useLocalStorage<Locale>('language', 'it');

  const t = useCallback((key: string, params?: { [key: string]: string | number }) => {
    const lang = translations[locale] || translations.it;
    const keyParts = key.split('.');
    let result: any = lang;
    for (const part of keyParts) {
      if (result && typeof result === 'object' && part in result) {
        result = result[part];
      } else {
        return key; // Return the key if translation is not found
      }
    }

    if (typeof result === 'string' && params) {
        Object.keys(params).forEach(paramKey => {
            result = result.replace(new RegExp(`{{${paramKey}}}`, 'g'), String(params[paramKey]));
        });
    }

    return typeof result === 'string' ? result : key;
  }, [locale]);

  const value = { locale, setLocale, t };

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
};

export const useTranslation = () => {
  const context = useContext(I18nContext);
  if (context === undefined) {
    throw new Error('useTranslation must be used within an I18nProvider');
  }
  return context;
};