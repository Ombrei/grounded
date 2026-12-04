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
import { AuthResult, getStorageAdapter, StorageMode } from './storage';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

interface GroundedContextValue {
  state: GroundedState;
  loaded: boolean;
  storageMode: StorageMode;
  userEmail: string | null;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;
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
  signInCloud: (email: string, password: string) => Promise<AuthResult>;
  signUpCloud: (email: string, password: string) => Promise<AuthResult>;
  signOutCloud: () => Promise<void>;
  syncCloudNow: () => Promise<void>;
  pushLocalToCloud: () => Promise<string>;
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
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [burstCounter, setBurstCounter] = useState(0);
  const [levelUpBanner, setLevelUpBanner] = useState<LevelInfo | null>(null);
  const [justStartHabit, setJustStartHabit] = useState<Habit | null>(null);

  useEffect(() => {
    const adapter = getStorageAdapter();
    setStorageMode(adapter.mode);

    let active = true;
    const refreshFromAdapter = async () => {
      try {
        let email: string | null = null;
        if (adapter.getSessionEmail) {
          email = await adapter.getSessionEmail();
          if (active) setUserEmail(email);
        }
        const loadedState = await adapter.load();
        if (!active) return;
        setState(loadedState);
        setLoaded(true);
        setSyncError(null);
        if (adapter.mode === 'supabase' && email) {
          setSyncStatus('synced');
          setLastSyncedAt(new Date().toISOString());
        } else {
          setSyncStatus('idle');
        }
      } catch (err) {
        if (active) {
          setSyncStatus('error');
          setSyncError(err instanceof Error ? err.message : 'Sync load failed.');
        }
      }
    };

    refreshFromAdapter();

    const unsub = adapter.subscribe((remoteState) => {
      if (!active) return;
      setState(remoteState);
      setSyncError(null);
      if (adapter.mode === 'supabase') {
        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());
      }
    });

    const unsubAuth = adapter.onAuthChange
      ? adapter.onAuthChange((email) => {
          if (!active) return;
          setUserEmail(email);
          if (email) {
            refreshFromAdapter();
          } else {
            setSyncStatus('idle');
            setSyncError(null);
          }
        })
      : () => {};

    return () => {
      active = false;
      unsub();
      unsubAuth();
    };
  }, []);

  const syncCloudNow = useCallback(async () => {
    const adapter = getStorageAdapter();
    if (adapter.mode !== 'supabase' || !userEmail) return;
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const fresh = await adapter.load();
      setState(fresh);
      setSyncStatus('synced');
      setLastSyncedAt(new Date().toISOString());
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Cloud sync failed.');
    }
  }, [userEmail]);

  useEffect(() => {
    if (storageMode !== 'supabase' || !userEmail) return;
    const onFocus = () => {
      syncCloudNow().catch(() => {});
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncCloudNow().catch(() => {});
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [storageMode, userEmail, syncCloudNow]);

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

  const commit = useCallback(
    (updater: (prev: GroundedState) => GroundedState) => {
      setState((prev) => {
        const next = updater(prev);
        const adapter = getStorageAdapter();
        if (adapter.mode === 'supabase' && userEmail) {
          setSyncStatus('syncing');
        }
        adapter
          .save(next)
          .then(() => {
            if (adapter.mode === 'supabase' && userEmail) {
              setSyncStatus('synced');
              setSyncError(null);
              setLastSyncedAt(new Date().toISOString());
            }
          })
          .catch((err) => {
            if (adapter.mode === 'supabase' && userEmail) {
              setSyncStatus('error');
              setSyncError(err instanceof Error ? err.message : 'Cloud save failed.');
            }
          });
        return next;
      });
    },
    [userEmail]
  );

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

  const signInCloud = useCallback(async (email: string, password: string) => {
    const adapter = getStorageAdapter();
    if (!adapter.signIn) return { error: 'Cloud sync is not configured.' };
    setSyncStatus('syncing');
    setSyncError(null);
    const res = await adapter.signIn(email, password);
    if (res.error) {
      setSyncStatus('error');
      setSyncError(res.error);
      return res;
    }
    try {
      const fresh = await adapter.load();
      setState(fresh);
      setUserEmail(email.trim());
      setSyncStatus('synced');
      setLastSyncedAt(new Date().toISOString());
      return {};
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load cloud data.';
      setUserEmail(email.trim());
      setSyncStatus('error');
      setSyncError(msg);
      return { error: msg };
    }
  }, []);

  const signUpCloud = useCallback(async (email: string, password: string) => {
    const adapter = getStorageAdapter();
    if (!adapter.signUp) return { error: 'Cloud sync is not configured.' };
    setSyncStatus('syncing');
    setSyncError(null);
    const res = await adapter.signUp(email, password);
    if (res.error) {
      setSyncStatus('error');
      setSyncError(res.error);
      return res;
    }
    if (res.needsConfirmation) {
      setSyncStatus('idle');
      return res;
    }
    try {
      const fresh = await adapter.load();
      setState(fresh);
      setUserEmail(email.trim());
      setSyncStatus('synced');
      setLastSyncedAt(new Date().toISOString());
      return {};
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to initialize cloud data.';
      setUserEmail(email.trim());
      setSyncStatus('error');
      setSyncError(msg);
      return { error: msg };
    }
  }, []);

  const signOutCloud = useCallback(async () => {
    const adapter = getStorageAdapter();
    if (adapter.signOut) {
      await adapter.signOut();
    }
    setUserEmail(null);
    setSyncStatus('idle');
    setSyncError(null);
    setLastSyncedAt(null);
  }, []);

  const pushLocalToCloud = useCallback(async () => {
    const adapter = getStorageAdapter();
    if (adapter.mode !== 'supabase' || !adapter.pushToCloud) {
      return 'Cloud sync is not configured.';
    }
    setSyncStatus('syncing');
    setSyncError(null);
    const res = await adapter.pushToCloud(state);
    if (res.error) {
      setSyncStatus('error');
      setSyncError(res.error);
      return res.error;
    }
    setSyncStatus('synced');
    setLastSyncedAt(new Date().toISOString());
    return `Uploaded ${res.counts?.habits ?? 0} habits & ${res.counts?.brainDump ?? 0} brain dumps to cloud.`;
  }, [state]);

  const levelInfo = useMemo(() => getLevelInfo(state.progress.xp), [state.progress.xp]);
  const momentum = useMemo(
    () => computeOverallMomentum(state.habits, state.logs),
    [state.habits, state.logs]
  );

  const value: GroundedContextValue = {
    state,
    loaded,
    storageMode,
    userEmail,
    syncStatus,
    syncError,
    lastSyncedAt,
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
    signInCloud,
    signUpCloud,
    signOutCloud,
    syncCloudNow,
    pushLocalToCloud,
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
