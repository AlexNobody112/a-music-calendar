import { useEffect, useState } from 'react';
import { calendarYear } from './days';
import { AdventDay } from './types';

export function isDayAvailable(day: AdventDay, now: Date, preview = false): boolean {
  return (__IS_DEV__ && preview) || now >= new Date(calendarYear, 11, day.number);
}

export function useCalendarClock(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return now;
}
