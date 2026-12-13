
import React from 'react';
import { ReminderSettings, DayName } from '../types';
import { useTranslation } from '../context/I18nContext';

interface ReminderSettingsProps {
  settings: ReminderSettings;
  onUpdate: React.Dispatch<React.SetStateAction<ReminderSettings>>;
  permission: 'default' | 'granted' | 'denied';
  isSupported: boolean;
  requestPermission: () => Promise<any>;
  reminderDays: DayName[];
}

const Toggle: React.FC<{ label: string; checked: boolean; onChange: () => void; disabled?: boolean }> = ({ label, checked, onChange, disabled }) => {
    return (
        <label className={`flex items-center justify-between p-4 bg-black/20 rounded-xl border border-white/5 transition-all ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-brand-accent/30'} group`}>
            <div>
                <span className="text-white font-display font-bold uppercase tracking-tight group-hover:text-brand-accent transition-colors">{label}</span>
                <p className="text-[10px] font-mono text-gray-500 uppercase tracking-widest mt-0.5">
                    {checked ? 'ACTIVE' : 'DISABLED'}
                </p>
            </div>
            <div className="relative">
                <input type="checkbox" className="sr-only" checked={checked} onChange={onChange} disabled={disabled} />
                <div className={`block w-12 h-6 rounded-full transition-colors ${checked ? 'bg-brand-accent' : 'bg-gray-700'}`}></div>
                <div className={`absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${checked ? 'translate-x-6' : ''}`}></div>
            </div>
        </label>
    );
};

const ReminderSettingsComponent: React.FC<ReminderSettingsProps> = ({ settings, onUpdate, permission, isSupported, requestPermission, reminderDays }) => {
  const { t } = useTranslation();

  const handleEnableToggle = async () => {
    if (!settings.enabled && permission === 'default') {
      const result = await requestPermission();
      if (result === 'granted') {
        onUpdate(prev => ({ ...prev, enabled: true }));
      }
    } else {
      onUpdate(prev => ({ ...prev, enabled: !prev.enabled }));
    }
  };

  const handleTimeChange = (day: DayName, time: string) => {
    onUpdate(prev => ({
      ...prev,
      times: {
        ...prev.times,
        [day]: time,
      },
    }));
  };

  const dayToKey: Record<string, string> = {
    'Lunedì': 'monday',
    'Martedì': 'tuesday',
    'Mercoledì': 'wednesday',
    'Giovedì': 'thursday',
    'Venerdì': 'friday',
    'Sabato': 'saturday',
  };

  const getPermissionStatus = () => {
    switch(permission) {
        case 'granted':
            return <span className="text-green-400 font-mono text-[10px] tracking-widest">GRANTED</span>;
        case 'denied':
            return <span className="text-red-400 font-mono text-[10px] tracking-widest">DENIED</span>;
        default:
            return <span className="text-yellow-400 font-mono text-[10px] tracking-widest">PENDING</span>;
    }
  }

  return (
    <section>
      <div className="flex items-center gap-2 mb-4">
        <div className="w-1 h-4 bg-brand-accent rounded-full" />
        <h2 className="text-sm font-display font-black uppercase text-white tracking-widest">{t('reminders.title')}</h2>
      </div>
      
      <div className="glass-panel p-5 space-y-4 border-brand-accent/10">
        {!isSupported ? (
            <p className="text-center text-gray-500 py-4 font-mono text-xs uppercase tracking-widest">{t('reminders.notSupported')}</p>
        ) : (
          <>
            <div className="text-[10px] font-mono text-gray-500 flex justify-between items-center uppercase tracking-widest border-b border-white/5 pb-3">
                <span>{t('reminders.permissionStatus')}</span>
                {getPermissionStatus()}
            </div>

            <Toggle 
                label={t('reminders.enable')}
                checked={settings.enabled && permission === 'granted'}
                onChange={handleEnableToggle}
                disabled={permission === 'denied'}
            />

            {(settings.enabled && permission === 'granted') && (
              <div className="space-y-3 pt-2">
                {reminderDays.map(day => (
                  <div key={day} className="flex justify-between items-center p-3 bg-black/20 rounded-xl border border-white/5">
                    <label htmlFor={`time-${day}`} className="text-xs font-display font-bold text-gray-400 uppercase tracking-tight">
                        {t('reminders.timeFor', { day: t(`days.${dayToKey[day]}`) })}
                    </label>
                    <input
                      id={`time-${day}`}
                      type="time"
                      value={settings.times?.[day] && typeof settings.times[day] === 'string' ? settings.times[day] : '18:00'} 
                      onChange={(e) => handleTimeChange(day, e.target.value)}
                      className="bg-black/40 text-brand-accent font-mono text-sm rounded-lg px-3 py-1.5 border border-brand-accent/20 focus:border-brand-accent focus:outline-none transition-colors"
                    />
                  </div>
                ))}
              </div>
            )}
            
            {permission === 'denied' && (
                <div className="bg-red-500/5 border border-red-500/20 p-4 rounded-xl">
                    <p className="text-[10px] font-mono text-center text-red-400 uppercase tracking-widest leading-relaxed">{t('reminders.deniedHelp')}</p>
                </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default ReminderSettingsComponent;
