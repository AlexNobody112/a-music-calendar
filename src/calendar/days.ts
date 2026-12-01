import { AdventDay, Motif, Palette } from './types';
import { playlist } from './playlist';
import { descriptions } from './descriptions';

export const calendarYear = 2026;

const motifs: Motif[] = ['tree', 'star', 'gift', 'record', 'ornament', 'flower'];
const palettes: Palette[] = ['teal', 'coral', 'mint', 'cream', 'coral', 'teal'];

export const days: AdventDay[] = playlist.map((track, index) => ({
  id: String(index + 1),
  number: index + 1,
  title: track.title,
  illustration: motifs[(index + Math.floor(index / 6)) % motifs.length],
  illustrationAlt: `Геометрическая зимняя иллюстрация к ${index + 1} декабря`,
  palette: palettes[(index + Math.floor(index / 6) * 2) % palettes.length],
  description: descriptions[index + 1],
  media: {
    type: 'youtube',
    videoId: track.videoId,
    label: `${track.artist} — ${track.title}`,
  },
}));
