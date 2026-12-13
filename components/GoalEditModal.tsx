import React, { useState, useEffect } from 'react';
import { Goal } from '../types';
import { useTranslation } from '../context/I18nContext';

interface GoalEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  goal: Goal | null;
  onSave: (goal: Goal) => void;
}

const GoalEditModal: React.FC<GoalEditModalProps> = ({ isOpen, onClose, goal, onSave }) => {
  const { t } = useTranslation();
  const [formState, setFormState] = useState({
    title: '',
    currentValue: 0,
    targetValue: 100,
  });
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (goal) {
      setFormState({
        title: goal.title,
        currentValue: goal.currentValue,
        targetValue: goal.targetValue,
      });
    } else {
      setFormState({
        title: '',
        currentValue: 0,
        targetValue: 100,
      });
    }
    setFormError(null);
  }, [goal, isOpen]);

  if (!isOpen) return null;

  const handleChange = (field: keyof typeof formState, value: string | number) => {
    setFormError(null);
    const numericValue = typeof value === 'string' ? parseFloat(value.replace(',', '.')) : value;
    setFormState(prev => ({ 
      ...prev, 
      [field]: field === 'title' ? String(value) : (isNaN(numericValue) ? 0 : numericValue) 
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formState.targetValue <= formState.currentValue) {
      setFormError(t('goalEditModal.errorTargetValue'));
      return;
    }
    const id = goal?.id || `goal_${Date.now()}`;
    onSave({ ...formState, id });
  };

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="glass-panel rounded-2xl shadow-2xl p-6 w-full max-w-md border border-white/10 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-2 right-2 w-11 h-11 flex items-center justify-center rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition"
          aria-label={t('common.close')}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <h2 className="text-xl font-black text-white mb-4 pr-10">
          {goal ? t('goalEditModal.editTitle') : t('goalEditModal.addTitle')}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-medium">
              {formError}
            </div>
          )}
          <div>
            <label htmlFor="goal-title" className="text-xs text-gray-400 mb-1.5 block font-bold uppercase tracking-wider">{t('goalEditModal.goalTitle')}</label>
            <input
              id="goal-title"
              type="text"
              value={formState.title}
              onChange={(e) => handleChange('title', e.target.value)}
              className="w-full bg-brand-surface text-white placeholder-gray-500 rounded-xl p-2.5 border border-white/10 focus:outline-none focus:border-brand-accent transition"
              placeholder={t('goalEditModal.goalTitlePlaceholder')}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
             <div>
                <label htmlFor="goal-current" className="text-xs text-gray-400 mb-1.5 block font-bold uppercase tracking-wider">{t('goalEditModal.currentValue')}</label>
                <input
                  id="goal-current"
                  type="number"
                  step="any"
                  value={formState.currentValue}
                  onChange={(e) => handleChange('currentValue', e.target.value)}
                  className="w-full bg-brand-surface text-white placeholder-gray-500 rounded-xl p-2.5 border border-white/10 focus:outline-none focus:border-brand-accent transition tabular-nums"
                  required
                />
              </div>
               <div>
                <label htmlFor="goal-target" className="text-xs text-gray-400 mb-1.5 block font-bold uppercase tracking-wider">{t('goalEditModal.targetValue')}</label>
                <input
                  id="goal-target"
                  type="number"
                  step="any"
                  value={formState.targetValue}
                  onChange={(e) => handleChange('targetValue', e.target.value)}
                  className="w-full bg-brand-surface text-white placeholder-gray-500 rounded-xl p-2.5 border border-white/10 focus:outline-none focus:border-brand-accent transition tabular-nums"
                  required
                />
              </div>
          </div>
          <div className="flex justify-end space-x-3 pt-4">
            <button type="button" onClick={onClose} className="px-4 py-2.5 min-h-[44px] rounded-xl text-gray-300 bg-brand-surface border border-white/10 hover:bg-white/10 transition font-semibold">
              {t('common.cancel')}
            </button>
            <button type="submit" className="px-4 py-2.5 min-h-[44px] rounded-xl text-white bg-brand-accent hover:bg-brand-accent/90 transition font-bold">
              {t('goalEditModal.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default GoalEditModal;