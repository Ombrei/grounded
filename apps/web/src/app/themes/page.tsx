'use client';

import React from 'react';
import { Check, Lock, Volume2 } from 'lucide-react';
import {
  isSoundPackUnlocked,
  isThemeUnlocked,
  SOUND_PACKS,
  THEMES,
} from '@grounded/shared';
import { playSoundCue } from '@/lib/sound';
import { useGrounded } from '@/lib/store';

export default function ThemesAndRewardsPage() {
  const { state, levelInfo, setTheme, setSoundPack } = useGrounded();

  return (
    <div className="space-y-8">
      {/* Editorial Level Header */}
      <section
        className="flex flex-col justify-between gap-4 border-b pb-5 sm:flex-row sm:items-end"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <div
            className="font-mono-num text-[11px] uppercase tracking-widest"
            style={{ color: 'var(--blue)' }}
          >
            Novelty & Rewards
          </div>
          <h1
            className="font-display mt-1 text-3xl font-medium"
            style={{ color: 'var(--text-main)' }}
          >
            Level {levelInfo.level} — {levelInfo.title}
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Steady momentum unlocks calm palettes and tactile sound cues without clutter.
          </p>
        </div>

        <div className="w-full sm:w-56">
          <div className="font-mono-num flex justify-between text-xs">
            <span style={{ color: 'var(--text-muted)' }}>{state.progress.xp} XP</span>
            <span style={{ color: 'var(--sage)' }}>
              {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp}
            </span>
          </div>
          <div
            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: 'var(--surface-2)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${levelInfo.progressPct}%`,
                backgroundColor: 'var(--sage)',
              }}
            />
          </div>
        </div>
      </section>

      {/* Calm Palettes */}
      <section className="space-y-3">
        <h2
          className="font-mono-num text-xs font-medium uppercase tracking-widest"
          style={{ color: 'var(--text-soft)' }}
        >
          Focus Palettes
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {THEMES.map((theme) => {
            const unlocked = isThemeUnlocked(theme.id, levelInfo.level);
            const active = state.progress.activeTheme === theme.id;
            return (
              <button
                key={theme.id}
                disabled={!unlocked}
                onClick={() => unlocked && setTheme(theme.id)}
                className={`tactile-btn surface-card flex items-center justify-between gap-3 rounded-2xl p-4 text-left ${
                  !unlocked ? 'cursor-not-allowed opacity-55' : ''
                }`}
                style={{
                  borderColor: active ? 'var(--sage)' : 'var(--border-subtle)',
                }}
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex shrink-0 -space-x-1.5">
                    {theme.previewSwatches.map((hex, idx) => (
                      <span
                        key={idx}
                        className="h-8 w-8 rounded-full border"
                        style={{
                          backgroundColor: hex,
                          borderColor: 'var(--border-strong)',
                        }}
                      />
                    ))}
                  </div>
                  <div>
                    <div
                      className="text-sm font-semibold"
                      style={{ color: 'var(--text-main)' }}
                    >
                      {theme.name}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {theme.description}
                    </div>
                  </div>
                </div>
                {active ? (
                  <span
                    className="rounded-lg p-1.5"
                    style={{ backgroundColor: 'var(--sage-soft)', color: 'var(--sage)' }}
                  >
                    <Check className="h-4 w-4" />
                  </span>
                ) : !unlocked ? (
                  <span
                    className="font-mono-num inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px]"
                    style={{
                      backgroundColor: 'var(--surface-inset)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <Lock className="h-3 w-3" /> Lvl {theme.unlockLevel}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      {/* Tactile Sound Packs */}
      <section className="space-y-3">
        <h2
          className="font-mono-num text-xs font-medium uppercase tracking-widest"
          style={{ color: 'var(--text-soft)' }}
        >
          Synthesized Sound Packs
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SOUND_PACKS.map((pack) => {
            const unlocked = isSoundPackUnlocked(pack.id, levelInfo.level);
            const active = state.progress.activeSoundPack === pack.id;
            return (
              <div
                key={pack.id}
                className={`surface-card flex items-center justify-between gap-3 rounded-2xl p-4 ${
                  !unlocked ? 'opacity-55' : ''
                }`}
                style={{
                  borderColor: active ? 'var(--blue)' : 'var(--border-subtle)',
                }}
              >
                <div>
                  <div
                    className="text-sm font-semibold"
                    style={{ color: 'var(--text-main)' }}
                  >
                    {pack.name}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {pack.description}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    onClick={() => playSoundCue(pack.id, 'standard')}
                    className="tactile-btn rounded-lg border p-2"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--surface-inset)',
                      color: 'var(--text-main)',
                    }}
                    title="Preview sound"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  {unlocked ? (
                    <button
                      onClick={() => setSoundPack(pack.id)}
                      className="tactile-btn rounded-lg px-3 py-1.5 text-xs font-semibold"
                      style={{
                        backgroundColor: active ? 'var(--blue)' : 'var(--surface-2)',
                        color: active ? 'var(--sage-ink)' : 'var(--text-main)',
                      }}
                    >
                      {active ? 'Active' : 'Use'}
                    </button>
                  ) : (
                    <span
                      className="font-mono-num inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px]"
                      style={{
                        backgroundColor: 'var(--surface-inset)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <Lock className="h-3 w-3" /> Lvl {pack.unlockLevel}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
