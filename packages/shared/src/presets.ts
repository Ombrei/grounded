import { createDefaultFocusTimer } from './focus';
import { DistractionRule, GroundedState, Habit, UserProgress } from './types';

export const DEFAULT_DISTRACTION_RULES: DistractionRule[] = [
  { id: 'rule-youtube', label: 'YouTube', match: 'youtube', enabled: true },
  { id: 'rule-reddit', label: 'Reddit', match: 'reddit', enabled: true },
  { id: 'rule-tiktok', label: 'TikTok', match: 'tiktok', enabled: true },
  { id: 'rule-twitter', label: 'X / Twitter', match: 'twitter', enabled: true },
  { id: 'rule-instagram', label: 'Instagram', match: 'instagram', enabled: true },
  { id: 'rule-twitch', label: 'Twitch', match: 'twitch', enabled: false },
];

export function createStarterHabits(createdAt: string = new Date().toISOString()): Habit[] {
  return [
    {
      id: 'habit-morning-water',
      title: 'Morning Hydration & Sunlight',
      kind: 'build',
      timeBucket: 'morning',
      scheduleType: 'daily',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      weeklyTarget: 7,
      intervalDays: 1,
      minimumLabel: '3 sips of water by the window',
      standardLabel: 'Full glass of water + 2 min daylight',
      bonusLabel: '10 min outside walk without phone',
      tinyFirstStep: 'Walk to the kitchen and fill one glass.',
      archived: false,
      sortOrder: 0,
      createdAt,
    },
    {
      id: 'habit-focus-anchor',
      title: 'Deep Focus Anchor',
      kind: 'build',
      timeBucket: 'work',
      scheduleType: 'weekdays',
      weekdays: [1, 2, 3, 4, 5],
      weeklyTarget: 5,
      intervalDays: 1,
      minimumLabel: 'Open the project & write 1 line/note',
      standardLabel: 'One 20-minute distraction-free sprint',
      bonusLabel: 'Two full 25-minute sprints',
      tinyFirstStep: 'Close extra tabs and name the one thing you are starting.',
      archived: false,
      sortOrder: 1,
      createdAt,
    },
    {
      id: 'habit-movement',
      title: 'Reset & Move Body',
      kind: 'build',
      timeBucket: 'anytime',
      scheduleType: 'weekly_quota',
      weekdays: [1, 3, 5],
      weeklyTarget: 3,
      intervalDays: 2,
      minimumLabel: '2 minutes of stretching beside desk',
      standardLabel: '20 minutes walk, mobility, or workout',
      bonusLabel: '40 minutes full workout session',
      tinyFirstStep: 'Stand up and roll your shoulders 5 times.',
      archived: false,
      sortOrder: 2,
      createdAt,
    },
    {
      id: 'habit-desk-reset',
      title: 'Evening Desk & Mind Reset',
      kind: 'build',
      timeBucket: 'evening',
      scheduleType: 'daily',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      weeklyTarget: 7,
      intervalDays: 1,
      minimumLabel: 'Put 1 dish/item away + brain dump tomorrow',
      standardLabel: 'Clear desk surface + plug in iPhone away from bed',
      bonusLabel: 'Set out tomorrow morning clothes & mug',
      tinyFirstStep: 'Pick up just the closest mug or wrapper on your desk.',
      archived: false,
      sortOrder: 3,
      createdAt,
    },
    {
      id: 'habit-avoid-doomscroll',
      title: 'Avoid Mindless Tab Spirals',
      kind: 'avoid',
      timeBucket: 'anytime',
      scheduleType: 'daily',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      weeklyTarget: 7,
      intervalDays: 1,
      minimumLabel: 'Notice the urge & pause 10 seconds',
      standardLabel: 'Catch the drift & swap to a 2-min reset',
      bonusLabel: 'Whole focus block with zero distraction tabs',
      tinyFirstStep: 'Take one slow breath and drop your shoulders.',
      replacementAction: 'Drink water, stretch 60s, or capture the thought in Brain Dump',
      archived: false,
      sortOrder: 4,
      createdAt,
    },
  ];
}

export function createDefaultProgress(): UserProgress {
  return {
    xp: 0,
    lowBatteryMode: false,
    relaxMode: false,
    relaxStartedAt: null,
    relaxIntervalMinutes: 60,
    autoDetectFullscreenGames: false,
    activeTheme: 'calm-glass',
    activeSoundPack: 'soft-chimes',
    cooldownMinutes: 25,
    idleReturnMinutes: 10,
    apiToken: '',
    distractionRules: DEFAULT_DISTRACTION_RULES,
  };
}

export function createInitialGroundedState(): GroundedState {
  const now = new Date().toISOString();
  return {
    habits: createStarterHabits(now),
    logs: [],
    brainDump: [
      {
        id: 'dump-welcome',
        text: 'Welcome! Park random thoughts here so they stop pulling you off-track.',
        done: false,
        createdAt: now,
      },
    ],
    progress: createDefaultProgress(),
    focusTimer: createDefaultFocusTimer(),
    focusSessions: [],
    updatedAt: now,
  };
}
