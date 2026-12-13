import React, { useState } from 'react';
import { useTranslation } from '../context/I18nContext';

interface RestoreOptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (options: { restoreSettings: boolean; restoreHistory: boolean }) => void;
}

const RestoreOptionsModal: React.FC<RestoreOptionsModalProps> = ({ isOpen, onClose, onConfirm }) => {
    const { t } = useTranslation();
    const [restoreSettings, setRestoreSettings] = useState(true);
    const [restoreHistory, setRestoreHistory] = useState(false);

    if (!isOpen) return null;

    const handleConfirmClick = () => {
        onConfirm({ restoreSettings, restoreHistory });
    };

    return (
        <div
            className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50 p-4"
            onClick={onClose}
        >
            <div
                className="bg-gray-800 rounded-xl shadow-lg p-6 w-full max-w-md border border-gray-700 relative"
                onClick={(e) => e.stopPropagation()}
            >
                <button
                    onClick={onClose}
                    className="absolute top-3 right-3 text-gray-400 hover:text-white transition"
                    aria-label={t('common.close')}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
                <h2 className="text-xl font-bold text-teal-400 mb-2">
                    {t('settingsView.backup.restoreOptions.title')}
                </h2>
                <p className="text-gray-400 text-sm mb-6">
                    {t('settingsView.backup.restoreOptions.description')}
                </p>

                <div className="space-y-4">
                    <label className="block p-4 bg-gray-900/50 rounded-lg cursor-pointer border-2 border-transparent has-[:checked]:border-teal-500 transition prevent-select">
                        <div className="flex items-start">
                            <input
                                type="checkbox"
                                checked={restoreSettings}
                                onChange={() => setRestoreSettings(prev => !prev)}
                                className="mt-1 h-4 w-4 rounded border-gray-600 bg-gray-700 text-teal-600 focus:ring-teal-500"
                            />
                            <div className="ml-3">
                                <p className="font-semibold text-white">{t('settingsView.backup.restoreOptions.settingsLabel')}</p>
                                <p className="text-xs text-gray-400">{t('settingsView.backup.restoreOptions.settingsDescription')}</p>
                            </div>
                        </div>
                    </label>

                    <label className="block p-4 bg-gray-900/50 rounded-lg cursor-pointer border-2 border-transparent has-[:checked]:border-teal-500 transition prevent-select">
                        <div className="flex items-start">
                            <input
                                type="checkbox"
                                checked={restoreHistory}
                                onChange={() => setRestoreHistory(prev => !prev)}
                                className="mt-1 h-4 w-4 rounded border-gray-600 bg-gray-700 text-teal-600 focus:ring-teal-500"
                            />
                            <div className="ml-3">
                                <p className="font-semibold text-white">{t('settingsView.backup.restoreOptions.historyLabelMerge')}</p>
                                <p className="text-xs text-gray-400">{t('settingsView.backup.restoreOptions.historyDescriptionMerge')}</p>
                            </div>
                        </div>
                    </label>
                </div>

                <div className="flex justify-end space-x-3 pt-6 mt-4 border-t border-gray-700">
                    <button type="button" onClick={onClose} className="px-4 py-2 rounded-md text-gray-300 bg-gray-700 hover:bg-gray-600 transition font-semibold">
                        {t('common.cancel')}
                    </button>
                    <button onClick={handleConfirmClick} className="px-4 py-2 rounded-md text-white bg-teal-600 hover:bg-teal-500 transition font-semibold">
                        {t('settingsView.backup.restoreOptions.confirmButton')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default RestoreOptionsModal;