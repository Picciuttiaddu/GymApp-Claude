import React from 'react';
import { useTranslation } from '../context/I18nContext';
import { Tab } from '../types';

interface BottomNavProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
}

// FIX: Changed JSX.Element to React.ReactElement to resolve "Cannot find namespace 'JSX'" error.
const NavItem: React.FC<{ tab: Tab; activeTab: Tab; setActiveTab: (tab: Tab) => void; label: string; icon: React.ReactElement }> = ({ tab, activeTab, setActiveTab, label, icon }) => (
  <button
    onClick={() => setActiveTab(tab)}
    className={`relative flex flex-col items-center justify-center flex-1 pt-4 pb-3 transition-all duration-500 ${activeTab === tab ? 'text-brand-accent' : 'text-gray-600 hover:text-gray-400'}`}
  >
    <div className={`transition-all duration-500 ${activeTab === tab ? 'scale-110 -translate-y-1' : 'scale-100'}`}>
      {icon}
    </div>
    <span className={`text-[8px] font-mono font-bold uppercase tracking-[0.2em] mt-2 transition-opacity duration-500 ${activeTab === tab ? 'opacity-100' : 'opacity-40'}`}>{label}</span>
    
    {activeTab === tab && (
        <>
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2px] bg-brand-accent shadow-[0_0_15px_rgba(139, 225, 47,0.8)] rounded-full animate-pulse"></div>
            <div className="absolute inset-0 bg-brand-accent/5 blur-xl rounded-full -z-10"></div>
        </>
    )}
  </button>
);

const BottomNav: React.FC<BottomNavProps> = ({ activeTab, setActiveTab }) => {
  const { t } = useTranslation();

  const icons = {
    home: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
    stats: (
       <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M6 14c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1h2c.55 0 1-.45 1-1v-4c0-.55-.45-1-1-1H6zm5-8c-.55 0-1 .45-1 1v12c0 .55.45 1 1 1h2c.55 0 1-.45 1-1V7c0-.55-.45-1-1-1h-2zm5 4c-.55 0-1 .45-1 1v8c0 .55.45 1 1 1h2c.55 0 1-.45 1-1v-8c0-.55-.45-1-1-1h-2z"/>
      </svg>
    ),
    nutrition: (
       <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 5z"/>
       </svg>
    ),
    history: (
       <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    settings: (
       <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0 3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826 3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  };

  return (
    <nav className="glass-panel border-t border-white/5 z-50 fixed bottom-0 left-0 right-0 backdrop-blur-2xl">
      <div className="flex justify-around max-w-2xl mx-auto px-4">
        <NavItem tab="home" activeTab={activeTab} setActiveTab={setActiveTab} label={t('bottomNav.home')} icon={icons.home} />
        <NavItem tab="stats" activeTab={activeTab} setActiveTab={setActiveTab} label={t('bottomNav.stats')} icon={icons.stats} />
        <NavItem tab="nutrition" activeTab={activeTab} setActiveTab={setActiveTab} label={t('bottomNav.nutrition')} icon={icons.nutrition} />
        <NavItem tab="history" activeTab={activeTab} setActiveTab={setActiveTab} label={t('bottomNav.history')} icon={icons.history} />
        <NavItem tab="settings" activeTab={activeTab} setActiveTab={setActiveTab} label={t('bottomNav.settings')} icon={icons.settings} />
      </div>
    </nav>
  );
};

export default BottomNav;