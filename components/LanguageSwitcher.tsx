import React from 'react';
import { useTranslation } from '../context/I18nContext';

const LanguageSwitcher: React.FC = () => {
    const { locale, setLocale } = useTranslation();

    return (
        <div className="flex bg-black/60 rounded-full p-1 text-xs font-bold border border-white/10">
            <button
                onClick={() => setLocale('it')}
                className={`px-3 py-1 rounded-full transition font-mono ${locale === 'it' ? 'bg-brand-accent text-white shadow-sm' : 'text-gray-400 hover:text-white'}`}
                aria-pressed={locale === 'it'}
            >
                IT
            </button>
            <button
                onClick={() => setLocale('en')}
                className={`px-3 py-1 rounded-full transition font-mono ${locale === 'en' ? 'bg-brand-accent text-white shadow-sm' : 'text-gray-400 hover:text-white'}`}
                aria-pressed={locale === 'en'}
            >
                EN
            </button>
        </div>
    );
};

export default LanguageSwitcher;
