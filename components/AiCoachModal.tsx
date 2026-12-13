import React from 'react';
import { useTranslation } from '../context/I18nContext';

interface AiCoachModalProps {
  isOpen: boolean;
  isLoading: boolean;
  error: string | null;
  analysisResult: string | null;
  onClose: () => void;
  onRetry?: () => void;
}

const AiCoachModal: React.FC<AiCoachModalProps> = ({ isOpen, isLoading, error, analysisResult, onClose, onRetry }) => {
  const { t } = useTranslation();
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-800 rounded-xl shadow-lg p-4 sm:p-6 w-full max-w-lg border border-gray-700 relative flex flex-col"
        style={{ maxHeight: '90vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-shrink-0">
            <div className="flex justify-between items-start">
                <div>
                    <h2 className="text-xl font-bold text-teal-400 mb-1">{t('aiCoachModal.completedTitle')}</h2>
                    <p className="text-gray-400 text-sm">{t('aiCoachModal.title')}</p>
                </div>
                <button
                    onClick={onClose}
                    className="text-gray-400 hover:text-white transition"
                    aria-label={t('common.close')}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>
            <hr className="border-gray-700 my-4"/>
        </div>

        <div className="flex-grow overflow-y-auto pr-2 no-pull-refresh">
          {isLoading && (
            <div className="flex flex-col items-center justify-center text-center p-8">
               <svg className="animate-spin h-10 w-10 text-teal-500 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <p className="text-white font-semibold">{t('aiCoachModal.loading')}</p>
            </div>
          )}
          {error && (
            <div className="text-center p-8 bg-red-900/20 rounded-lg flex flex-col items-center">
                <p className="text-red-400 font-semibold mb-4">{error}</p>
                {onRetry && (
                    <button 
                        onClick={onRetry}
                        className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-md font-semibold transition flex items-center gap-2"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                        </svg>
                        {t('common.retry')}
                    </button>
                )}
            </div>
          )}
          {analysisResult && (
            <p className="text-gray-300 whitespace-pre-wrap">{analysisResult}</p>
          )}
        </div>
        
        <div className="flex justify-end pt-4 flex-shrink-0">
          <button onClick={onClose} className="px-5 py-2 rounded-md text-white bg-teal-600 hover:bg-teal-500 transition font-semibold">
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AiCoachModal;