import React, { useState, useEffect } from 'react';
import { NutritionalPlanEntry, NutritionalDayName } from '../types';
import { useTranslation } from '../context/I18nContext';

// Define a simple animation class for the content card
const animationStyles = `
@keyframes fade-in {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
}
.animate-fade-in {
    animation: fade-in 0.3s ease-out forwards;
}
`;

interface NutritionViewProps {
    nutritionalPlan: NutritionalPlanEntry[];
    onUpdatePlan: (newPlan: NutritionalPlanEntry[]) => void;
}

const DayTypeBadge: React.FC<{ type: 'ON' | 'OFF' | 'RIPOSO' }> = ({ type }) => {
    const { t } = useTranslation();
    const styles = {
        ON: 'bg-green-500/10 text-green-400 border-green-500/20',
        OFF: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
        RIPOSO: 'bg-gray-500/10 text-gray-400 border-gray-500/20'
    };
    const textKey = type === 'RIPOSO' ? 'REST' : type;
    
    return (
        <span className={`px-3 py-1 text-[10px] font-display font-bold uppercase rounded-lg border ${styles[type]}`}>
            {t(`nutritionView.dayType.${textKey}`)}
        </span>
    );
};

const MealSection: React.FC<{ 
    title: string; 
    icon: React.ReactNode; 
    content: string; 
    isEditing: boolean;
    placeholder?: string;
    onContentChange: (newContent: string) => void;
}> = ({ title, icon, content, isEditing, placeholder, onContentChange }) => (
    <div className="relative">
        <h3 className="text-[10px] font-display font-bold text-brand-accent mb-3 flex items-center gap-2 uppercase tracking-widest">
            <div className="p-1.5 bg-brand-accent/10 rounded-lg border border-brand-accent/20">
                {icon}
            </div>
            {title}
        </h3>
        <div className="pl-10">
            {isEditing ? (
                <textarea
                    value={content}
                    onChange={(e) => onContentChange(e.target.value)}
                    placeholder={placeholder}
                    rows={3}
                    className="w-full bg-black/40 text-white placeholder-gray-600 rounded-lg p-3 border border-white/10 focus:border-brand-accent/50 focus:outline-none font-mono text-xs transition-colors"
                />
            ) : (
                <p className="text-gray-300 text-xs font-mono leading-relaxed whitespace-pre-wrap">
                    {content || <span className="italic text-gray-600">{placeholder}</span>}
                </p>
            )}
        </div>
    </div>
);


const NutritionView: React.FC<NutritionViewProps> = ({ nutritionalPlan, onUpdatePlan }) => {
    const { t } = useTranslation();
    const [selectedDay, setSelectedDay] = useState<NutritionalDayName>(nutritionalPlan[0]?.dayKey || 'LUNEDÌ');
    const [isEditing, setIsEditing] = useState(false);
    const [editedPlan, setEditedPlan] = useState<NutritionalPlanEntry[]>([]);

    useEffect(() => {
        // Deep copy to prevent direct mutation of props
        setEditedPlan(JSON.parse(JSON.stringify(nutritionalPlan)));
    }, [nutritionalPlan]);

    const handleSave = () => {
        onUpdatePlan(editedPlan);
        setIsEditing(false);
    };

    const handleCancel = () => {
        setEditedPlan(JSON.parse(JSON.stringify(nutritionalPlan)));
        setIsEditing(false);
    };

    const handleInputChange = (field: keyof Omit<NutritionalPlanEntry, 'dayKey' | 'dayType'>, value: string) => {
        setEditedPlan(prevPlan => 
            prevPlan.map(day => 
                day.dayKey === selectedDay ? { ...day, [field]: value } : day
            )
        );
    };
    
    const selectedPlanData = editedPlan.find(p => p.dayKey === selectedDay);

    const dayKeyMapping: Record<NutritionalDayName, string> = {
        'LUNEDÌ': 'days.monday',
        'MARTEDÌ': 'days.tuesday',
        'MERCOLEDÌ': 'days.wednesday',
        'GIOVEDÌ': 'days.thursday',
        'VENERDÌ': 'days.friday',
        'SABATO': 'days.saturday',
        'DOMENICA': 'days.sunday',
    };

    return (
        <>
            <style>{animationStyles}</style>
            <div className="p-4 md:p-6 space-y-8 pb-24">
                 <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h2 className="text-3xl font-display font-black text-white tracking-tighter uppercase">{t('bottomNav.nutrition')}</h2>
                        <p className="text-xs text-gray-400 font-mono mt-0.5">Upper / Lower Green Theory · Obiettivi & Pasti Giornalieri</p>
                    </div>
                    {!isEditing ? (
                        <button 
                            onClick={() => setIsEditing(true)} 
                            className="text-[10px] font-display font-bold text-brand-accent uppercase tracking-widest px-4 py-2 rounded-lg bg-brand-accent/10 border border-brand-accent/20 hover:bg-brand-accent/20 transition flex items-center gap-2"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>
                            {t('nutritionView.editPlan')}
                        </button>
                    ) : (
                        <div className="flex items-center space-x-2">
                            <button 
                                onClick={handleCancel} 
                                className="text-[10px] font-display font-bold text-gray-400 uppercase tracking-widest px-4 py-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition"
                            >
                                {t('common.cancel')}
                            </button>
                            <button 
                                onClick={handleSave} 
                                className="text-[10px] font-display font-bold text-white uppercase tracking-widest px-4 py-2 rounded-lg bg-brand-accent border border-brand-accent shadow-[0_0_15px_rgba(255,107,0,0.3)] transition"
                            >
                                {t('nutritionView.saveChanges')}
                            </button>
                        </div>
                    )}
                </header>

                {/* Macro & Target Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    <div className="glass-panel p-3 border border-white/5 rounded-xl text-center">
                        <span className="text-[9px] font-mono uppercase text-gray-400 block tracking-wider">Calorie</span>
                        <span className="text-sm font-display font-black text-brand-accent">2.500–2.600</span>
                        <span className="text-[9px] text-gray-500 font-mono block">kcal/die</span>
                    </div>
                    <div className="glass-panel p-3 border border-white/5 rounded-xl text-center">
                        <span className="text-[9px] font-mono uppercase text-gray-400 block tracking-wider">Proteine</span>
                        <span className="text-sm font-display font-black text-green-400">140–150 g</span>
                        <span className="text-[9px] text-gray-500 font-mono block">fisse/die</span>
                    </div>
                    <div className="glass-panel p-3 border border-white/5 rounded-xl text-center">
                        <span className="text-[9px] font-mono uppercase text-gray-400 block tracking-wider">Grassi</span>
                        <span className="text-sm font-display font-black text-yellow-400">65–75 g</span>
                        <span className="text-[9px] text-gray-500 font-mono block">al giorno</span>
                    </div>
                    <div className="glass-panel p-3 border border-white/5 rounded-xl text-center">
                        <span className="text-[9px] font-mono uppercase text-gray-400 block tracking-wider">Creatina</span>
                        <span className="text-sm font-display font-black text-blue-400">5 g</span>
                        <span className="text-[9px] text-gray-500 font-mono block">ogni giorno</span>
                    </div>
                    <div className="glass-panel p-3 border border-white/5 rounded-xl text-center col-span-2 sm:col-span-1">
                        <span className="text-[9px] font-mono uppercase text-gray-400 block tracking-wider">Acqua</span>
                        <span className="text-sm font-display font-black text-cyan-400">2–2,5 L+</span>
                        <span className="text-[9px] text-gray-500 font-mono block">al giorno</span>
                    </div>
                </div>

                {/* Day Selector */}
                <div className="flex space-x-2 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
                    {editedPlan.map(entry => (
                        <button
                            key={entry.dayKey}
                            onClick={() => setSelectedDay(entry.dayKey)}
                            className={`px-5 py-2 rounded-lg text-[10px] font-display font-bold uppercase tracking-widest transition-all duration-300 whitespace-nowrap border ${selectedDay === entry.dayKey ? 'bg-brand-accent text-white border-brand-accent shadow-[0_0_15px_rgba(255,107,0,0.3)]' : 'bg-white/5 text-gray-500 border-white/5 hover:text-gray-300 hover:border-white/10'}`}
                        >
                            {t(dayKeyMapping[entry.dayKey])}
                        </button>
                    ))}
                </div>

                {/* Content Card */}
                {selectedPlanData && (
                    <div key={selectedDay} className="glass-panel p-6 border border-white/5 animate-fade-in relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-brand-accent/5 -rotate-45 translate-x-16 -translate-y-16 pointer-events-none"></div>
                        
                        <div className="flex justify-between items-center mb-6 relative z-10">
                            {isEditing ? (
                                <input
                                    type="text"
                                    value={selectedPlanData.activity}
                                    onChange={(e) => handleInputChange('activity', e.target.value)}
                                    className="text-xl font-display font-black text-white uppercase tracking-tight bg-black/40 rounded-lg px-3 py-1.5 w-2/3 border border-white/10 focus:border-brand-accent/50 focus:outline-none"
                                />
                            ) : (
                                <h2 className="text-xl font-display font-black text-white uppercase tracking-tight">{selectedPlanData.activity}</h2>
                            )}
                            <DayTypeBadge type={selectedPlanData.dayType} />
                        </div>
                        
                        <div className="space-y-8 relative z-10">
                           <MealSection 
                                title={t('nutritionView.breakfast')}
                                icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" /><path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" /></svg>}
                                content={selectedPlanData.breakfast || ''}
                                isEditing={isEditing}
                                onContentChange={(value) => handleInputChange('breakfast', value)}
                                placeholder={t('nutritionView.breakfastPlaceholder')}
                           />
                           <MealSection 
                                title={t('nutritionView.lunch')}
                                icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 14.464A1 1 0 106.465 13.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm-.707-2.122a1 1 0 011.414 0l.707.707a1 1 0 11-1.414 1.414l-.707-.707a1 1 0 010-1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" /></svg>}
                                content={selectedPlanData.lunch}
                                isEditing={isEditing}
                                onContentChange={(value) => handleInputChange('lunch', value)}
                           />
                           <MealSection 
                                title={t('nutritionView.snack')}
                                icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2v10.333zM8 8h2V5a1 1 0 011-1h1V2H9a2 2 0 00-2 2v4z" /></svg>}
                                content={selectedPlanData.snack || ''}
                                isEditing={isEditing}
                                onContentChange={(value) => handleInputChange('snack', value)}
                                placeholder={t('nutritionView.snackPlaceholder')}
                           />
                           <MealSection 
                                title={t('nutritionView.dinner')}
                                icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" /></svg>}
                                content={selectedPlanData.dinner}
                                isEditing={isEditing}
                                onContentChange={(value) => handleInputChange('dinner', value)}
                           />
                        </div>
                    </div>
                )}

                {/* Practical Notes & Monitoring Guide from Official PDF */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="glass-panel p-5 border border-white/5 rounded-2xl space-y-2.5">
                        <div className="flex items-center gap-2 text-brand-accent font-display font-bold text-xs uppercase tracking-wider">
                            <span>🍞</span>
                            <span>Pane e Gallette di Mais</span>
                        </div>
                        <ul className="text-xs text-gray-300 font-mono space-y-1.5 list-disc list-inside">
                            <li>Puoi sostituire il pane con le gallette di mais.</li>
                            <li><strong className="text-white">Riferimento:</strong> 50 g pane ≈ 35–40 g gallette (densità energetica diversa).</li>
                            <li>Le grammature di riso, pasta, avena e pane sono <strong className="text-white">a crudo</strong>.</li>
                            <li>Il pane sazia di più; le gallette sono pratiche pre/post workout.</li>
                        </ul>
                    </div>

                    <div className="glass-panel p-5 border border-white/5 rounded-2xl space-y-2.5">
                        <div className="flex items-center gap-2 text-green-400 font-display font-bold text-xs uppercase tracking-wider">
                            <span>📊</span>
                            <span>Monitoraggio Prime 3–4 Settimane</span>
                        </div>
                        <ul className="text-xs text-gray-300 font-mono space-y-1.5 list-disc list-inside">
                            <li><strong className="text-white">Peso:</strong> 3–4 mattine a settimana (usa la media settimanale).</li>
                            <li><strong className="text-white">Vita:</strong> 1 volta a settimana nelle stesse condizioni.</li>
                            <li><strong className="text-white">Forza:</strong> registra costantemente carichi e ripetizioni.</li>
                            <li>Se la vita scende e la forza sale: mantieni le calorie invariate!</li>
                        </ul>
                    </div>
                </div>
            </div>
        </>
    );
};

export default NutritionView;
