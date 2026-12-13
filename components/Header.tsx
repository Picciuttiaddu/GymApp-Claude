import React from 'react';
import LanguageSwitcher from './LanguageSwitcher';
import { useTranslation } from '../context/I18nContext';

interface HeaderProps {
    title: string;
}

const Header: React.FC<HeaderProps> = ({ title }) => {
    const { locale } = useTranslation();
    const formattedDate = new Date().toLocaleDateString(locale, {
        weekday: 'short',
        day: 'numeric',
        month: 'short'
    });

    return (
        <header className="glass-panel sticky top-0 z-50 border-b border-white/10 backdrop-blur-2xl bg-black/60">
            <div className="w-full max-w-3xl mx-auto flex justify-between items-center px-5 py-3.5">
                 <div className="flex items-center gap-3">
                    <div className="w-1.5 h-6 rounded-full bg-brand-accent" />
                    <div>
                        <h1 className="text-xs font-mono font-black text-white tracking-[0.2em] uppercase leading-none">{title}</h1>
                        <span className="text-[10px] font-mono text-gray-400 capitalize">{formattedDate}</span>
                    </div>
                 </div>
                 <div className="flex items-center gap-3">
                    <LanguageSwitcher />
                 </div>
            </div>
        </header>
    );
};

export default Header;
