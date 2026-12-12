'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ActiveFocusTimer,
  BrainDumpItem,
  CompletionLevel,
  computeFocusRemainingSeconds,
  computeFocusXp,
  computeOverallMomentum,
  computeXpForLog,
  createDefaultFocusTimer,
  createInitialGroundedState,
  DistractionRule,
  FocusSession,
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
import { ambientAudio } from './ambientAudio';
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
  focusRemainingSeconds: number;
  startFocusTimer: (opts?: { focusMinutes?: number; breakMinutes?: number }) => void;
  pauseFocusTimer: () => void;
  resumeFocusTimer: () => void;
  resetFocusTimer: () => void;
  extendFocusTimer: (extraMinutes?: number) => void;
  startFocusBreak: (breakMinutes?: number) => void;
  completeFocusSprint: () => void;
  updateFocusDraft: (
    patch: Partial<
      Pick<
        ActiveFocusTimer,
        | 'intention'
        | 'focusMinutes'
        | 'breakMinutes'
        | 'linkedHabitId'
        | 'allowYoutube'
        | 'ambientSound'
        | 'ambientVolume'
      >
    >
  ) => void;
  addFocusSubStep: (text: string) => void;
  toggleFocusSubStep: (id: string) => void;
  removeFocusSubStep: (id: string) => void;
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
  const [focusRemainingSeconds, setFocusRemainingSeconds] = useState(() => 25 * 60);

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

  // Keep live countdown & end-of-phase transitions synced with wall-clock targetEndsAt
  useEffect(() => {
    const timer = state.focusTimer || createDefaultFocusTimer();
    const updateTick = () => {
      const rem = computeFocusRemainingSeconds(timer);
      setFocusRemainingSeconds(rem);

      if (
        rem <= 0 &&
        !timer.isPaused &&
        (timer.phase === 'focus' || timer.phase === 'break')
      ) {
        const nextPhase = timer.phase === 'focus' ? 'awaiting_break' : 'break_done';
        playSoundCue(state.progress.activeSoundPack, 'timer');
        commit((prev) => ({
          ...prev,
          focusTimer: {
            ...(prev.focusTimer || createDefaultFocusTimer()),
            phase: nextPhase,
            targetEndsAt: null,
            remainingSeconds: 0,
            isPaused: false,
          },
        }));
      }
    };

    updateTick();
    if ((timer.phase === 'focus' || timer.phase === 'break') && !timer.isPaused) {
      const id = setInterval(updateTick, 1000);
      return () => clearInterval(id);
    }
  }, [state.focusTimer, state.progress.activeSoundPack, commit]);

  // Ambient focus soundscape follows active focus phase
  useEffect(() => {
    const timer = state.focusTimer;
    if (!timer) return;
    const shouldPlay =
      timer.phase === 'focus' && !timer.isPaused && timer.ambientSound !== 'none';
    ambientAudio.setSound(
      shouldPlay ? timer.ambientSound : 'none',
      timer.ambientVolume ?? 0.35
    );
  }, [
    state.focusTimer?.phase,
    state.focusTimer?.isPaused,
    state.focusTimer?.ambientSound,
    state.focusTimer?.ambientVolume,
  ]);

  useEffect(() => {
    return () => ambientAudio.stop();
  }, []);

  // Sync Windows Electron Study Drift Shield while a study sprint is actively running
  useEffect(() => {
    const bridge = getDesktopBridge();
    const timer = state.focusTimer;
    if (!bridge || !timer) return;
    const shieldActive = timer.phase === 'focus' && !timer.isPaused;
    bridge.setStudyShield(shieldActive, Boolean(timer.allowYoutube)).catch(() => {});
  }, [
    state.focusTimer?.phase,
    state.focusTimer?.isPaused,
    state.focusTimer?.allowYoutube,
  ]);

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

  const startFocusTimer = useCallback(
    (opts?: { focusMinutes?: number; breakMinutes?: number }) => {
      playSoundCue(state.progress.activeSoundPack, 'minimum');
      commit((prev) => {
        const current = prev.focusTimer || createDefaultFocusTimer();
        const focusMins = Math.max(1, Math.min(180, opts?.focusMinutes ?? current.focusMinutes));
        const breakMins = Math.max(1, Math.min(60, opts?.breakMinutes ?? current.breakMinutes));
        const secs = focusMins * 60;
        return {
          ...prev,
          focusTimer: {
            ...current,
            phase: 'focus',
            focusMinutes: focusMins,
            breakMinutes: breakMins,
            accumulatedFocusMinutes: focusMins,
            remainingSeconds: secs,
            targetEndsAt: new Date(Date.now() + secs * 1000).toISOString(),
            isPaused: false,
          },
        };
      });
    },
    [commit, state.progress.activeSoundPack]
  );

  const pauseFocusTimer = useCallback(() => {
    commit((prev) => {
      const current = prev.focusTimer || createDefaultFocusTimer();
      const rem = computeFocusRemainingSeconds(current);
      return {
        ...prev,
        focusTimer: {
          ...current,
          remainingSeconds: rem,
          targetEndsAt: null,
          isPaused: true,
        },
      };
    });
  }, [commit]);

  const resumeFocusTimer = useCallback(() => {
    commit((prev) => {
      const current = prev.focusTimer || createDefaultFocusTimer();
      const rem = Math.max(1, current.remainingSeconds || current.focusMinutes * 60);
      return {
        ...prev,
        focusTimer: {
          ...current,
          remainingSeconds: rem,
          targetEndsAt: new Date(Date.now() + rem * 1000).toISOString(),
          isPaused: false,
        },
      };
    });
  }, [commit]);

  const resetFocusTimer = useCallback(() => {
    commit((prev) => {
      const current = prev.focusTimer || createDefaultFocusTimer();
      return {
        ...prev,
        focusTimer: {
          ...current,
          phase: 'idle',
          targetEndsAt: null,
          remainingSeconds: current.focusMinutes * 60,
          isPaused: false,
          accumulatedFocusMinutes: current.focusMinutes,
        },
      };
    });
  }, [commit]);

  const extendFocusTimer = useCallback(
    (extraMinutes = 10) => {
      playSoundCue(state.progress.activeSoundPack, 'braindump');
      commit((prev) => {
        const current = prev.focusTimer || createDefaultFocusTimer();
        const currentRem =
          current.phase === 'awaiting_break' ? 0 : computeFocusRemainingSeconds(current);
        const nextRem = currentRem + extraMinutes * 60;
        return {
          ...prev,
          focusTimer: {
            ...current,
            phase: 'focus',
            remainingSeconds: nextRem,
            targetEndsAt: new Date(Date.now() + nextRem * 1000).toISOString(),
            isPaused: false,
            accumulatedFocusMinutes:
              (current.accumulatedFocusMinutes || current.focusMinutes) + extraMinutes,
          },
        };
      });
    },
    [commit, state.progress.activeSoundPack]
  );

  const startFocusBreak = useCallback(
    (breakMinutes?: number) => {
      playSoundCue(state.progress.activeSoundPack, 'minimum');
      commit((prev) => {
        const current = prev.focusTimer || createDefaultFocusTimer();
        const mins = Math.max(1, Math.min(60, breakMinutes ?? current.breakMinutes));
        const secs = mins * 60;
        return {
          ...prev,
          focusTimer: {
            ...current,
            phase: 'break',
            breakMinutes: mins,
            remainingSeconds: secs,
            targetEndsAt: new Date(Date.now() + secs * 1000).toISOString(),
            isPaused: false,
          },
        };
      });
    },
    [commit, state.progress.activeSoundPack]
  );

  const completeFocusSprint = useCallback(() => {
    const timer = state.focusTimer || createDefaultFocusTimer();
    const todayKey = getLocalDateKey();
    const rem = computeFocusRemainingSeconds(timer);
    const totalPlannedSecs = (timer.accumulatedFocusMinutes || timer.focusMinutes) * 60;
    const elapsedMinutes =
      timer.phase === 'awaiting_break' || timer.phase === 'break' || timer.phase === 'break_done'
        ? timer.accumulatedFocusMinutes || timer.focusMinutes
        : Math.max(1, Math.round((totalPlannedSecs - rem) / 60));

    const xpEarned = computeFocusXp(elapsedMinutes);
    const prevLevel = getLevelInfo(state.progress.xp).level;
    const nextLevelInfo = getLevelInfo(state.progress.xp + xpEarned);
    const linkedHabitId = timer.linkedHabitId;

    commit((prev) => {
      const current = prev.focusTimer || createDefaultFocusTimer();
      const session: FocusSession = {
        id: makeId('focus'),
        dateKey: todayKey,
        intention: current.intention.trim() || 'Study Sprint',
        durationMinutes: elapsedMinutes,
        linkedHabitId: current.linkedHabitId,
        xpEarned,
        completedAt: new Date().toISOString(),
      };

      let nextLogs = prev.logs;
      let extraHabitXp = 0;
      if (linkedHabitId) {
        const alreadyLoggedToday = prev.logs.some(
          (l) => l.habitId === linkedHabitId && l.dateKey === todayKey && l.level !== 'slipped'
        );
        if (!alreadyLoggedToday) {
          extraHabitXp = computeXpForLog('standard', prev.progress.lowBatteryMode);
          nextLogs = [
            {
              id: makeId('log'),
              habitId: linkedHabitId,
              dateKey: todayKey,
              level: 'standard',
              xpEarned: extraHabitXp,
              note: `Completed via Study Timer (${elapsedMinutes}m)`,
              completedAt: new Date().toISOString(),
            },
            ...prev.logs,
          ];
        }
      }

      return {
        ...prev,
        logs: nextLogs,
        focusSessions: [session, ...(prev.focusSessions || [])].slice(0, 120),
        focusTimer: {
          ...current,
          phase: 'idle',
          targetEndsAt: null,
          remainingSeconds: current.focusMinutes * 60,
          isPaused: false,
          accumulatedFocusMinutes: current.focusMinutes,
        },
        progress: {
          ...prev.progress,
          xp: prev.progress.xp + xpEarned + extraHabitXp,
        },
      };
    });

    setBurstCounter((c) => c + 1);
    if (nextLevelInfo.level > prevLevel) {
      setLevelUpBanner(nextLevelInfo);
      playSoundCue(state.progress.activeSoundPack, 'levelup');
    } else {
      playSoundCue(state.progress.activeSoundPack, 'standard');
    }
  }, [commit, state.focusTimer, state.progress.activeSoundPack, state.progress.xp]);

  const updateFocusDraft = useCallback(
    (
      patch: Partial<
        Pick<
          ActiveFocusTimer,
          | 'intention'
          | 'focusMinutes'
          | 'breakMinutes'
          | 'linkedHabitId'
          | 'allowYoutube'
          | 'ambientSound'
          | 'ambientVolume'
        >
      >
    ) => {
      commit((prev) => {
        const current = prev.focusTimer || createDefaultFocusTimer();
        const nextFocusMins =
          typeof patch.focusMinutes === 'number'
            ? Math.max(1, Math.min(180, patch.focusMinutes))
            : current.focusMinutes;
        const isIdle = current.phase === 'idle';
        return {
          ...prev,
          focusTimer: {
            ...current,
            ...patch,
            focusMinutes: nextFocusMins,
            remainingSeconds: isIdle ? nextFocusMins * 60 : current.remainingSeconds,
            accumulatedFocusMinutes: isIdle ? nextFocusMins : current.accumulatedFocusMinutes,
          },
        };
      });
    },
    [commit]
  );

  const addFocusSubStep = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      playSoundCue(state.progress.activeSoundPack, 'braindump');
      commit((prev) => {
        const current = prev.focusTimer || createDefaultFocusTimer();
        return {
          ...prev,
          focusTimer: {
            ...current,
            subSteps: [
              ...current.subSteps,
              { id: makeId('step'), text: trimmed, done: false },
            ],
          },
        };
      });
    },
    [commit, state.progress.activeSoundPack]
  );

  const toggleFocusSubStep = useCallback(
    (id: string) => {
      playSoundCue(state.progress.activeSoundPack, 'braindump');
      commit((prev) => {
        const current = prev.focusTimer || createDefaultFocusTimer();
        return {
          ...prev,
          focusTimer: {
            ...current,
            subSteps: current.subSteps.map((s) =>
              s.id === id ? { ...s, done: !s.done } : s
            ),
          },
        };
      });
    },
    [commit, state.progress.activeSoundPack]
  );

  const removeFocusSubStep = useCallback(
    (id: string) => {
      commit((prev) => {
        const current = prev.focusTimer || createDefaultFocusTimer();
        return {
          ...prev,
          focusTimer: {
            ...current,
            subSteps: current.subSteps.filter((s) => s.id !== id),
          },
        };
      });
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
    focusRemainingSeconds,
    startFocusTimer,
    pauseFocusTimer,
    resumeFocusTimer,
    resetFocusTimer,
    extendFocusTimer,
    startFocusBreak,
    completeFocusSprint,
    updateFocusDraft,
    addFocusSubStep,
    toggleFocusSubStep,
    removeFocusSubStep,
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
