'use client';

import React, { useState } from 'react';
import {
  BatteryLow,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Gamepad2,
  Pin,
  Play,
  Plus,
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
    toggleRelaxMode,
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
      <div className="surface-hud flex h-full flex-col rounded-2xl p-3">
        {/* Draggable Top Bar */}
        <div className="drag-region flex items-center justify-between gap-2 pb-2">
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: 'var(--sage)' }}
            />
            <span
              className="font-display text-sm font-semibold"
              style={{ color: 'var(--text-main)' }}
            >
              Grounded
            </span>
            <span
              className="font-mono-num text-[10px] uppercase tracking-wider"
              style={{ color: 'var(--blue)' }}
            >
              {currentBucket}
            </span>
          </div>

          <div className="no-drag flex items-center gap-1">
            <span
              className="font-mono-num mr-1 text-[11px] font-medium"
              style={{ color: 'var(--sage)' }}
            >
              {overallMomentum}%
            </span>
            <button
              onClick={() => toggleRelaxMode(true)}
              title="Break / Gaming Mode (hides HUD, hourly check-in)"
              className="rounded-lg p-1.5"
              style={{
                backgroundColor: state.progress.relaxMode
                  ? 'var(--blue-soft)'
                  : 'transparent',
                color: state.progress.relaxMode ? 'var(--blue)' : 'var(--text-muted)',
              }}
            >
              <Gamepad2 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={toggleLowBatteryMode}
              title="Toggle Low-Battery Mode"
              className="rounded-lg p-1.5"
              style={{
                backgroundColor: state.progress.lowBatteryMode
                  ? 'var(--spark-soft)'
                  : 'transparent',
                color: state.progress.lowBatteryMode ? 'var(--spark)' : 'var(--text-muted)',
              }}
            >
              <BatteryLow className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={handlePin}
              title={pinned ? 'Pinned Always-on-Top' : 'Unpinned'}
              className="rounded-lg p-1.5"
              style={{
                backgroundColor: pinned ? 'var(--blue-soft)' : 'transparent',
                color: pinned ? 'var(--blue)' : 'var(--text-muted)',
              }}
            >
              <Pin className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={handleOpenMain}
              title="Open Full Cockpit"
              className="rounded-lg p-1.5"
              style={{ color: 'var(--text-muted)' }}
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={handleCollapse}
              title={collapsed ? 'Expand HUD' : 'Collapse HUD'}
              className="rounded-lg p-1.5"
              style={{ color: 'var(--text-muted)' }}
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
                <div
                  className="rounded-xl border p-3 text-center text-xs"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--surface-inset)',
                    color: 'var(--text-muted)',
                  }}
                >
                  This window is clear. Nice rhythm.
                </div>
              ) : (
                rightNowHabits.slice(0, 3).map((habit, index) => (
                  <div
                    key={habit.id}
                    className="rounded-xl border p-2.5"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      borderLeft: index === 0 ? '2px solid var(--spark)' : undefined,
                      backgroundColor: 'var(--surface-inset)',
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div
                          className="truncate text-xs font-semibold"
                          style={{ color: 'var(--text-main)' }}
                        >
                          {habit.title}
                        </div>
                        <div
                          className="mt-0.5 truncate text-[11px]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {state.progress.lowBatteryMode
                            ? habit.minimumLabel
                            : habit.standardLabel}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          onClick={() => setJustStartHabit(habit)}
                          title="2-Min Just Start"
                          className="tactile-btn rounded-lg p-1.5"
                          style={{
                            backgroundColor:
                              index === 0 ? 'var(--spark)' : 'var(--surface-2)',
                            color: index === 0 ? 'var(--spark-ink)' : 'var(--spark)',
                          }}
                        >
                          <Play className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() =>
                            logHabit(
                              habit.id,
                              state.progress.lowBatteryMode ? 'minimum' : 'standard'
                            )
                          }
                          title="Complete"
                          className="tactile-btn rounded-lg p-1.5"
                          style={{
                            backgroundColor: 'var(--sage-soft)',
                            color: 'var(--sage)',
                          }}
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
                placeholder="Park a distracting thought..."
                className="w-full rounded-xl border px-2.5 py-1.5 text-xs outline-none"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--surface-inset)',
                  color: 'var(--text-main)',
                }}
              />
              <button
                type="submit"
                className="tactile-btn rounded-xl px-2.5 py-1.5"
                style={{
                  backgroundColor: 'var(--sand-soft)',
                  color: 'var(--sand)',
                }}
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
