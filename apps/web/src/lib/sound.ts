import { SoundPackId } from '@grounded/shared';

export type SoundCue =
  | 'minimum'
  | 'standard'
  | 'bonus'
  | 'levelup'
  | 'timer'
  | 'braindump';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSoundCue(pack: SoundPackId, cue: SoundCue): void {
  if (pack === 'silent') return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (pack === 'lofi-clicks') {
    if (cue === 'braindump') {
      playTone(ctx, 320, 0, 0.06, 'triangle', 0.08);
      return;
    }
    if (cue === 'minimum') {
      playTone(ctx, 260, 0, 0.07, 'triangle', 0.1);
      playTone(ctx, 390, 0.055, 0.09, 'triangle', 0.1);
      return;
    }
    if (cue === 'standard') {
      playTone(ctx, 300, 0, 0.06, 'triangle', 0.1);
      playTone(ctx, 450, 0.05, 0.07, 'triangle', 0.1);
      playTone(ctx, 600, 0.1, 0.11, 'triangle', 0.11);
      return;
    }
    playTone(ctx, 340, 0, 0.06, 'triangle', 0.11);
    playTone(ctx, 510, 0.05, 0.07, 'triangle', 0.11);
    playTone(ctx, 680, 0.1, 0.09, 'triangle', 0.11);
    playTone(ctx, 880, 0.15, 0.18, 'sine', 0.1);
    return;
  }

  if (pack === 'warm-marimba') {
    const notes =
      cue === 'braindump'
        ? [440]
        : cue === 'minimum'
          ? [392, 523.25]
          : cue === 'standard'
            ? [392, 493.88, 587.33]
            : [392, 493.88, 587.33, 783.99];
    notes.forEach((f, i) => {
      playTone(ctx, f, i * 0.065, 0.24, 'sine', 0.11);
      playTone(ctx, f * 2, i * 0.065, 0.08, 'triangle', 0.03);
    });
    return;
  }

  if (pack === 'zen-bell') {
    const base =
      cue === 'braindump' ? 396 : cue === 'minimum' ? 432 : cue === 'standard' ? 528 : 639;
    playTone(ctx, base, 0, 0.7, 'sine', 0.1);
    playTone(ctx, base * 1.5, 0.02, 0.45, 'sine', 0.04);
    if (cue === 'levelup' || cue === 'bonus') {
      playTone(ctx, base * 1.25, 0.16, 0.75, 'sine', 0.09);
    }
    return;
  }

  // Default: soft-chimes
  if (cue === 'braindump') {
    playTone(ctx, 523.25, 0, 0.12, 'sine', 0.06);
  } else if (cue === 'minimum') {
    playTone(ctx, 523.25, 0, 0.18, 'sine', 0.08);
    playTone(ctx, 659.25, 0.07, 0.22, 'sine', 0.08);
  } else if (cue === 'standard') {
    playTone(ctx, 523.25, 0, 0.18, 'sine', 0.08);
    playTone(ctx, 659.25, 0.06, 0.2, 'sine', 0.08);
    playTone(ctx, 783.99, 0.12, 0.28, 'sine', 0.09);
  } else if (cue === 'timer') {
    playTone(ctx, 440, 0, 0.25, 'sine', 0.08);
    playTone(ctx, 554.37, 0.12, 0.25, 'sine', 0.08);
    playTone(ctx, 659.25, 0.24, 0.4, 'sine', 0.09);
  } else {
    playTone(ctx, 523.25, 0, 0.2, 'sine', 0.09);
    playTone(ctx, 659.25, 0.06, 0.22, 'sine', 0.09);
    playTone(ctx, 783.99, 0.12, 0.24, 'sine', 0.09);
    playTone(ctx, 1046.5, 0.18, 0.42, 'sine', 0.1);
  }
}
