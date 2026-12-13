import React, { useMemo, useState } from 'react';
import { SetLog } from '../types';
import { useTranslation } from '../context/I18nContext';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Brush, Label } from 'recharts';


interface HistoricalData {
  date: number;
  sets: SetLog[];
}

interface ChartModalProps {
  isOpen: boolean;
  onClose: () => void;
  exerciseName: string;
  data: HistoricalData[];
}

// Funzione generica per calcolare la media mobile
const calculateMovingAverage = (
  data: any[],
  dataKey: string,
  resultKey: string,
  windowSize: number
): any[] => {
  if (!data || data.length < windowSize) {
    return data.map(d => ({ ...d, [resultKey]: null }));
  }

  return data.map((entry, index, arr) => {
    if (index < windowSize - 1) {
      return { ...entry, [resultKey]: null };
    }
    
    const slice = arr.slice(index - windowSize + 1, index + 1);
    const validSlice = slice.filter(d => typeof d[dataKey] === 'number');

    if (validSlice.length < windowSize) {
        return { ...entry, [resultKey]: null };
    }

    const sum = validSlice.reduce((acc, val) => acc + val[dataKey], 0);
    const avg = sum / windowSize;
    
    return { ...entry, [resultKey]: parseFloat(avg.toFixed(2)) };
  });
};

const CustomChartTooltip: React.FC<any> = ({ active, payload, label, locale }) => {
    if (active && payload && payload.length) {
        return (
            <div className="glass-panel bg-black/90 p-3 border border-white/15 rounded-xl shadow-xl">
                <p className="text-xs font-mono text-gray-400 font-bold mb-1">{label}</p>
                {payload.map((pld: any) => (
                    pld.value !== null && (
                        <p key={pld.dataKey} style={{ color: pld.stroke }} className="text-sm font-mono font-semibold tabular-nums">
                            {`${pld.name}: ${Number(pld.value).toLocaleString(locale || 'it-IT')}`}
                        </p>
                    )
                ))}
            </div>
        );
    }
    return null;
};


const ChartModal: React.FC<ChartModalProps> = ({ isOpen, onClose, exerciseName, data }) => {
  const { t, locale } = useTranslation();
  const [dateRange, setDateRange] = useState<'all' | 'lastMonth' | 'lastYear'>('all');

  const processedData = useMemo(() => {
    if (!isOpen) return [];
    const now = new Date();
    let startTimestamp: number;

    switch (dateRange) {
        case 'lastMonth':
            startTimestamp = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate()).getTime();
            break;
        case 'lastYear':
            startTimestamp = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()).getTime();
            break;
        case 'all':
        default:
            startTimestamp = 0;
            break;
    }

    const filteredData = (data || []).filter(entry => entry.date >= startTimestamp);

    const chartData = filteredData
      .map(entry => {
          if (!entry.sets || entry.sets.length === 0) return null;

          const validSets = entry.sets.filter(s => {
              const w = Number(String(s.weight).replace(',', '.'));
              const r = Number(s.reps);
              return s.completed && w > 0 && r > 0;
          });
          if (validSets.length === 0) return null;

          const numericWeights = validSets.map(s => Number(String(s.weight).replace(',', '.')));
          const numericReps = validSets.map(s => Number(s.reps));

          const maxWeight = Math.max(...numericWeights);
          const avgReps = numericReps.reduce((sum, rep) => sum + rep, 0) / numericReps.length;
          
          return {
              date: entry.date,
              name: new Date(entry.date).toLocaleDateString(locale, { day: '2-digit', month: 'short' }),
              [t('chartModal.maxWeight')]: maxWeight,
              [t('chartModal.avgReps')]: parseFloat(avgReps.toFixed(1)),
          };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => a.date - b.date);

    const withWeightMA = calculateMovingAverage(chartData, t('chartModal.maxWeight'), t('chartModal.movingAvgWeight'), 5);
    return calculateMovingAverage(withWeightMA, t('chartModal.avgReps'), t('chartModal.movingAvgReps'), 5);

  }, [isOpen, data, t, locale, dateRange]);

  if (!isOpen) return null;

  const showChart = processedData && processedData.length > 1;

  return (
    <div 
      className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center z-50 p-4"
      onClick={onClose}
    >
      <div 
        className="glass-panel rounded-2xl shadow-2xl p-6 w-full max-w-3xl border border-white/10 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button 
          onClick={onClose}
          className="absolute top-3 right-3 p-2 text-gray-400 hover:text-white transition"
          aria-label={t('common.close')}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <h2 className="text-xl font-display font-black uppercase tracking-tight text-brand-accent mb-1">{t('chartModal.title')}</h2>
        <h3 className="text-base font-display font-bold text-gray-200 mb-4 pr-8 truncate">{exerciseName}</h3>
        
        <div className="flex justify-center mb-4 bg-black/40 border border-white/10 rounded-xl p-1 text-xs">
          {(['all', 'lastMonth', 'lastYear'] as const).map(filter => (
            <button
              key={filter}
              onClick={() => setDateRange(filter)}
              className={`flex-1 px-3 py-2 rounded-lg font-display font-bold uppercase tracking-wider transition ${dateRange === filter ? 'bg-brand-accent text-black' : 'text-gray-400 hover:text-white'}`}
            >
              {t(`chartModal.dateFilter.${filter}`)}
            </button>
          ))}
        </div>
        
        {showChart ? (
          <ResponsiveContainer width="100%" height={380}>
            <LineChart
              data={processedData}
              margin={{ top: 5, right: 20, left: 10, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
              <XAxis dataKey="name" stroke="#9CA3AF" fontSize={11}>
                 <Label value={t('chartModal.session')} offset={-15} position="insideBottom" fill="#9CA3AF" fontSize={11} />
              </XAxis>
              <YAxis 
                yAxisId="left"
                stroke="#8BE12F" 
                fontSize={11}
                domain={[dataMin => (Math.floor(dataMin * 0.9)), dataMax => (Math.ceil(dataMax * 1.1))]}
              >
                <Label value={t('chartModal.weightLabel')} angle={-90} position="insideLeft" style={{ textAnchor: 'middle' }} fill="#8BE12F" fontSize={11} />
              </YAxis>
              <YAxis 
                yAxisId="right"
                orientation="right"
                stroke="#A78BFA"
                fontSize={11}
                domain={[dataMin => (Math.floor(dataMin * 0.9)), dataMax => (Math.ceil(dataMax * 1.1))]}
              >
                <Label value={t('chartModal.repsLabel')} angle={-90} position="insideRight" style={{ textAnchor: 'middle' }} fill="#A78BFA" fontSize={11} />
              </YAxis>
              <Tooltip
                content={<CustomChartTooltip locale={locale} />}
                cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
              />
              <Legend wrapperStyle={{paddingTop: '20px'}}/>
              <Line yAxisId="left" type="monotone" dataKey={t('chartModal.maxWeight')} name={t('chartModal.maxWeight')} stroke="#8BE12F" strokeWidth={2.5} activeDot={{ r: 7 }} dot={{ r: 3.5 }} />
              <Line yAxisId="left" type="monotone" dataKey={t('chartModal.movingAvgWeight')} name={t('chartModal.movingAvgWeight')} stroke="#8BE12F" strokeWidth={1.5} strokeDasharray="5 5" dot={false} />
              <Line yAxisId="right" type="monotone" dataKey={t('chartModal.avgReps')} name={t('chartModal.avgReps')} stroke="#A78BFA" strokeWidth={2.5} activeDot={{ r: 7 }} dot={{ r: 3.5 }} />
              <Line yAxisId="right" type="monotone" dataKey={t('chartModal.movingAvgReps')} name={t('chartModal.movingAvgReps')} stroke="#A78BFA" strokeWidth={1.5} strokeDasharray="5 5" dot={false} />
              <Brush dataKey="name" height={28} stroke="#8BE12F" fill="#121215" />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-[340px] flex items-center justify-center">
            <p className="text-gray-500 font-mono text-xs uppercase tracking-wider">{t('chartModal.insufficientData')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChartModal;