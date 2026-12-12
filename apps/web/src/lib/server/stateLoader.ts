import {
  computeOverallMomentum,
  createDefaultFocusTimer,
  createInitialGroundedState,
  getCurrentTimeBucket,
  getLocalDateKey,
  partitionFocusHabits,
} from '@grounded/shared';
import { getSupabaseAdmin } from './supabaseAdmin';

export async function loadServerSnapshot() {
  const admin = getSupabaseAdmin();
  if (!admin) {
    const fallback = createInitialGroundedState();
    return {
      source: 'local-fallback' as const,
      userId: null as string | null,
      state: fallback,
    };
  }

  const { data: profile } = await admin
    .from('profiles')
    .select('*')
    .limit(1)
    .maybeSingle();

  if (!profile) {
    const fallback = createInitialGroundedState();
    return { source: 'supabase-empty' as const, userId: null, state: fallback };
  }

  const userId = profile.id as string;
  const [{ data: habits }, { data: logs }, { data: dumps }] = await Promise.all([
    admin.from('habits').select('*').eq('user_id', userId).order('sort_order'),
    admin
      .from('habit_logs')
      .select('*')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false })
      .limit(300),
    admin
      .from('brain_dumps')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  const fallback = createInitialGroundedState();
  return {
    source: 'supabase' as const,
    userId,
    state: {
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
      progress: {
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
          profile.distraction_rules ?? fallback.progress.distractionRules,
      },
      focusTimer: profile.focus_timer
        ? { ...createDefaultFocusTimer(), ...profile.focus_timer }
        : fallback.focusTimer,
      focusSessions: fallback.focusSessions,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function buildWidgetPayload(state: ReturnType<typeof createInitialGroundedState>) {
  const now = new Date();
  const bucket = getCurrentTimeBucket(now);
  const partition = partitionFocusHabits(state.habits, state.logs, now);
  const momentum = computeOverallMomentum(state.habits, state.logs, now);

  return {
    dateKey: getLocalDateKey(now),
    timeBucket: bucket,
    momentumScore: momentum.score,
    graceShields: momentum.totalGraceShields,
    lowBatteryMode: state.progress.lowBatteryMode,
    remainingCount: partition.rightNow.length,
    completedCount: partition.completedToday.length,
    focusHabits: partition.rightNow.slice(0, 4).map((h) => ({
      id: h.id,
      title: h.title,
      kind: h.kind,
      label: state.progress.lowBatteryMode ? h.minimumLabel : h.standardLabel,
      tinyFirstStep: h.tinyFirstStep,
    })),
  };
}
