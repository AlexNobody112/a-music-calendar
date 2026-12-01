import { useCallback, useState } from 'react';
import { calendarYear, days } from './days';
import { legacyTrackDays } from './legacyTracks';

const storageKey = `music-advent:${calendarYear}:opened`;

export function readOpenedDays(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (Array.isArray(saved)) {
      return saved.filter((id, index): id is string => (
        typeof id === 'string' && saved.indexOf(id) === index
        && days.some((day) => day.id === id)
      ));
    }
    const legacy: unknown = JSON.parse(localStorage.getItem('spotifyLinks') || '[]');
    if (!Array.isArray(legacy)) return [];
    return days.filter((day) => legacy.some((item) => {
      if (!item || item.hasBeenAdded !== true || typeof item.linkTo !== 'string') return false;
      const trackUrl = item.linkTo.split('?')[0];
      return Object.entries(legacyTrackDays).some(([trackId, dayId]) => (
        dayId === day.id && trackUrl === `https://open.spotify.com/track/${trackId}`
      ));
    })).map((day) => day.id);
  } catch {
    return [];
  }
}

export default function useOpenedDays() {
  const [opened, setOpened] = useState<string[]>(readOpenedDays);
  const markOpened = useCallback((id: string) => {
    setOpened((previous) => {
      if (previous.includes(id)) return previous;
      const next = [...previous, id];
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Keep the current session usable when browser storage is unavailable.
      }
      return next;
    });
  }, []);
  return { opened, markOpened };
}
