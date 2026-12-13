
import { useState, useEffect, useCallback } from 'react';
import { ReminderSettings } from '../types';
import { useTranslation } from '../context/I18nContext';

type NotificationPermission = 'default' | 'granted' | 'denied';

const useNotifications = (settings: ReminderSettings) => {
  const { t } = useTranslation();
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isSupported, setIsSupported] = useState(false);

  useEffect(() => {
    if ('Notification' in window) {
      setIsSupported(true);
      setPermission(Notification.permission as NotificationPermission);
    }
  }, []);

  const requestPermission = useCallback(async () => {
    if (!isSupported) return;
    const result = await Notification.requestPermission();
    setPermission(result as NotificationPermission);
    return result;
  }, [isSupported]);
  
  const scheduleNotifications = useCallback(() => {
    // FIX: Wrapped in try-catch and added stricter checks to prevent crashes from corrupted data
    try {
      if (permission !== 'granted' || !settings.enabled || !settings.times) {
        return;
      }

      if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(registration => {
          // Cancella le notifiche precedenti per evitare duplicati
          registration.getNotifications({ tag: 'workout-reminder' }).then(notifications => {
            notifications.forEach(notification => notification.close());
          });

          const now = new Date();
          const days = { 'Lunedì': 1, 'Mercoledì': 3, 'Venerdì': 5 };

          Object.entries(settings.times).forEach(([day, time]) => {
            if (!time || typeof time !== 'string') return; // Strict validation
            
            const parts = time.split(':');
            if (parts.length !== 2) return;

            const [hours, minutes] = parts.map(Number);
            if (isNaN(hours) || isNaN(minutes)) return;

            const dayIndex = days[day as keyof typeof days];
            if (dayIndex === undefined) return;

            let nextNotificationDate = new Date();
            nextNotificationDate.setHours(hours, minutes, 0, 0);

            // Calcola il prossimo giorno corretto della settimana
            const currentDayIndex = now.getDay() === 0 ? 7 : now.getDay(); // Domenica = 7
            let dayDifference = dayIndex - currentDayIndex;

            if (dayDifference < 0 || (dayDifference === 0 && now > nextNotificationDate)) {
              dayDifference += 7; // Se è già passato, programma per la prossima settimana
            }
            
            nextNotificationDate.setDate(now.getDate() + dayDifference);

            const timestamp = nextNotificationDate.getTime();
            
            if (timestamp > now.getTime()) {
               const options: NotificationOptions & { showTrigger?: any } = {
                  body: t('notifications.body', { time }),
                  icon: '/icon.svg',
                  tag: 'workout-reminder',
               };

               if ('TimestampTrigger' in window) {
                  options.showTrigger = new (window as any).TimestampTrigger(timestamp);
               } else {
                  // console.warn("TimestampTrigger for notifications is not supported in this browser.");
               }
               
               registration.showNotification(t('notifications.title', { day }), options);
            }
          });
        }).catch(err => console.error("Service Worker Error in Notifications:", err));
      } else {
          // Fallback per browser che non supportano le API avanzate
          // console.warn("Service worker or notification triggers not supported.");
      }
    } catch (error) {
      console.error("Critical error scheduling notifications:", error);
    }

  }, [permission, settings, t]);

  useEffect(() => {
    if (settings.enabled) {
      scheduleNotifications();
    } else {
       // Se le notifiche sono disabilitate, cancella quelle programmate
       if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
          navigator.serviceWorker.ready.then(registration => {
            registration.getNotifications({ tag: 'workout-reminder' }).then(notifications => {
              notifications.forEach(notification => notification.close());
            });
          }).catch(e => console.error("Error clearing notifications", e));
       }
    }
  }, [settings, scheduleNotifications]);

  return { isSupported, permission, requestPermission };
};

export default useNotifications;
