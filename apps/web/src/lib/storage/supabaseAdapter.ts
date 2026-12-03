import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  createInitialGroundedState,
  GroundedState,
} from '@grounded/shared';
import { readLocalGroundedState } from './localAdapter';
import { StorageAdapter } from './types';

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

/**
 * Supabase adapter backed by a single personal profile snapshot + normalized tables.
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

  async load(): Promise<GroundedState> {
    try {
      const {
        data: { session },
      } = await this.client.auth.getSession();

      if (!session?.user) {
        return readLocalGroundedState();
      }

      const userId = session.user.id;
      const [{ data: profile }, { data: habits }, { data: logs }, { data: dumps }] =
        await Promise.all([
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
        ]);

      const fallback = createInitialGroundedState();
      if (!profile && (!habits || habits.length === 0)) {
        await this.save(fallback);
        return fallback;
      }

      return {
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
          })) ?? fallback.habits,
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
              distractionRules: profile.distraction_rules ?? fallback.progress.distractionRules,
            }
          : fallback.progress,
        updatedAt: new Date().toISOString(),
      };
    } catch {
      return readLocalGroundedState();
    }
  }

  async save(state: GroundedState): Promise<void> {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('grounded_state_v1', JSON.stringify(state));
      this.channel?.postMessage({ type: 'state-updated', state });
    }

    try {
      const {
        data: { session },
      } = await this.client.auth.getSession();
      if (!session?.user) return;
      const userId = session.user.id;

      await this.client.from('profiles').upsert({
        id: userId,
        xp: state.progress.xp,
        low_battery_mode: state.progress.lowBatteryMode,
        relax_mode: state.progress.relaxMode,
        relax_started_at: state.progress.relaxStartedAt,
        relax_interval_minutes: state.progress.relaxIntervalMinutes,
        auto_detect_fullscreen_games: state.progress.autoDetectFullscreenGames,
        active_theme: state.progress.activeTheme,
        active_sound_pack: state.progress.activeSoundPack,
        cooldown_minutes: state.progress.cooldownMinutes,
        idle_return_minutes: state.progress.idleReturnMinutes,
        api_token: state.progress.apiToken,
        distraction_rules: state.progress.distractionRules,
        updated_at: new Date().toISOString(),
      });

      if (state.habits.length > 0) {
        await this.client.from('habits').upsert(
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
      }

      if (state.logs.length > 0) {
        await this.client.from('habit_logs').upsert(
          state.logs.slice(0, 120).map((l) => ({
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
      }

      if (state.brainDump.length > 0) {
        await this.client.from('brain_dumps').upsert(
          state.brainDump.slice(0, 60).map((d) => ({
            id: d.id,
            user_id: userId,
            text: d.text,
            done: d.done,
            created_at: d.createdAt,
          }))
        );
      }
    } catch {
      // Local copy already persisted
    }
  }

  subscribe(onChange: (state: GroundedState) => void): () => void {
    const onBroadcast = (ev: MessageEvent) => {
      if (ev.data?.type === 'state-updated' && ev.data?.state) {
        onChange(ev.data.state as GroundedState);
      }
    };
    this.channel?.addEventListener('message', onBroadcast);

    const rtChannel = this.client
      .channel('grounded-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'habit_logs' },
        () => {
          this.load().then(onChange).catch(() => {});
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'brain_dumps' },
        () => {
          this.load().then(onChange).catch(() => {});
        }
      )
      .subscribe();

    return () => {
      this.channel?.removeEventListener('message', onBroadcast);
      this.client.removeChannel(rtChannel);
    };
  }
}
