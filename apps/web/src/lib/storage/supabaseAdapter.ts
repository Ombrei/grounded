import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  createDefaultFocusTimer,
  createDefaultProgress,
  GroundedState,
} from '@grounded/shared';
import { readLocalGroundedState } from './localAdapter';
import { AuthResult, StorageAdapter } from './types';

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

/**
 * Supabase adapter backed by a single personal profile + normalized tables.
 * Falls back gracefully to localStorage if unauthenticated or offline so the UI never blocks.
 */
export class SupabaseStorageAdapter implements StorageAdapter {
  mode = 'supabase' as const;
  private client: SupabaseClient;
  private channel: BroadcastChannel | null = null;

  constructor() {
    this.client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      this.channel = new BroadcastChannel('grounded-sync');
    }
  }

  async getSessionEmail(): Promise<string | null> {
    try {
      const {
        data: { session },
      } = await this.client.auth.getSession();
      return session?.user?.email ?? null;
    } catch {
      return null;
    }
  }

  async signIn(email: string, password: string): Promise<AuthResult> {
    const { error } = await this.client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) return { error: error.message };
    return {};
  }

  async signUp(email: string, password: string): Promise<AuthResult> {
    const { data, error } = await this.client.auth.signUp({
      email: email.trim(),
      password,
    });
    if (error) return { error: error.message };
    if (!data.session) {
      return { needsConfirmation: true };
    }
    return {};
  }

  async signOut(): Promise<void> {
    await this.client.auth.signOut();
  }

  onAuthChange(cb: (email: string | null) => void): () => void {
    const {
      data: { subscription },
    } = this.client.auth.onAuthStateChange((_event, session) => {
      cb(session?.user?.email ?? null);
    });
    return () => subscription.unsubscribe();
  }

  async load(): Promise<GroundedState> {
    const {
      data: { session },
    } = await this.client.auth.getSession();

    if (!session?.user) {
      return readLocalGroundedState();
    }

    const userId = session.user.id;
    const [profileRes, habitsRes, logsRes, dumpsRes, focusRes] = await Promise.all([
      this.client.from('profiles').select('*').eq('id', userId).maybeSingle(),
      this.client.from('habits').select('*').eq('user_id', userId).order('sort_order'),
      this.client
        .from('habit_logs')
        .select('*')
        .eq('user_id', userId)
        .order('completed_at', { ascending: false })
        .limit(400),
      this.client
        .from('brain_dumps')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(100),
      this.client
        .from('focus_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('completed_at', { ascending: false })
        .limit(120),
    ]);

    const firstError =
      profileRes.error || habitsRes.error || logsRes.error || dumpsRes.error;
    if (firstError) {
      throw new Error(`Supabase load failed: ${firstError.message}`);
    }

    const profile = profileRes.data;
    const habits = habitsRes.data;
    const logs = logsRes.data;
    const dumps = dumpsRes.data;
    const focusRows = focusRes.error ? null : focusRes.data;

    // First device signing into a fresh cloud account: upload existing local habits & logs
    if (!profile && (!habits || habits.length === 0)) {
      const localState = readLocalGroundedState();
      await this.save(localState);
      return localState;
    }

    const defaultProgress = createDefaultProgress();
    const defaultTimer = createDefaultFocusTimer();
    const localSnapshot = readLocalGroundedState();
    const cloudState: GroundedState = {
      habits:
        habits?.map((h) => ({
          id: h.id,
          title: h.title,
          kind: h.kind,
          timeBucket: h.time_bucket,
          scheduleType: h.schedule_type,
          weekdays: h.weekdays ?? [0, 1, 2, 3, 4, 5, 6],
          weeklyTarget: h.weekly_target ?? 3,
          intervalDays: h.interval_days ?? 1,
          minimumLabel: h.minimum_label,
          standardLabel: h.standard_label,
          bonusLabel: h.bonus_label ?? undefined,
          tinyFirstStep: h.tiny_first_step,
          replacementAction: h.replacement_action ?? undefined,
          archived: Boolean(h.archived),
          sortOrder: h.sort_order ?? 0,
          createdAt: h.created_at,
        })) ?? [],
      logs:
        logs?.map((l) => ({
          id: l.id,
          habitId: l.habit_id,
          dateKey: l.date_key,
          level: l.level,
          xpEarned: l.xp_earned ?? 0,
          note: l.note ?? undefined,
          completedAt: l.completed_at,
        })) ?? [],
      brainDump:
        dumps?.map((d) => ({
          id: d.id,
          text: d.text,
          done: Boolean(d.done),
          createdAt: d.created_at,
        })) ?? [],
      progress: profile
        ? {
            ...defaultProgress,
            xp: profile.xp ?? 0,
            lowBatteryMode: Boolean(profile.low_battery_mode),
            relaxMode: Boolean(profile.relax_mode),
            relaxStartedAt: profile.relax_started_at ?? null,
            relaxIntervalMinutes: profile.relax_interval_minutes ?? 60,
            autoDetectFullscreenGames: Boolean(profile.auto_detect_fullscreen_games),
            activeTheme: profile.active_theme ?? 'calm-glass',
            activeSoundPack: profile.active_sound_pack ?? 'soft-chimes',
            cooldownMinutes: profile.cooldown_minutes ?? 25,
            idleReturnMinutes: profile.idle_return_minutes ?? 10,
            apiToken: profile.api_token ?? '',
            distractionRules:
              Array.isArray(profile.distraction_rules) &&
              profile.distraction_rules.length > 0
                ? profile.distraction_rules
                : defaultProgress.distractionRules,
          }
        : defaultProgress,
      focusTimer:
        profile && profile.focus_timer
          ? { ...defaultTimer, ...profile.focus_timer }
          : localSnapshot.focusTimer ?? defaultTimer,
      focusSessions: focusRows
        ? focusRows.map((s) => ({
            id: s.id,
            dateKey: s.date_key,
            intention: s.intention ?? '',
            durationMinutes: s.duration_minutes ?? 25,
            linkedHabitId: s.linked_habit_id ?? null,
            xpEarned: s.xp_earned ?? 0,
            completedAt: s.completed_at,
          }))
        : localSnapshot.focusSessions ?? [],
      updatedAt: new Date().toISOString(),
    };

    // Mirror pulled cloud state to localStorage + BroadcastChannel so Electron HUD stays in sync
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('grounded_state_v1', JSON.stringify(cloudState));
      this.channel?.postMessage({ type: 'state-updated', state: cloudState });
    }

    return cloudState;
  }

  async save(state: GroundedState): Promise<void> {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('grounded_state_v1', JSON.stringify(state));
      this.channel?.postMessage({ type: 'state-updated', state });
    }

    const {
      data: { session },
    } = await this.client.auth.getSession();
    if (!session?.user) return;
    const userId = session.user.id;

    const baseProfile = {
      id: userId,
      xp: state.progress.xp,
      low_battery_mode: state.progress.lowBatteryMode,
      active_theme: state.progress.activeTheme,
      active_sound_pack: state.progress.activeSoundPack,
      cooldown_minutes: state.progress.cooldownMinutes,
      idle_return_minutes: state.progress.idleReturnMinutes,
      api_token: state.progress.apiToken,
      distraction_rules: state.progress.distractionRules,
      updated_at: new Date().toISOString(),
    };

    const { error: profileErr } = await this.client.from('profiles').upsert({
      ...baseProfile,
      relax_mode: state.progress.relaxMode,
      relax_started_at: state.progress.relaxStartedAt,
      relax_interval_minutes: state.progress.relaxIntervalMinutes,
      auto_detect_fullscreen_games: state.progress.autoDetectFullscreenGames,
      focus_timer: state.focusTimer,
    });

    if (profileErr) {
      // Fallback cleanly if 002_relax_mode.sql or 004_focus_timer.sql hasn't been executed yet
      const isMissingCol =
        /relax_mode|auto_detect_fullscreen_games|focus_timer|column/i.test(
          profileErr.message
        );
      if (isMissingCol) {
        const { error: fallbackErr } = await this.client
          .from('profiles')
          .upsert(baseProfile);
        if (fallbackErr) {
          throw new Error(`Profile save failed: ${fallbackErr.message}`);
        }
      } else {
        throw new Error(`Profile save failed: ${profileErr.message}`);
      }
    }

    // Upsert habits and reconcile deletions
    const habitIds = new Set(state.habits.map((h) => h.id));
    if (state.habits.length > 0) {
      const { error } = await this.client.from('habits').upsert(
        state.habits.map((h) => ({
          id: h.id,
          user_id: userId,
          title: h.title,
          kind: h.kind,
          time_bucket: h.timeBucket,
          schedule_type: h.scheduleType,
          weekdays: h.weekdays,
          weekly_target: h.weeklyTarget,
          interval_days: h.intervalDays,
          minimum_label: h.minimumLabel,
          standard_label: h.standardLabel,
          bonus_label: h.bonusLabel ?? null,
          tiny_first_step: h.tinyFirstStep,
          replacement_action: h.replacementAction ?? null,
          archived: h.archived,
          sort_order: h.sortOrder,
          created_at: h.createdAt,
        }))
      );
      if (error) throw new Error(`Habits save failed: ${error.message}`);
    }
    const { data: existingHabits, error: existingHabitsErr } = await this.client
      .from('habits')
      .select('id')
      .eq('user_id', userId);
    if (existingHabitsErr) {
      throw new Error(`Habits sync check failed: ${existingHabitsErr.message}`);
    }
    const removedHabitIds = (existingHabits || [])
      .map((r) => r.id as string)
      .filter((id) => !habitIds.has(id));
    if (removedHabitIds.length > 0) {
      const { error } = await this.client
        .from('habits')
        .delete()
        .eq('user_id', userId)
        .in('id', removedHabitIds);
      if (error) throw new Error(`Habits delete failed: ${error.message}`);
    }

    // Upsert logs and reconcile undone/removed logs
    const activeLogs = state.logs.slice(0, 400);
    const logIds = new Set(activeLogs.map((l) => l.id));
    if (activeLogs.length > 0) {
      const { error } = await this.client.from('habit_logs').upsert(
        activeLogs.map((l) => ({
          id: l.id,
          user_id: userId,
          habit_id: l.habitId,
          date_key: l.dateKey,
          level: l.level,
          xp_earned: l.xpEarned,
          note: l.note ?? null,
          completed_at: l.completedAt,
        }))
      );
      if (error) throw new Error(`Habit logs save failed: ${error.message}`);
    }
    const { data: existingLogs, error: existingLogsErr } = await this.client
      .from('habit_logs')
      .select('id')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false })
      .limit(400);
    if (existingLogsErr) {
      throw new Error(`Logs sync check failed: ${existingLogsErr.message}`);
    }
    const removedLogIds = (existingLogs || [])
      .map((r) => r.id as string)
      .filter((id) => !logIds.has(id));
    if (removedLogIds.length > 0) {
      const { error } = await this.client
        .from('habit_logs')
        .delete()
        .eq('user_id', userId)
        .in('id', removedLogIds);
      if (error) throw new Error(`Logs delete failed: ${error.message}`);
    }

    // Upsert brain dumps and reconcile deletions
    const activeDumps = state.brainDump.slice(0, 100);
    const dumpIds = new Set(activeDumps.map((d) => d.id));
    if (activeDumps.length > 0) {
      const { error } = await this.client.from('brain_dumps').upsert(
        activeDumps.map((d) => ({
          id: d.id,
          user_id: userId,
          text: d.text,
          done: d.done,
          created_at: d.createdAt,
        }))
      );
      if (error) throw new Error(`Brain dump save failed: ${error.message}`);
    }
    const { data: existingDumps, error: existingDumpsErr } = await this.client
      .from('brain_dumps')
      .select('id')
      .eq('user_id', userId);
    if (existingDumpsErr) {
      throw new Error(`Brain dump sync check failed: ${existingDumpsErr.message}`);
    }
    const removedDumpIds = (existingDumps || [])
      .map((r) => r.id as string)
      .filter((id) => !dumpIds.has(id));
    if (removedDumpIds.length > 0) {
      const { error } = await this.client
        .from('brain_dumps')
        .delete()
        .eq('user_id', userId)
        .in('id', removedDumpIds);
      if (error) throw new Error(`Brain dump delete failed: ${error.message}`);
    }

    // Upsert study focus sessions (non-blocking if 004_focus_timer.sql isn't applied yet)
    const activeSessions = (state.focusSessions || []).slice(0, 120);
    if (activeSessions.length > 0) {
      await this.client.from('focus_sessions').upsert(
        activeSessions.map((s) => ({
          id: s.id,
          user_id: userId,
          date_key: s.dateKey,
          intention: s.intention,
          duration_minutes: s.durationMinutes,
          linked_habit_id: s.linkedHabitId,
          xp_earned: s.xpEarned,
          completed_at: s.completedAt,
        }))
      );
    }
  }

  async pushToCloud(state: GroundedState) {
    try {
      const {
        data: { session },
      } = await this.client.auth.getSession();
      if (!session?.user) {
        return { error: 'Not signed in yet.' };
      }
      await this.save(state);
      return {
        counts: {
          habits: state.habits.length,
          logs: state.logs.length,
          brainDump: state.brainDump.length,
        },
      };
    } catch (err) {
      return {
        error: err instanceof Error ? err.message : 'Cloud upload failed.',
      };
    }
  }

  subscribe(onChange: (state: GroundedState) => void): () => void {
    const onBroadcast = (ev: MessageEvent) => {
      if (ev.data?.type === 'state-updated' && ev.data?.state) {
        onChange(ev.data.state as GroundedState);
      }
    };
    this.channel?.addEventListener('message', onBroadcast);

    let reloadTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleReload = () => {
      if (reloadTimer) clearTimeout(reloadTimer);
      reloadTimer = setTimeout(() => {
        this.load().then(onChange).catch(() => {});
      }, 250);
    };

    const rtChannel = this.client
      .channel('grounded-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, scheduleReload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'habits' }, scheduleReload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'habit_logs' }, scheduleReload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'brain_dumps' }, scheduleReload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'focus_sessions' }, scheduleReload)
      .subscribe();

    return () => {
      if (reloadTimer) clearTimeout(reloadTimer);
      this.channel?.removeEventListener('message', onBroadcast);
      this.client.removeChannel(rtChannel);
    };
  }
}
