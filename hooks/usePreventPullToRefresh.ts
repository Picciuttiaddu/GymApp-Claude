
import React, { useEffect } from 'react';

export const usePreventPullToRefresh = (ref: React.RefObject<HTMLElement>) => {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    let startY = 0;

    const handleTouchStart = (e: TouchEvent) => {
      const target = e.target as HTMLElement;
      // Se l'utente tocca un input o una textarea, non interferire con il focus nativo
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }

      startY = e.touches[0].pageY;

      if (element.scrollTop === 0) {
        element.scrollTop = 1;
      } 
      else if (element.scrollHeight - element.scrollTop <= element.clientHeight) {
        element.scrollTop = element.scrollTop - 1;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
        const target = e.target as HTMLElement;
        // Permetti lo scroll e l'interazione nativa dentro i campi di testo
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
          return;
        }

        const y = e.touches[0].pageY;
        const scrollTop = element.scrollTop;
        
        if (scrollTop <= 1 && y > startY) {
            if (e.cancelable) e.preventDefault();
        }
    };

    element.addEventListener('touchstart', handleTouchStart, { passive: false });
    element.addEventListener('touchmove', handleTouchMove, { passive: false });

    return () => {
        element.removeEventListener('touchstart', handleTouchStart);
        element.removeEventListener('touchmove', handleTouchMove);
    };
  }, [ref]);
};
