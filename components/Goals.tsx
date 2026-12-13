import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Goal } from '../types';
import GoalEditModal from './GoalEditModal';
import { useTranslation } from '../context/I18nContext';

interface GoalsProps {
  goals: Goal[];
  onUpdateGoals: (updatedGoals: Goal[]) => void;
}

const ProgressBar: React.FC<{ current: number, target: number }> = ({ current, target }) => {
    const percentage = target > 0 ? Math.min((current / target) * 100, 100) : 0;
    return (
        <div className="w-full bg-black/40 rounded-full h-2 border border-white/5 overflow-hidden">
            <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${percentage}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
                className="h-full bg-gradient-to-r from-brand-accent to-brand-accent-light shadow-[0_0_10px_rgba(239,68,68,0.3)]" 
            />
        </div>
    );
};

const Goals: React.FC<GoalsProps> = ({ goals, onUpdateGoals }) => {
    const { t, locale } = useTranslation();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
    const [pendingDeleteGoalId, setPendingDeleteGoalId] = useState<string | null>(null);

    const handleOpenModal = (goal: Goal | null) => {
        setEditingGoal(goal);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setEditingGoal(null);
        setIsModalOpen(false);
    };

    const handleSaveGoal = (goalToSave: Goal) => {
        let updatedGoals;
        const existingIndex = goals.findIndex(g => g.id === goalToSave.id);

        if (existingIndex > -1) {
            updatedGoals = goals.map(g => g.id === goalToSave.id ? goalToSave : g);
        } else {
            updatedGoals = [...goals, goalToSave];
        }
        onUpdateGoals(updatedGoals);
        handleCloseModal();
    };

    const confirmDeleteGoal = () => {
        if (!pendingDeleteGoalId) return;
        const updatedGoals = goals.filter(g => g.id !== pendingDeleteGoalId);
        onUpdateGoals(updatedGoals);
        setPendingDeleteGoalId(null);
    };

    return (
        <>
            <section className="space-y-4">
                <div className="flex justify-between items-end">
                    <div>
                        <p className="text-[10px] font-mono text-brand-accent uppercase tracking-[0.2em] mb-1">TARGETS</p>
                        <h2 className="text-2xl font-display font-black text-white uppercase tracking-tighter">{t('goals.title')}</h2>
                    </div>
                    <button 
                        onClick={() => handleOpenModal(null)}
                        className="text-[10px] font-display font-bold uppercase text-brand-accent border border-brand-accent/30 px-4 py-2.5 min-h-[40px] rounded-xl hover:bg-brand-accent/10 transition-all"
                    >
                        {t('goals.add')}
                    </button>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {goals.length > 0 ? (
                        goals.map(goal => {
                             const percentage = goal.targetValue > 0 ? Math.min((goal.currentValue / goal.targetValue) * 100, 100) : 0;
                            return (
                                <div key={goal.id} className="glass-panel p-5 group relative overflow-hidden">
                                    <div className="absolute -right-2 -top-2 w-16 h-16 bg-brand-accent/5 rounded-full blur-xl group-hover:bg-brand-accent/10 transition-colors" />
                                    
                                    <div className="flex justify-between items-start mb-4 relative z-10">
                                        <div>
                                            <h3 className="font-display font-bold text-white uppercase tracking-tight">{goal.title}</h3>
                                            <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest mt-1 tabular-nums">
                                                {goal.currentValue.toLocaleString(locale)} / {goal.targetValue.toLocaleString(locale)}
                                            </p>
                                        </div>
                                        <div className="flex gap-1">
                                            <button 
                                                onClick={() => handleOpenModal(goal)} 
                                                className="p-2 hover:bg-white/5 rounded-lg transition-colors text-gray-400 hover:text-brand-accent" 
                                                aria-label={t('goals.edit')}
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>
                                            </button>
                                            <button 
                                                onClick={() => setPendingDeleteGoalId(goal.id)} 
                                                className="p-2 hover:bg-white/5 rounded-lg transition-colors text-gray-400 hover:text-red-500" 
                                                aria-label={t('goals.delete')}
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" /></svg>
                                            </button>
                                        </div>
                                    </div>

                                    <div className="relative z-10">
                                        <div className="flex justify-between text-[10px] font-mono text-brand-accent/70 uppercase mb-1.5 tracking-tighter tabular-nums">
                                            <span>PROGRESS</span>
                                            <span>{percentage.toFixed(0)}%</span>
                                        </div>
                                        <ProgressBar current={goal.currentValue} target={goal.targetValue} />
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="col-span-full glass-panel p-10 text-center">
                            <p className="text-gray-500 font-display font-bold uppercase tracking-widest">{t('goals.noGoals')}</p>
                            <p className="text-[10px] font-mono text-gray-600 uppercase tracking-tighter mt-2">{t('goals.noGoalsSub')}</p>
                        </div>
                    )}
                </div>
            </section>
            {isModalOpen && (
                <GoalEditModal 
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    goal={editingGoal}
                    onSave={handleSaveGoal}
                />
            )}
            {pendingDeleteGoalId && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setPendingDeleteGoalId(null)}>
                    <div className="glass-panel max-w-sm w-full p-6 rounded-2xl border border-white/10 space-y-4" onClick={e => e.stopPropagation()}>
                        <h3 className="text-lg font-display font-bold text-white">{t('goals.delete')}</h3>
                        <p className="text-sm text-gray-300">{t('goals.confirmDelete')}</p>
                        <div className="flex gap-3 pt-2">
                            <button onClick={() => setPendingDeleteGoalId(null)} className="flex-1 py-3 rounded-xl bg-white/5 text-gray-300 font-display font-bold text-xs uppercase tracking-wider hover:bg-white/10 transition">{t('common.cancel')}</button>
                            <button onClick={confirmDeleteGoal} className="flex-1 py-3 rounded-xl bg-red-600 text-white font-display font-bold text-xs uppercase tracking-wider hover:bg-red-500 transition">{t('common.delete')}</button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default Goals;