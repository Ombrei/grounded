'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  BrainDumpItem,
  CompletionLevel,
  computeOverallMomentum,
  computeXpForLog,
  createInitialGroundedState,
  DistractionRule,
  getLevelInfo,
  getLocalDateKey,
  GroundedState,
  Habit,
  HabitLog,
  LevelInfo,
  partitionFocusHabits,
  SoundPackId,
  ThemeId,
} from '@grounded/shared';
import { syncAppBadge } from './badge';
import { getDesktopBridge } from './desktopBridge';
import { playSoundCue } from './sound';
import { getStorageAdapter, StorageMode } from './storage';

interface GroundedContextValue {
  state: GroundedState;
  loaded: boolean;
  storageMode: StorageMode;
  levelInfo: LevelInfo;
  overallMomentum: number;
  totalGraceShields: number;
  rightNowHabits: Habit[];
  laterTodayHabits: Habit[];
  completedTodayHabits: Habit[];
  currentBucket: 'morning' | 'work' | 'evening';
  burstCounter: number;
  levelUpBanner: LevelInfo | null;
  justStartHabit: Habit | null;
  setJustStartHabit: (habit: Habit | null) => void;
  dismissLevelUpBanner: () => void;
  logHabit: (habitId: string, level: CompletionLevel, note?: string) => void;
  unlogHabitToday: (habitId: string) => void;
  upsertHabit: (habit: Omit<Habit, 'id' | 'createdAt' | 'sortOrder'> & { id?: string }) => void;
  deleteHabit: (habitId: string) => void;
  toggleLowBatteryMode: () => void;
  toggleRelaxMode: (forceValue?: boolean) => void;
  setTheme: (themeId: ThemeId) => void;
  setSoundPack: (packId: SoundPackId) => void;
  addBrainDump: (text: string) => void;
  toggleBrainDumpDone: (id: string) => void;
  removeBrainDump: (id: string) => void;
  updateDesktopSettings: (patch: {
    cooldownMinutes?: number;
    idleReturnMinutes?: number;
    relaxIntervalMinutes?: number;
    autoDetectFullscreenGames?: boolean;
    distractionRules?: DistractionRule[];
    apiToken?: string;
  }) => void;
}

const GroundedContext = createContext<GroundedContextValue | null>(null);

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function GroundedProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<GroundedState>(() => createInitialGroundedState());
  const [loaded, setLoaded] = useState(false);
  const [storageMode, setStorageMode] = useState<StorageMode>('local');
  const [burstCounter, setBurstCounter] = useState(0);
  const [levelUpBanner, setLevelUpBanner] = useState<LevelInfo | null>(null);
  const [justStartHabit, setJustStartHabit] = useState<Habit | null>(null);

  useEffect(() => {
    const adapter = getStorageAdapter();
    setStorageMode(adapter.mode);

    let active = true;
    adapter.load().then((loadedState) => {
      if (!active) return;
      setState(loadedState);
      setLoaded(true);
    });

    const unsub = adapter.subscribe((remoteState) => {
      if (!active) return;
      setState(remoteState);
    });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    const bridge = getDesktopBridge();
    if (!bridge) return;
    const syncFromDesktop = () => {
      bridge
        .getConfig()
        .then((cfg) => {
          setState((prev) => {
            if (
              prev.progress.relaxMode === cfg.relaxMode &&
              prev.progress.relaxStartedAt === cfg.relaxStartedAt &&
              prev.progress.relaxIntervalMinutes === cfg.relaxIntervalMinutes &&
              prev.progress.autoDetectFullscreenGames === cfg.autoDetectFullscreenGames
            ) {
              return prev;
            }
            return {
              ...prev,
              progress: {
                ...prev.progress,
                relaxMode: cfg.relaxMode,
                relaxStartedAt: cfg.relaxStartedAt,
                relaxIntervalMinutes: cfg.relaxIntervalMinutes,
                autoDetectFullscreenGames: cfg.autoDetectFullscreenGames,
              },
            };
          });
        })
        .catch(() => {});
    };
    syncFromDesktop();
    window.addEventListener('focus', syncFromDesktop);
    return () => window.removeEventListener('focus', syncFromDesktop);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', state.progress.activeTheme);
    }
  }, [state.progress.activeTheme]);

  const commit = useCallback((updater: (prev: GroundedState) => GroundedState) => {
    setState((prev) => {
      const next = updater(prev);
      getStorageAdapter().save(next).catch(() => {});
      return next;
    });
  }, []);

  const partition = useMemo(
    () => partitionFocusHabits(state.habits, state.logs),
    [state.habits, state.logs]
  );

  useEffect(() => {
    if (!loaded) return;
    syncAppBadge(partition.rightNow.length);
  }, [loaded, partition.rightNow.length]);

  const logHabit = useCallback(
    (habitId: string, level: CompletionLevel, note?: string) => {
      const todayKey = getLocalDateKey();
      const xpEarned = computeXpForLog(level, state.progress.lowBatteryMode);
      const prevLevel = getLevelInfo(state.progress.xp).level;
      const nextXp = state.progress.xp + xpEarned;
      const nextLevelInfo = getLevelInfo(nextXp);

      commit((prev) => {
        const filteredLogs = prev.logs.filter(
          (l) => !(l.habitId === habitId && l.dateKey === todayKey)
        );
        const newLog: HabitLog = {
          id: makeId('log'),
          habitId,
          dateKey: todayKey,
          level,
          xpEarned,
          note,
          completedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          logs: [newLog, ...filteredLogs],
          progress: {
            ...prev.progress,
            xp: prev.progress.xp + xpEarned,
          },
        };
      });

      if (level !== 'slipped') {
        setBurstCounter((c) => c + 1);
      }
      if (nextLevelInfo.level > prevLevel) {
        setLevelUpBanner(nextLevelInfo);
        playSoundCue(state.progress.activeSoundPack, 'levelup');
      } else {
        const cue = level === 'slipped' ? 'braindump' : level;
        playSoundCue(state.progress.activeSoundPack, cue);
      }
    },
    [commit, state.progress.activeSoundPack, state.progress.lowBatteryMode, state.progress.xp]
  );

  const unlogHabitToday = useCallback(
    (habitId: string) => {
      const todayKey = getLocalDateKey();
      commit((prev) => ({
        ...prev,
        logs: prev.logs.filter((l) => !(l.habitId === habitId && l.dateKey === todayKey)),
      }));
    },
    [commit]
  );

  const upsertHabit = useCallback(
    (habitInput: Omit<Habit, 'id' | 'createdAt' | 'sortOrder'> & { id?: string }) => {
      commit((prev) => {
        if (habitInput.id) {
          return {
            ...prev,
            habits: prev.habits.map((h) =>
              h.id === habitInput.id ? { ...h, ...habitInput } : h
            ),
          };
        }
        const newHabit: Habit = {
          ...habitInput,
          id: makeId('habit'),
          sortOrder: prev.habits.length,
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          habits: [...prev.habits, newHabit],
        };
      });
    },
    [commit]
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      commit((prev) => ({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== habitId),
        logs: prev.logs.filter((l) => l.habitId !== habitId),
      }));
    },
    [commit]
  );

  const toggleLowBatteryMode = useCallback(() => {
    playSoundCue(state.progress.activeSoundPack, 'braindump');
    commit((prev) => ({
      ...prev,
      progress: {
        ...prev.progress,
        lowBatteryMode: !prev.progress.lowBatteryMode,
      },
    }));
  }, [commit, state.progress.activeSoundPack]);

  const toggleRelaxMode = useCallback(
    (forceValue?: boolean) => {
      playSoundCue(state.progress.activeSoundPack, 'braindump');
      const next =
        typeof forceValue === 'boolean' ? forceValue : !state.progress.relaxMode;
      const startedAt = next ? new Date().toISOString() : null;
      commit((prev) => ({
        ...prev,
        progress: {
          ...prev.progress,
          relaxMode: next,
          relaxStartedAt: startedAt,
        },
      }));
      const bridge = getDesktopBridge();
      if (bridge) {
        bridge.setRelaxMode(next, state.progress.relaxIntervalMinutes).catch(() => {});
      }
    },
    [
      commit,
      state.progress.activeSoundPack,
      state.progress.relaxIntervalMinutes,
      state.progress.relaxMode,
    ]
  );

  const setTheme = useCallback(
    (activeTheme: ThemeId) => {
      playSoundCue(state.progress.activeSoundPack, 'minimum');
      commit((prev) => ({
        ...prev,
        progress: { ...prev.progress, activeTheme },
      }));
    },
    [commit, state.progress.activeSoundPack]
  );

  const setSoundPack = useCallback(
    (activeSoundPack: SoundPackId) => {
      playSoundCue(activeSoundPack, 'standard');
      commit((prev) => ({
        ...prev,
        progress: { ...prev.progress, activeSoundPack },
      }));
    },
    [commit]
  );

  const addBrainDump = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      playSoundCue(state.progress.activeSoundPack, 'braindump');
      commit((prev) => {
        const item: BrainDumpItem = {
          id: makeId('dump'),
          text: trimmed,
          done: false,
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          brainDump: [item, ...prev.brainDump],
        };
      });
    },
    [commit, state.progress.activeSoundPack]
  );

  const toggleBrainDumpDone = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        brainDump: prev.brainDump.map((item) =>
          item.id === id ? { ...item, done: !item.done } : item
        ),
      }));
    },
    [commit]
  );

  const removeBrainDump = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        brainDump: prev.brainDump.filter((item) => item.id !== id),
      }));
    },
    [commit]
  );

  const updateDesktopSettings = useCallback(
    (patch: {
      cooldownMinutes?: number;
      idleReturnMinutes?: number;
      relaxIntervalMinutes?: number;
      autoDetectFullscreenGames?: boolean;
      distractionRules?: DistractionRule[];
      apiToken?: string;
    }) => {
      commit((prev) => ({
        ...prev,
        progress: {
          ...prev.progress,
          ...patch,
        },
      }));
      const bridge = getDesktopBridge();
      if (bridge) {
        bridge
          .updateConfig({
            cooldownMinutes: patch.cooldownMinutes,
            idleReturnMinutes: patch.idleReturnMinutes,
            relaxIntervalMinutes: patch.relaxIntervalMinutes,
            autoDetectFullscreenGames: patch.autoDetectFullscreenGames,
            distractionRules: patch.distractionRules,
          })
          .catch(() => {});
      }
    },
    [commit]
  );

  const levelInfo = useMemo(() => getLevelInfo(state.progress.xp), [state.progress.xp]);
  const momentum = useMemo(
    () => computeOverallMomentum(state.habits, state.logs),
    [state.habits, state.logs]
  );

  const value: GroundedContextValue = {
    state,
    loaded,
    storageMode,
    levelInfo,
    overallMomentum: momentum.score,
    totalGraceShields: momentum.totalGraceShields,
    rightNowHabits: partition.rightNow,
    laterTodayHabits: partition.laterToday,
    completedTodayHabits: partition.completedToday,
    currentBucket: partition.currentBucket,
    burstCounter,
    levelUpBanner,
    justStartHabit,
    setJustStartHabit,
    dismissLevelUpBanner: () => setLevelUpBanner(null),
    logHabit,
    unlogHabitToday,
    upsertHabit,
    deleteHabit,
    toggleLowBatteryMode,
    toggleRelaxMode,
    setTheme,
    setSoundPack,
    addBrainDump,
    toggleBrainDumpDone,
    removeBrainDump,
    updateDesktopSettings,
  };

  return <GroundedContext.Provider value={value}>{children}</GroundedContext.Provider>;
}

export function useGrounded(): GroundedContextValue {
  const ctx = useContext(GroundedContext);
  if (!ctx) {
    throw new Error('useGrounded must be used inside GroundedProvider');
  }
  return ctx;
}
