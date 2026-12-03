export type HabitKind = 'build' | 'avoid';

export type ScheduleType = 'daily' | 'weekdays' | 'weekly_quota' | 'interval';

export type TimeBucket = 'morning' | 'work' | 'evening' | 'anytime';

export type CompletionLevel = 'minimum' | 'standard' | 'bonus' | 'slipped';

export type ThemeId =
  | 'calm-glass'
  | 'aurora-mist'
  | 'warm-ember'
  | 'midnight-forest'
  | 'deep-ocean'
  | 'starlight-mono';

export type SoundPackId =
  | 'soft-chimes'
  | 'lofi-clicks'
  | 'warm-marimba'
  | 'zen-bell'
  | 'silent';

export interface Habit {
  id: string;
  title: string;
  kind: HabitKind;
  timeBucket: TimeBucket;
  scheduleType: ScheduleType;
  /** 0 (Sun) - 6 (Sat), used when scheduleType === 'weekdays' */
  weekdays: number[];
  /** Target completions per week, used when scheduleType === 'weekly_quota' */
  weeklyTarget: number;
  /** Repeat every N days, used when scheduleType === 'interval' */
  intervalDays: number;
  /** Tiny low-energy minimum version */
  minimumLabel: string;
  /** Normal baseline version */
  standardLabel: string;
  /** Extra-energy bonus version */
  bonusLabel?: string;
  /** Tiny frictionless first step for the 2-min "Just Start" helper */
  tinyFirstStep: string;
  /** Healthy swap for avoidance habits (kind === 'avoid') */
  replacementAction?: string;
  archived: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface HabitLog {
  id: string;
  habitId: string;
  /** Local calendar date YYYY-MM-DD */
  dateKey: string;
  level: CompletionLevel;
  xpEarned: number;
  note?: string;
  completedAt: string;
}

export interface BrainDumpItem {
  id: string;
  text: string;
  done: boolean;
  createdAt: string;
}

export interface DistractionRule {
  id: string;
  label: string;
  /** Matches process name or window title (case-insensitive substring) */
  match: string;
  enabled: boolean;
}

export interface UserProgress {
  xp: number;
  lowBatteryMode: boolean;
  relaxMode: boolean;
  relaxStartedAt: string | null;
  relaxIntervalMinutes: number;
  autoDetectFullscreenGames: boolean;
  activeTheme: ThemeId;
  activeSoundPack: SoundPackId;
  cooldownMinutes: number;
  idleReturnMinutes: number;
  apiToken: string;
  distractionRules: DistractionRule[];
}

export interface GroundedState {
  habits: Habit[];
  logs: HabitLog[];
  brainDump: BrainDumpItem[];
  progress: UserProgress;
  updatedAt: string;
}

export interface HabitMomentum {
  score: number;
  recentDone: number;
  recentDue: number;
  graceShields: number;
  todayLog?: HabitLog;
}

export interface LevelInfo {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
  title: string;
}
