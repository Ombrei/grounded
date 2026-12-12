import { AmbientSoundId } from '@grounded/shared';

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private stopCurrentNodes: (() => void) | null = null;
  private currentKind: AmbientSoundId = 'none';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tearDownNodes() {
    if (this.stopCurrentNodes) {
      try {
        this.stopCurrentNodes();
      } catch {
        // ignore audio teardown errors
      }
      this.stopCurrentNodes = null;
    }
    this.masterGain = null;
  }

  setSound(kind: AmbientSoundId, volume: number): void {
    const safeVol = Math.max(0, Math.min(1, volume));
    if (kind === 'none' || safeVol <= 0.001) {
      if (this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
      }
      this.currentKind = 'none';
      setTimeout(() => {
        if (this.currentKind === 'none') {
          this.tearDownNodes();
        }
      }, 220);
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.currentKind === kind && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(safeVol * 0.35, ctx.currentTime, 0.08);
      return;
    }

    this.tearDownNodes();
    this.currentKind = kind;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.setTargetAtTime(safeVol * 0.35, ctx.currentTime, 0.15);
    master.connect(ctx.destination);
    this.masterGain = master;

    if (kind === 'brown-noise' || kind === 'soft-rain') {
      const bufferSize = ctx.sampleRate * 4;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      if (kind === 'brown-noise') {
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.02 * white) / 1.02;
          data[i] = Math.max(-1, Math.min(1, lastOut * 3.2));
        }
      } else {
        // Pink-ish noise for soft rain
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        let b3 = 0;
        let b4 = 0;
        let b5 = 0;
        let b6 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          const out = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
          b6 = white * 0.115926;
          data[i] = Math.max(-1, Math.min(1, out * 0.09));
        }
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(kind === 'brown-noise' ? 380 : 950, ctx.currentTime);

      if (kind === 'soft-rain') {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(0.15, ctx.currentTime);
        lfoGain.gain.setValueAtTime(0.08, ctx.currentTime);
        lfo.connect(lfoGain);
        lfoGain.connect(master.gain);
        lfo.start();
        source.connect(filter);
        filter.connect(master);
        source.start();
        this.stopCurrentNodes = () => {
          source.stop();
          lfo.stop();
          source.disconnect();
          filter.disconnect();
          lfo.disconnect();
          master.disconnect();
        };
      } else {
        source.connect(filter);
        filter.connect(master);
        source.start();
        this.stopCurrentNodes = () => {
          source.stop();
          source.disconnect();
          filter.disconnect();
          master.disconnect();
        };
      }
      return;
    }

    // Warm drone: A2 (110 Hz), E3 (164.81 Hz), A3 (220 Hz)
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, ctx.currentTime);
    filter.connect(master);

    const oscs = [
      { freq: 110, amp: 0.28 },
      { freq: 164.81, amp: 0.16 },
      { freq: 220, amp: 0.1 },
    ].map(({ freq, amp }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      g.gain.setValueAtTime(amp, ctx.currentTime);
      osc.connect(g);
      g.connect(filter);
      osc.start();
      return { osc, g };
    });

    this.stopCurrentNodes = () => {
      for (const { osc, g } of oscs) {
        osc.stop();
        osc.disconnect();
        g.disconnect();
      }
      filter.disconnect();
      master.disconnect();
    };
  }

  stop(): void {
    this.currentKind = 'none';
    this.tearDownNodes();
  }
}

export const ambientAudio = new AmbientAudioEngine();
