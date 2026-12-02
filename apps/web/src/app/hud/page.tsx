'use client';

import React, { useState } from 'react';
import {
  BatteryLow,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flame,
  Pin,
  Plus,
  Zap,
} from 'lucide-react';
import { getDesktopBridge } from '@/lib/desktopBridge';
import { useGrounded } from '@/lib/store';

export default function FloatingHudPage() {
  const {
    state,
    overallMomentum,
    rightNowHabits,
    currentBucket,
    logHabit,
    toggleLowBatteryMode,
    setJustStartHabit,
    addBrainDump,
  } = useGrounded();

  const [collapsed, setCollapsed] = useState(false);
  const [pinned, setPinned] = useState(true);
  const [dumpDraft, setDumpDraft] = useState('');

  const bridge = getDesktopBridge();

  const handleCollapse = async () => {
    const next = !collapsed;
    setCollapsed(next);
    if (bridge) {
      await bridge.toggleHudCollapse(next);
    }
  };

  const handlePin = async () => {
    if (bridge) {
      const next = await bridge.toggleAlwaysOnTop();
      setPinned(next);
    } else {
      setPinned((p) => !p);
    }
  };

  const handleOpenMain = async () => {
    if (bridge) {
      await bridge.openMainApp('/');
    } else {
      window.open('/', '_blank');
    }
  };

  const handleDumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dumpDraft.trim()) return;
    addBrainDump(dumpDraft);
    setDumpDraft('');
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-transparent p-1.5 select-none">
      <div className="glass-hud flex h-full flex-col rounded-2xl p-3">
        {/* Draggable Top Bar */}
        <div className="drag-region flex items-center justify-between gap-2 pb-2">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-teal-400 shadow-[0_0_8px_#2dd4bf]" />
            <span className="text-xs font-bold tracking-wide text-white">GROUNDED</span>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] uppercase text-indigo-300">
              {currentBucket}
            </span>
          </div>

          <div className="no-drag flex items-center gap-1">
            <span className="mr-1 inline-flex items-center gap-0.5 text-[11px] font-semibold text-teal-300">
              <Flame className="h-3 w-3" />
              {overallMomentum}%
            </span>
            <button
              onClick={toggleLowBatteryMode}
              title="Toggle Low-Battery Mode"
              className={`rounded-lg p-1.5 ${
                state.progress.lowBatteryMode
                  ? 'bg-amber-500/25 text-amber-200'
                  : 'text-slate-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              <BatteryLow className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={handlePin}
              title={pinned ? 'Pinned Always-on-Top' : 'Unpinned'}
              className={`rounded-lg p-1.5 ${
                pinned
                  ? 'bg-indigo-500/25 text-indigo-200'
                  : 'text-slate-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Pin className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={handleOpenMain}
              title="Open Full Cockpit"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={handleCollapse}
              title={collapsed ? 'Expand HUD' : 'Collapse HUD'}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              {collapsed ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {!collapsed && (
          <>
            {/* Top 3 Right Now Habits */}
            <div className="mt-1 flex-1 space-y-2 overflow-y-auto pr-0.5">
              {rightNowHabits.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center text-xs text-slate-300">
                  Right Now queue clear! Nice momentum.
                </div>
              ) : (
                rightNowHabits.slice(0, 3).map((habit) => (
                  <div
                    key={habit.id}
                    className="rounded-xl border border-white/12 bg-white/5 p-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-white">
                          {habit.title}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-slate-300">
                          {state.progress.lowBatteryMode
                            ? habit.minimumLabel
                            : habit.standardLabel}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          onClick={() => setJustStartHabit(habit)}
                          title="2-Min Just Start"
                          className="tactile-btn rounded-lg bg-white/10 p-1.5 text-teal-300 hover:bg-white/20"
                        >
                          <Zap className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() =>
                            logHabit(
                              habit.id,
                              state.progress.lowBatteryMode ? 'minimum' : 'standard'
                            )
                          }
                          title="Complete"
                          className="tactile-btn rounded-lg bg-teal-500/85 p-1.5 text-slate-950 hover:bg-teal-400"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* 1-Line Quick Brain Dump */}
            <form onSubmit={handleDumpSubmit} className="mt-2 flex gap-1.5 pt-1">
              <input
                type="text"
                value={dumpDraft}
                onChange={(e) => setDumpDraft(e.target.value)}
                placeholder="Quick brain dump..."
                className="w-full rounded-xl border border-white/15 bg-black/35 px-2.5 py-1.5 text-xs text-white placeholder-slate-400 outline-none focus:border-indigo-400"
              />
              <button
                type="submit"
                className="tactile-btn rounded-xl bg-indigo-500/80 px-2.5 py-1.5 text-white hover:bg-indigo-400"
                aria-label="Park thought"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
