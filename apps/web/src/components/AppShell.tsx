'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Anchor,
  CheckSquare,
  LayoutDashboard,
  Palette,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { useGrounded } from '@/lib/store';
import { JustStartModal } from './JustStartModal';
import { ParticleBurst } from './ParticleBurst';

const CHROME_HIDDEN_ROUTES = ['/hud', '/checkin', '/nudge'];

const NAV_ITEMS = [
  { href: '/', label: 'Right Now', icon: LayoutDashboard },
  { href: '/habits', label: 'Habits', icon: CheckSquare },
  { href: '/themes', label: 'Rewards', icon: Palette },
  { href: '/integrations', label: 'iOS & PC', icon: Smartphone },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { burstCounter, levelUpBanner, dismissLevelUpBanner } = useGrounded();
  const hideChrome = CHROME_HIDDEN_ROUTES.some((r) => pathname?.startsWith(r));

  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  return (
    <div className={hideChrome ? 'min-h-screen' : 'grounded-backdrop min-h-screen pb-20 sm:pb-10'}>
      <ParticleBurst trigger={burstCounter} />
      <JustStartModal />

      {levelUpBanner && (
        <div className="fixed left-1/2 top-4 z-50 flex w-[92%] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-teal-400/40 bg-slate-900/95 px-4 py-3 shadow-2xl backdrop-blur-lg">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-amber-300" />
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-teal-300">
                Level {levelUpBanner.level} Unlocked!
              </div>
              <div className="text-sm font-medium text-white">
                {levelUpBanner.title} — check Rewards for new themes
              </div>
            </div>
          </div>
          <button
            onClick={dismissLevelUpBanner}
            className="rounded-lg p-1 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {!hideChrome && (
        <header className="sticky top-0 z-30 border-b border-white/10 bg-black/30 backdrop-blur-xl">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/30">
                <Anchor className="h-5 w-5" />
              </div>
              <div>
                <span className="text-base font-bold tracking-tight text-white">
                  Grounded
                </span>
                <span className="ml-2 hidden rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-300 sm:inline-block">
                  ADHD Focus
                </span>
              </div>
            </Link>

            <nav className="hidden items-center gap-1 sm:flex">
              {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                const active = pathname === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`tactile-btn flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium ${
                      active
                        ? 'bg-white/15 text-white'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </header>
      )}

      <main className={hideChrome ? '' : 'mx-auto max-w-4xl px-4 py-5 sm:py-7'}>
        {children}
      </main>

      {!hideChrome && (
        <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-white/10 bg-slate-950/85 px-2 py-2 backdrop-blur-xl sm:hidden">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-medium ${
                  active ? 'text-teal-300' : 'text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
