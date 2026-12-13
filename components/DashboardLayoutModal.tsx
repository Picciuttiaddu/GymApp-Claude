import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { DashboardSections } from '../types';
import { useTranslation } from '../context/I18nContext';

interface DashboardLayoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  sections: DashboardSections;
  onUpdateSections: React.Dispatch<React.SetStateAction<DashboardSections>>;
}

const DashboardLayoutModal: React.FC<DashboardLayoutModalProps> = ({ isOpen, onClose, sections, onUpdateSections }) => {
  const { t } = useTranslation();

  const handleToggle = (key: keyof DashboardSections) => {
    onUpdateSections(prev => ({ ...prev, [key]: !prev[key] }));
  };
  
  const sectionLabels: Record<keyof DashboardSections, string> = {
    stats: t('layoutModal.sections.stats'),
    goals: t('layoutModal.sections.goals'),
    startWorkout: t('layoutModal.sections.startWorkout'),
    reminders: t('layoutModal.sections.reminders'),
    history: t('layoutModal.sections.history'),
    progressChart: t('layoutModal.sections.progressChart'),
  };

  return (
    <AnimatePresence>
        {isOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                />
                <motion.div 
                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0, y: 20 }}
                    className="glass-panel w-full max-w-md p-6 relative z-10 border-brand-accent/20"
                >
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <p className="text-[10px] font-mono text-brand-accent uppercase tracking-[0.2em] mb-1">INTERFACE</p>
                            <h2 className="text-2xl font-display font-black text-white uppercase tracking-tighter">{t('layoutModal.title')}</h2>
                        </div>
                        <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full text-gray-400 transition-colors">
                            <X size={24} />
                        </button>
                    </div>

                    <p className="text-[10px] font-mono text-gray-500 uppercase tracking-widest mb-6">
                        {t('layoutModal.description')}
                    </p>

                    <div className="space-y-3">
                        {(Object.keys(sections) as Array<keyof DashboardSections>).map(key => (
                            <div key={key} className="flex items-center justify-between p-4 bg-black/20 rounded-xl border border-white/5 group hover:border-brand-accent/30 transition-colors">
                                <div>
                                    <p className="font-display font-bold text-white uppercase tracking-tight">{sectionLabels[key]}</p>
                                    <p className="text-[10px] font-mono text-gray-500 uppercase tracking-widest mt-0.5">
                                        {sections[key] ? 'ACTIVE' : 'DISABLED'}
                                    </p>
                                </div>
                                <button
                                    onClick={() => handleToggle(key)}
                                    className={`w-12 h-6 rounded-full p-1 transition-colors relative ${
                                        sections[key] ? 'bg-brand-accent' : 'bg-gray-700'
                                    }`}
                                >
                                    <motion.div 
                                        animate={{ x: sections[key] ? 24 : 0 }}
                                        className="w-4 h-4 bg-white rounded-full shadow-lg"
                                    />
                                </button>
                            </div>
                        ))}
                    </div>

                    <button 
                        onClick={onClose}
                        className="w-full mt-8 py-4 glass-panel bg-brand-accent/10 border-brand-accent/30 text-brand-accent font-display font-bold uppercase tracking-widest hover:bg-brand-accent/20 transition-colors"
                    >
                        {t('common.done')}
                    </button>
                </motion.div>
            </div>
        )}
    </AnimatePresence>
  );
};

export default DashboardLayoutModal;
