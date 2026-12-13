
import React, { useEffect, useState } from 'react';

interface SplashScreenProps {
  onFinish: () => void;
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [isFading, setIsFading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('INITIALIZING...');

  useEffect(() => {
    const statuses = [
        'INITIALIZING...',
        'LOADING CORE MODULES...',
        'ESTABLISHING SECURE LINK...',
        'SYNCING BIOMETRICS...',
        'READY'
    ];

    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          return 100;
        }
        const next = prev + 1.5;
        
        // Update status based on progress
        const statusIdx = Math.min(Math.floor((next / 100) * statuses.length), statuses.length - 1);
        setStatus(statuses[statusIdx]);
        
        return next;
      });
    }, 20);

    const fadeTimer = setTimeout(() => {
      setIsFading(true);
    }, 2500);

    const finishTimer = setTimeout(() => {
      onFinish();
    }, 3200);

    return () => {
      clearInterval(progressInterval);
      clearTimeout(fadeTimer);
      clearTimeout(finishTimer);
    };
  }, [onFinish]);

  return (
    <div 
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black transition-opacity duration-1000 ${
        isFading ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Background Grid */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.05]" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

      <div className="relative flex flex-col items-center">
        {/* Animated Icon Container */}
        <div className="relative mb-12 group">
            <div className="absolute inset-0 bg-brand-accent/20 blur-3xl rounded-full animate-pulse"></div>
            <div className="relative z-10 w-32 h-32 flex items-center justify-center">
                <svg 
                    xmlns="http://www.w3.org/2000/svg" 
                    viewBox="0 0 24 24" 
                    fill="currentColor" 
                    className="w-20 h-20 text-brand-accent animate-pulse"
                >
                    <path d="M20.57 14.86L22 13.43L20.57 12L17 15.57L8.43 7L12 3.43L10.57 2L9.14 3.43L7.71 2L5.57 4.14L4.14 2.71L2.71 4.14L4.14 5.57L2 7.71L3.43 9.14L2 10.57L3.43 12L7 8.43L15.57 17L12 20.57L13.43 22L14.86 20.57L16.29 22L18.43 19.86L19.86 21.29L21.29 19.86L19.86 18.43L22 16.29L20.57 14.86Z" />
                </svg>
                {/* Rotating ring */}
                <div className="absolute inset-0 border-2 border-dashed border-brand-accent/20 rounded-full animate-spin-slow"></div>
            </div>
        </div>

        {/* App Title */}
        <div className="text-center mb-16">
            <h1 className="text-5xl font-heading text-white tracking-tight uppercase leading-none">
              GIUSEPPE OS
            </h1>
            <div className="flex items-center justify-center gap-2 mt-2">
                <div className="w-12 h-[1px] bg-white/10" />
                <p className="text-brand-accent text-[8px] font-mono font-bold tracking-[0.4em] uppercase">
                  Command Center v1.0
                </p>
                <div className="w-12 h-[1px] bg-white/10" />
            </div>
        </div>
        
        {/* Loading Section */}
        <div className="w-64">
            <div className="flex justify-between items-end mb-2">
                <p className="text-[9px] font-mono text-brand-accent font-bold animate-pulse">{status}</p>
                <p className="text-[10px] font-mono text-white/40">{Math.round(progress)}%</p>
            </div>
            <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden border border-white/5">
              <div 
                className="h-full bg-brand-accent transition-all duration-100 ease-out shadow-[0_0_10px_rgba(139, 225, 47,0.5)]"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
        </div>
      </div>

      {/* Footer Branding */}
      <div className="absolute bottom-12 flex flex-col items-center gap-2">
        <div className="flex gap-1">
            {[...Array(5)].map((_, i) => (
                <div key={i} className={`w-1 h-1 rounded-full ${i < 3 ? 'bg-brand-accent' : 'bg-white/10'}`} />
            ))}
        </div>
        <p className="text-white/20 text-[8px] font-mono uppercase tracking-[0.3em]">
          Authorized Personnel Only
        </p>
      </div>

      <style>{`
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 8s linear infinite;
        }
      `}</style>
    </div>
  );
};

export default SplashScreen;
