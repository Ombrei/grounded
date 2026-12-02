import { SoundPackId, ThemeId } from './types';

export interface ThemeSpec {
  id: ThemeId;
  name: string;
  description: string;
  unlockLevel: number;
  previewGradient: string;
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
    name: 'Calm Glassmorphic Dark',
    description: 'Frosted obsidian glass with soothing indigo & teal glow.',
    unlockLevel: 1,
    previewGradient: 'linear-gradient(135deg, #0b1020 0%, #1a2442 50%, #0e3a4a 100%)',
    accentHex: '#6366f1',
  },
  {
    id: 'aurora-mist',
    name: 'Aurora Mist',
    description: 'Northern emerald and soft cyan shimmer for fresh focus.',
    unlockLevel: 2,
    previewGradient: 'linear-gradient(135deg, #071618 0%, #0f2e34 55%, #164e4b 100%)',
    accentHex: '#2dd4bf',
  },
  {
    id: 'warm-ember',
    name: 'Warm Ember',
    description: 'Low-blue-light amber and dusk tones for evening wind-downs.',
    unlockLevel: 3,
    previewGradient: 'linear-gradient(135deg, #160e0b 0%, #2b1812 55%, #4a2315 100%)',
    accentHex: '#f59e0b',
  },
  {
    id: 'midnight-forest',
    name: 'Midnight Forest',
    description: 'Deep pine moss and sage glass for calm grounding.',
    unlockLevel: 4,
    previewGradient: 'linear-gradient(135deg, #09130e 0%, #12261c 55%, #1c3b2b 100%)',
    accentHex: '#4ade80',
  },
  {
    id: 'deep-ocean',
    name: 'Deep Ocean',
    description: 'Abyssal sapphire with bioluminescent sky highlights.',
    unlockLevel: 5,
    previewGradient: 'linear-gradient(135deg, #060d1f 0%, #0c1f45 55%, #10396e 100%)',
    accentHex: '#38bdf8',
  },
  {
    id: 'starlight-mono',
    name: 'Starlight Mono',
    description: 'Crisp high-contrast silver and velvet slate for zero visual noise.',
    unlockLevel: 6,
    previewGradient: 'linear-gradient(135deg, #0a0a0d 0%, #1c1c24 55%, #2e2e3a 100%)',
    accentHex: '#e2e8f0',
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
