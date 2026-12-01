export type Palette = 'coral' | 'teal' | 'mint' | 'cream';
export type Motif = 'tree' | 'star' | 'gift' | 'record' | 'ornament' | 'flower';

export interface AdventDay {
  id: string;
  number: number;
  title: string;
  illustration: Motif | string;
  illustrationAlt: string;
  palette: Palette;
  description?: string;
  media: { type: 'youtube'; videoId: string | null; label: string };
}
