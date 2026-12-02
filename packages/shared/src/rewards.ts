import { SoundPackId, ThemeId } from './types';

export interface ThemeSpec {
  id: ThemeId;
  name: string;
  description: string;
  unlockLevel: number;
  previewSwatches: [string, string, string];
  accentHex: string;
}

export interface SoundPackSpec {
  id: SoundPackId;
  name: string;
  description: string;
  unlockLevel: number;
}

export const THEMES: ThemeSpec[] = [
  {
    id: 'calm-glass',
    name: 'Slate & Sage',
    description: 'Low-glare charcoal slate, botanical sage, dusty blue, and terracotta spark.',
    unlockLevel: 1,
    previewSwatches: ['#14181c', '#7ea88e', '#d98a54'],
    accentHex: '#7ea88e',
  },
  {
    id: 'aurora-mist',
    name: 'Nordic Mist',
    description: 'Muted fjord blue-slate with soft eucalyptus and warm ochre cues.',
    unlockLevel: 2,
    previewSwatches: ['#141b22', '#84afa2', '#8aa8c2'],
    accentHex: '#84afa2',
  },
  {
    id: 'warm-ember',
    name: 'Warm Linen',
    description: 'Calm daylight paper neutral with sage ink and muted terracotta.',
    unlockLevel: 3,
    previewSwatches: ['#f3eee5', '#4b785c', '#c2673a'],
    accentHex: '#4b785c',
  },
  {
    id: 'midnight-forest',
    name: 'Moss & Cedar',
    description: 'Quiet pine-slate neutral paired with muted moss and warm cedar.',
    unlockLevel: 4,
    previewSwatches: ['#141915', '#84a67b', '#cc925e'],
    accentHex: '#84a67b',
  },
  {
    id: 'deep-ocean',
    name: 'Harbor Blue',
    description: 'Softened coastal slate with sea-sage and muted amber.',
    unlockLevel: 5,
    previewSwatches: ['#131a21', '#7b9db8', '#d4975c'],
    accentHex: '#7b9db8',
  },
  {
    id: 'starlight-mono',
    name: 'Warm Stone',
    description: 'Architectural putty and warm bone neutrals for minimal stimulation.',
    unlockLevel: 6,
    previewSwatches: ['#171615', '#b6afa3', '#c87c54'],
    accentHex: '#b6afa3',
  },
];

export const SOUND_PACKS: SoundPackSpec[] = [
  {
    id: 'soft-chimes',
    name: 'Soft Chimes',
    description: 'Gentle harmonic sine bells that reward without startling.',
    unlockLevel: 1,
  },
  {
    id: 'lofi-clicks',
    name: 'Lo-Fi Mechanical',
    description: 'Warm tactile pops and crisp wooden key clicks.',
    unlockLevel: 1,
  },
  {
    id: 'warm-marimba',
    name: 'Warm Marimba',
    description: 'Upbeat woody marimba triads for extra dopamine.',
    unlockLevel: 2,
  },
  {
    id: 'zen-bell',
    name: 'Zen Singing Bowl',
    description: 'Resonant meditation tones with calming decay.',
    unlockLevel: 4,
  },
  {
    id: 'silent',
    name: 'Silent Mode',
    description: 'Visual micro-animations only, zero audio.',
    unlockLevel: 1,
  },
];

export function isThemeUnlocked(themeId: ThemeId, level: number): boolean {
  const spec = THEMES.find((t) => t.id === themeId);
  return spec ? level >= spec.unlockLevel : true;
}

export function isSoundPackUnlocked(packId: SoundPackId, level: number): boolean {
  const spec = SOUND_PACKS.find((s) => s.id === packId);
  return spec ? level >= spec.unlockLevel : true;
}
