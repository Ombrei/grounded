'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CheckSquare,
  LayoutDashboard,
  Monitor,
  Palette,
  Smartphone,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import { useDevicePlatform } from '@/lib/platform';
import { useGrounded } from '@/lib/store';
import { JustStartModal } from './JustStartModal';
import { ParticleBurst } from './ParticleBurst';

const CHROME_HIDDEN_ROUTES = ['/hud', '/checkin', '/nudge'];

function formatPillClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { platform } = useDevicePlatform();
  const {
    state,
    focusRemainingSeconds,
    burstCounter,
    levelUpBanner,
    dismissLevelUpBanner,
  } = useGrounded();
  const hideChrome = CHROME_HIDDEN_ROUTES.some((r) => pathname?.startsWith(r));

  const timer = state.focusTimer;
  const showHeaderTimerPill =
    !hideChrome &&
    !pathname?.startsWith('/focus') &&
    timer &&
    (timer.phase === 'focus' || timer.phase === 'break' || timer.phase === 'awaiting_break');

  const navItems = [
    { href: '/', label: 'Right Now', icon: LayoutDashboard },
    { href: '/focus', label: 'Focus', icon: Timer },
    { href: '/habits', label: 'Habits', icon: CheckSquare },
    { href: '/themes', label: 'Rewards', icon: Palette },
    {
      href: '/integrations',
      label: platform === 'ios' ? 'iPhone' : 'Desktop',
      icon: platform === 'ios' ? Smartphone : Monitor,
    },
  ];

  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  return (
    <div className={hideChrome ? 'min-h-screen' : 'grounded-backdrop min-h-screen pb-20 sm:pb-12'}>
      <ParticleBurst trigger={burstCounter} />
      <JustStartModal />

      {levelUpBanner && (
        <div
          className="surface-hud fixed left-1/2 top-4 z-50 flex w-[92%] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl px-4 py-3"
          style={{ borderColor: 'var(--sage)' }}
        >
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 shrink-0" style={{ color: 'var(--spark)' }} />
            <div>
              <div
                className="font-mono-num text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--sage)' }}
              >
                Level {levelUpBanner.level} Unlocked
              </div>
              <div className="text-sm font-medium" style={{ color: 'var(--text-main)' }}>
                {levelUpBanner.title} — new theme ready in Rewards
              </div>
            </div>
          </div>
          <button
            onClick={dismissLevelUpBanner}
            className="rounded-lg p-1"
            style={{ color: 'var(--text-muted)' }}
            aria-label="Dismiss banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {!hideChrome && (
        <header
          className="sticky top-0 z-30 border-b backdrop-blur-md"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--surface-hud)',
          }}
        >
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2.5 py-3.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: 'var(--sage)' }}
                />
                <span
                  className="font-display text-lg font-semibold"
                  style={{ color: 'var(--text-main)' }}
                >
                  Grounded
                </span>
              </Link>

              {showHeaderTimerPill && (
                <Link
                  href="/focus"
                  className="font-mono-num inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium"
                  style={{
                    borderColor:
                      timer.phase === 'break' ? 'var(--blue)' : 'var(--sage)',
                    backgroundColor:
                      timer.phase === 'break' ? 'var(--blue-soft)' : 'var(--sage-soft)',
                    color: timer.phase === 'break' ? 'var(--blue)' : 'var(--sage)',
                  }}
                >
                  <Timer className="h-3.5 w-3.5" />
                  {timer.phase === 'awaiting_break'
                    ? 'Sprint done'
                    : formatPillClock(focusRemainingSeconds)}
                </Link>
              )}
            </div>

            <nav className="hidden items-center gap-6 sm:flex">
              {navItems.map(({ href, label }) => {
                const active = pathname === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    className="border-b-2 py-4 text-sm font-medium transition-colors"
                    style={{
                      borderColor: active ? 'var(--sage)' : 'transparent',
                      color: active ? 'var(--text-main)' : 'var(--text-muted)',
                    }}
                  >
                    {label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </header>
      )}

      <main className={hideChrome ? '' : 'mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8'}>
        {children}
      </main>

      {!hideChrome && (
        <nav
          className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t px-2 py-2 backdrop-blur-md sm:hidden"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--surface-hud)',
          }}
        >
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className="flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-medium"
                style={{ color: active ? 'var(--sage)' : 'var(--text-muted)' }}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
