import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from '../context/I18nContext';

interface ResetConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const HOLD_DURATION = 2000; // 2 seconds to confirm

const ResetConfirmationModal: React.FC<ResetConfirmationModalProps> = ({ isOpen, onClose, onConfirm }) => {
    const { t } = useTranslation();
    const [progress, setProgress] = useState(0);
    const intervalRef = useRef<number | null>(null);
    const timeoutRef = useRef<number | null>(null);

    const startHolding = () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        if (timeoutRef.current) clearTimeout(timeoutRef.current);

        // Start the progress interval
        const startTime = Date.now();
        intervalRef.current = window.setInterval(() => {
            const elapsedTime = Date.now() - startTime;
            const newProgress = Math.min((elapsedTime / HOLD_DURATION) * 100, 100);
            setProgress(newProgress);
        }, 16); // ~60fps

        // Set a timeout for when the hold is complete
        timeoutRef.current = window.setTimeout(() => {
            if (intervalRef.current) clearInterval(intervalRef.current);
            onConfirm();
        }, HOLD_DURATION);
    };

    const stopHolding = () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        intervalRef.current = null;
        timeoutRef.current = null;
        // Reset progress with a slight delay for better UX
        setTimeout(() => setProgress(0), 200);
    };

    useEffect(() => {
        // Cleanup on unmount or if modal is closed
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, []);

    useEffect(() => {
        if (!isOpen) {
            stopHolding();
        }
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50 p-4"
            onClick={onClose}
        >
            <div
                className="bg-gray-800 rounded-xl shadow-lg p-6 w-full max-w-md border-2 border-red-500/50 relative"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="text-center">
                    <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-900">
                        <svg className="h-6 w-6 text-red-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                    <h3 className="mt-4 text-lg leading-6 font-bold text-red-400" id="modal-title">
                        {t('resetModal.title')}
                    </h3>
                    <div className="mt-2 px-4 py-2">
                        <p className="text-sm text-gray-300">
                            {t('resetModal.warning')}
                        </p>
                    </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-3 bg-gray-700 text-base font-medium text-white hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 sm:text-sm transition"
                    >
                        {t('common.cancel')}
                    </button>
                    <button
                        type="button"
                        onMouseDown={startHolding}
                        onMouseUp={stopHolding}
                        onMouseLeave={stopHolding}
                        onTouchStart={(e) => { e.preventDefault(); startHolding(); }}
                        onTouchEnd={stopHolding}
                        className="w-full relative inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-3 bg-red-800 text-base font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:text-sm transition-colors overflow-hidden prevent-select"
                    >
                        <div 
                            className="absolute top-0 left-0 h-full bg-red-600/70 transition-all duration-100"
                            style={{ width: `${progress}%` }}
                        ></div>
                        <span className="relative z-10">
                            {progress < 100 ? t('resetModal.holdToConfirm') : t('resetModal.confirmed')}
                        </span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ResetConfirmationModal;