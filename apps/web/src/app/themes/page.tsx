'use client';

import React from 'react';
import { Check, Lock, Sparkles, Volume2 } from 'lucide-react';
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
    <div className="space-y-6">
      {/* XP & Level Progress */}
      <section className="glass-card rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
              <Sparkles className="h-4 w-4" />
              Dopamine & Novelty Studio
            </div>
            <h1 className="mt-1 text-2xl font-bold text-white">
              Level {levelInfo.level} — {levelInfo.title}
            </h1>
            <p className="text-xs text-slate-400">
              {state.progress.xp} total XP • Earn XP from any Minimum, Standard, or Bonus win to unlock fresh HUD themes & sounds.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/25 px-4 py-2 text-right">
            <div className="text-xs text-slate-400">Next Level</div>
            <div className="text-sm font-semibold text-teal-300">
              {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
            </div>
          </div>
        </div>
        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-teal-300 to-amber-300 transition-all duration-300"
            style={{ width: `${levelInfo.progressPct}%` }}
          />
        </div>
      </section>

      {/* HUD & App Color Themes */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
          Unlockable HUD & App Themes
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
                className={`tactile-btn glass-card flex items-center justify-between gap-3 rounded-3xl p-4 text-left ${
                  active ? 'ring-2 ring-teal-400' : ''
                } ${!unlocked ? 'cursor-not-allowed opacity-60' : 'hover:bg-white/10'}`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="h-12 w-12 shrink-0 rounded-2xl border border-white/20"
                    style={{ background: theme.previewGradient }}
                  />
                  <div>
                    <div className="text-sm font-semibold text-white">{theme.name}</div>
                    <div className="text-xs text-slate-300">{theme.description}</div>
                  </div>
                </div>
                {active ? (
                  <span className="rounded-full bg-teal-500/20 p-1.5 text-teal-300">
                    <Check className="h-4 w-4" />
                  </span>
                ) : !unlocked ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-slate-300">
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
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
          Synthesized Sound Packs
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SOUND_PACKS.map((pack) => {
            const unlocked = isSoundPackUnlocked(pack.id, levelInfo.level);
            const active = state.progress.activeSoundPack === pack.id;
            return (
              <div
                key={pack.id}
                className={`glass-card flex items-center justify-between gap-3 rounded-3xl p-4 ${
                  active ? 'ring-2 ring-indigo-400' : ''
                } ${!unlocked ? 'opacity-60' : ''}`}
              >
                <div>
                  <div className="text-sm font-semibold text-white">{pack.name}</div>
                  <div className="text-xs text-slate-300">{pack.description}</div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    onClick={() => playSoundCue(pack.id, 'standard')}
                    className="tactile-btn rounded-xl border border-white/15 bg-white/5 p-2 text-slate-200 hover:bg-white/15"
                    title="Preview sound"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  {unlocked ? (
                    <button
                      onClick={() => setSoundPack(pack.id)}
                      className={`tactile-btn rounded-xl px-3 py-1.5 text-xs font-semibold ${
                        active
                          ? 'bg-indigo-500 text-white'
                          : 'bg-white/10 text-slate-200 hover:bg-white/20'
                      }`}
                    >
                      {active ? 'Active' : 'Use'}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-slate-300">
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
