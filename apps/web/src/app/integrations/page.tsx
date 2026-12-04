'use client';

import React, { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  Cloud,
  Copy,
  LogOut,
  Monitor,
  Plus,
  RefreshCw,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { DistractionRule } from '@grounded/shared';
import { getDesktopBridge } from '@/lib/desktopBridge';
import { DevicePlatform, useDevicePlatform } from '@/lib/platform';
import { generateScriptableWidgetCode } from '@/lib/server/scriptableTemplate';
import { useGrounded } from '@/lib/store';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function IntegrationsPage() {
  const {
    state,
    storageMode,
    userEmail,
    syncStatus,
    syncError,
    lastSyncedAt,
    updateDesktopSettings,
    signInCloud,
    signUpCloud,
    signOutCloud,
    syncCloudNow,
    pushLocalToCloud,
  } = useGrounded();
  const [uploadNotice, setUploadNotice] = useState<string>('');
  const [origin, setOrigin] = useState('https://your-grounded-app.vercel.app');
  const [pushStatus, setPushStatus] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [newRuleLabel, setNewRuleLabel] = useState('');
  const [newRuleMatch, setNewRuleMatch] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMessage, setAuthMessage] = useState<string>('');
  const [authBusy, setAuthBusy] = useState(false);
  const [viewOverride, setViewOverride] = useState<'auto' | DevicePlatform>('auto');
  const { platform, isStandalonePwa } = useDevicePlatform();
  const activeView: DevicePlatform = viewOverride === 'auto' ? platform : viewOverride;
  const bridge = getDesktopBridge();

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setAuthBusy(true);
    setAuthMessage('');
    try {
      const res =
        authMode === 'signin'
          ? await signInCloud(email, password)
          : await signUpCloud(email, password);
      if (res.error) {
        setAuthMessage(res.error);
      } else if (res.needsConfirmation) {
        setAuthMessage(
          'Account created! Check your email for a confirmation link, or turn off "Confirm email" in Supabase Auth settings.'
        );
      } else {
        setPassword('');
        setAuthMessage('Connected! Your PC and iPhone will now sync automatically.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleEnablePush = async () => {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        setPushStatus(
          'Push requires an installed iOS Home Screen PWA (iOS 16.4+) or modern desktop browser.'
        );
        return;
      }
      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidKey) {
        setPushStatus(
          'Add NEXT_PUBLIC_VAPID_PUBLIC_KEY to .env.local / Vercel to activate Web Push.'
        );
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        setPushStatus('Notification permission was declined.');
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: sub }),
      });
      const testRes = await fetch('/api/push/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: sub }),
      });
      if (testRes.ok) {
        setPushStatus('Subscribed & sent a test notification!');
      } else {
        setPushStatus('Subscribed! Add VAPID_PRIVATE_KEY on the server to send test pushes.');
      }
    } catch (err) {
      setPushStatus(err instanceof Error ? err.message : 'Failed to subscribe.');
    }
  };

  const toggleRule = (id: string) => {
    const updated = state.progress.distractionRules.map((r) =>
      r.id === id ? { ...r, enabled: !r.enabled } : r
    );
    updateDesktopSettings({ distractionRules: updated });
  };

  const addRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleLabel.trim() || !newRuleMatch.trim()) return;
    const rule: DistractionRule = {
      id: `rule-${Date.now()}`,
      label: newRuleLabel.trim(),
      match: newRuleMatch.trim().toLowerCase(),
      enabled: true,
    };
    updateDesktopSettings({
      distractionRules: [...state.progress.distractionRules, rule],
    });
    setNewRuleLabel('');
    setNewRuleMatch('');
  };

  const removeRule = (id: string) => {
    updateDesktopSettings({
      distractionRules: state.progress.distractionRules.filter((r) => r.id !== id),
    });
  };

  const scriptableCode = generateScriptableWidgetCode(
    origin,
    state.progress.apiToken || 'YOUR_GROUNDED_API_TOKEN'
  );

  return (
    <div className="space-y-6">
      <div className="border-b pb-5" style={{ borderColor: 'var(--border-subtle)' }}>
        <div
          className="font-mono-num text-[11px] uppercase tracking-widest"
          style={{ color: 'var(--blue)' }}
        >
          Always In Sight ·{' '}
          {storageMode === 'supabase'
            ? userEmail
              ? `Cloud Synced (${userEmail})`
              : 'Cloud Ready (Sign In Below)'
            : 'Local Mode'}
        </div>
        <h1
          className="font-display mt-1 text-3xl font-medium"
          style={{ color: 'var(--text-main)' }}
        >
          {activeView === 'ios' ? 'iPhone Setup & Sync' : 'Desktop Setup & Sync'}
        </h1>
      </div>

      {/* Cloud Sync Account (PC <-> iPhone) */}
      <section
        className="surface-card rounded-2xl p-5 space-y-4"
        style={{
          borderLeft: userEmail ? '3px solid var(--sage)' : '3px solid var(--blue)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4" style={{ color: userEmail ? 'var(--sage)' : 'var(--blue)' }} />
            <h2
              className="font-display text-lg font-medium"
              style={{ color: 'var(--text-main)' }}
            >
              Cloud Sync (PC ↔ iPhone)
            </h2>
          </div>
          {userEmail && (
            <span
              className="font-mono-num text-[11px]"
              style={{ color: syncStatus === 'error' ? 'var(--spark)' : 'var(--sage)' }}
            >
              {syncStatus === 'syncing'
                ? 'Syncing...'
                : syncStatus === 'error'
                  ? 'Sync Error'
                  : lastSyncedAt
                    ? `Synced · ${state.habits.length} habits · ${state.brainDump.length} notes · ${new Date(
                        lastSyncedAt
                      ).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}`
                    : 'Connected'}
            </span>
          )}
        </div>

        {storageMode !== 'supabase' ? (
          <div
            className="rounded-xl border p-4 text-xs space-y-1.5"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--surface-inset)',
              color: 'var(--text-muted)',
            }}
          >
            <div className="font-semibold" style={{ color: 'var(--text-main)' }}>
              Running in Local Mode (Supabase keys not set yet)
            </div>
            <p>
              To sync between Windows PC and iPhone: create a free project at Supabase, run the SQL
              migrations in <code className="font-mono-num">supabase/migrations/</code>, add{' '}
              <code className="font-mono-num">NEXT_PUBLIC_SUPABASE_URL</code>,{' '}
              <code className="font-mono-num">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and{' '}
              <code className="font-mono-num">SUPABASE_SERVICE_ROLE_KEY</code> to Vercel Environment
              Variables, and redeploy.
            </p>
          </div>
        ) : userEmail ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Signed in as <strong style={{ color: 'var(--text-main)' }}>{userEmail}</strong>. Sign
                in with this same account on your iPhone PWA and Windows app to keep habits, Brain
                Dump notes, XP, and Break/Gaming mode synced.
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const msg = await pushLocalToCloud();
                    setUploadNotice(msg);
                  }}
                  className="tactile-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--sage)',
                    color: 'var(--sage-ink)',
                  }}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload This Device
                </button>
                <button
                  type="button"
                  onClick={() => syncCloudNow()}
                  className="tactile-btn inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium"
                  style={{
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--surface-inset)',
                    color: 'var(--text-main)',
                  }}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  Pull Cloud
                </button>
                <button
                  type="button"
                  onClick={() => signOutCloud()}
                  className="tactile-btn inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--surface-inset)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
            {(syncError || uploadNotice) && (
              <div
                className="rounded-xl border px-3.5 py-2.5 text-xs"
                style={{
                  borderColor: syncError ? 'var(--spark)' : 'var(--sage)',
                  backgroundColor: syncError ? 'var(--spark-soft)' : 'var(--sage-soft)',
                  color: 'var(--text-main)',
                }}
              >
                {syncError || uploadNotice}
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleAuthSubmit} className="space-y-3">
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Sign in with the same email & password on both your Windows PC app and iPhone PWA.
              Signing in on your first device automatically uploads your current local habits.
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signin');
                  setAuthMessage('');
                }}
                className="tactile-btn rounded-lg px-3 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor:
                    authMode === 'signin' ? 'var(--blue-soft)' : 'var(--surface-inset)',
                  color: authMode === 'signin' ? 'var(--blue)' : 'var(--text-muted)',
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  setAuthMessage('');
                }}
                className="tactile-btn rounded-lg px-3 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor:
                    authMode === 'signup' ? 'var(--blue-soft)' : 'var(--surface-inset)',
                  color: authMode === 'signup' ? 'var(--blue)' : 'var(--text-muted)',
                }}
              >
                Create Account
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="rounded-xl border px-3 py-2 text-xs outline-none"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--surface-inset)',
                  color: 'var(--text-main)',
                }}
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                className="rounded-xl border px-3 py-2 text-xs outline-none"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--surface-inset)',
                  color: 'var(--text-main)',
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={authBusy}
                className="tactile-btn rounded-xl px-4 py-2 text-xs font-semibold"
                style={{ backgroundColor: 'var(--sage)', color: 'var(--sage-ink)' }}
              >
                {authBusy
                  ? 'Connecting...'
                  : authMode === 'signin'
                    ? 'Sign In & Sync'
                    : 'Create Sync Account'}
              </button>
              {authMessage && (
                <span className="text-xs" style={{ color: 'var(--text-main)' }}>
                  {authMessage}
                </span>
              )}
            </div>
          </form>
        )}
      </section>

      {/* Windows PC Awareness & Distraction Rules */}
      {activeView === 'desktop' && (
      <section className="surface-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Monitor className="h-4 w-4" style={{ color: 'var(--blue)' }} />
            <h2
              className="font-display text-lg font-medium"
              style={{ color: 'var(--text-main)' }}
            >
              Windows PC Awareness & Nudges
            </h2>
          </div>
          {bridge && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => bridge.triggerTestCheckin('morning')}
                className="tactile-btn rounded-xl border px-3 py-1.5 text-xs font-medium"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--surface-inset)',
                  color: 'var(--text-main)',
                }}
              >
                Test Check-In
              </button>
              <button
                onClick={() => bridge.triggerTestNudge('distraction', 'YouTube')}
                className="tactile-btn rounded-xl px-3 py-1.5 text-xs font-semibold"
                style={{ backgroundColor: 'var(--spark)', color: 'var(--spark-ink)' }}
              >
                Test Gentle Nudge
              </button>
              <button
                onClick={() => bridge.triggerTestBreakNudge()}
                className="tactile-btn rounded-xl border px-3 py-1.5 text-xs font-medium"
                style={{
                  borderColor: 'var(--blue)',
                  backgroundColor: 'var(--blue-soft)',
                  color: 'var(--blue)',
                }}
              >
                Test Break Nudge
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div
            className="rounded-xl border p-3.5"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--surface-inset)',
            }}
          >
            <label className="block text-xs" style={{ color: 'var(--text-muted)' }}>
              Break / Gaming Check-in Interval
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[30, 45, 60, 90].map((mins) => {
                const active = (state.progress.relaxIntervalMinutes || 60) === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => updateDesktopSettings({ relaxIntervalMinutes: mins })}
                    className="tactile-btn font-mono-num rounded-lg border px-2.5 py-1 text-xs font-medium"
                    style={{
                      borderColor: active ? 'var(--blue)' : 'var(--border-subtle)',
                      backgroundColor: active ? 'var(--blue-soft)' : 'var(--surface-2)',
                      color: active ? 'var(--blue)' : 'var(--text-muted)',
                    }}
                  >
                    {mins}m
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="flex items-center justify-between gap-3 rounded-xl border p-3.5"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--surface-inset)',
            }}
          >
            <div>
              <div className="text-xs font-medium" style={{ color: 'var(--text-main)' }}>
                Auto-detect fullscreen games
              </div>
              <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Automatically switches to Break/Gaming Mode after 2 min in a fullscreen game
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                updateDesktopSettings({
                  autoDetectFullscreenGames: !state.progress.autoDetectFullscreenGames,
                })
              }
              className="tactile-btn shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold"
              style={{
                borderColor: state.progress.autoDetectFullscreenGames
                  ? 'var(--sage)'
                  : 'var(--border-strong)',
                backgroundColor: state.progress.autoDetectFullscreenGames
                  ? 'var(--sage-soft)'
                  : 'var(--surface-2)',
                color: state.progress.autoDetectFullscreenGames
                  ? 'var(--sage)'
                  : 'var(--text-muted)',
              }}
            >
              {state.progress.autoDetectFullscreenGames ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div
            className="rounded-xl border p-3.5"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--surface-inset)',
            }}
          >
            <label className="block text-xs" style={{ color: 'var(--text-muted)' }}>
              Nudge Cooldown (minutes)
            </label>
            <input
              type="number"
              min={5}
              max={180}
              value={state.progress.cooldownMinutes}
              onChange={(e) =>
                updateDesktopSettings({ cooldownMinutes: Number(e.target.value) || 25 })
              }
              className="font-mono-num mt-1.5 w-28 rounded-lg border px-3 py-1.5 text-sm"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--surface-2)',
                color: 'var(--text-main)',
              }}
            />
          </div>

          <div
            className="rounded-xl border p-3.5"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--surface-inset)',
            }}
          >
            <label className="block text-xs" style={{ color: 'var(--text-muted)' }}>
              Idle Return Nudge After (minutes)
            </label>
            <input
              type="number"
              min={2}
              max={120}
              value={state.progress.idleReturnMinutes}
              onChange={(e) =>
                updateDesktopSettings({ idleReturnMinutes: Number(e.target.value) || 10 })
              }
              className="font-mono-num mt-1.5 w-28 rounded-lg border px-3 py-1.5 text-sm"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--surface-2)',
                color: 'var(--text-main)',
              }}
            />
          </div>
        </div>

        <div>
          <h3
            className="font-mono-num mb-2 text-[11px] uppercase tracking-wider"
            style={{ color: 'var(--text-soft)' }}
          >
            Watched Distraction Keywords (paused in fullscreen & calls)
          </h3>
          <div className="flex flex-wrap gap-2">
            {state.progress.distractionRules.map((rule) => (
              <div
                key={rule.id}
                className="flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs"
                style={{
                  borderColor: rule.enabled ? 'var(--blue)' : 'var(--border-subtle)',
                  backgroundColor: rule.enabled
                    ? 'var(--blue-soft)'
                    : 'var(--surface-inset)',
                  color: rule.enabled ? 'var(--text-main)' : 'var(--text-soft)',
                }}
              >
                <button onClick={() => toggleRule(rule.id)} className="font-medium">
                  {rule.label} <span className="opacity-65">({rule.match})</span>
                </button>
                <button
                  onClick={() => removeRule(rule.id)}
                  style={{ color: 'var(--text-muted)' }}
                  aria-label={`Remove ${rule.label}`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={addRule} className="mt-3 flex flex-wrap gap-2">
            <input
              value={newRuleLabel}
              onChange={(e) => setNewRuleLabel(e.target.value)}
              placeholder="Label (e.g., Discord)"
              className="rounded-xl border px-3 py-1.5 text-xs"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--surface-inset)',
                color: 'var(--text-main)',
              }}
            />
            <input
              value={newRuleMatch}
              onChange={(e) => setNewRuleMatch(e.target.value)}
              placeholder="Keyword (e.g., discord)"
              className="rounded-xl border px-3 py-1.5 text-xs"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--surface-inset)',
                color: 'var(--text-main)',
              }}
            />
            <button
              type="submit"
              className="tactile-btn inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--surface-2)',
                color: 'var(--text-main)',
              }}
            >
              <Plus className="h-3.5 w-3.5" /> Add Watch Rule
            </button>
          </form>
        </div>
      </section>
      )}

      {/* iOS PWA + Push Notifications */}
      {activeView === 'ios' && (
      <>
      <section className="surface-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4" style={{ color: 'var(--sage)' }} />
            <h2
              className="font-display text-lg font-medium"
              style={{ color: 'var(--text-main)' }}
            >
              {isStandalonePwa ? 'iPhone Push & App Badge' : 'iPhone Home Screen PWA & Push'}
            </h2>
          </div>
          {isStandalonePwa && (
            <span
              className="font-mono-num text-[11px]"
              style={{ color: 'var(--sage)' }}
            >
              Installed on Home Screen
            </span>
          )}
        </div>
        {!isStandalonePwa && (
          <ol
            className="list-decimal space-y-1.5 pl-5 text-xs"
            style={{ color: 'var(--text-muted)' }}
          >
            <li>Open your deployed Vercel HTTPS URL in Safari on iPhone.</li>
            <li>Tap Share and choose Add to Home Screen.</li>
            <li>Open Grounded from your Home Screen icon and enable push below.</li>
          </ol>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleEnablePush}
            className="tactile-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
            style={{ backgroundColor: 'var(--sage)', color: 'var(--sage-ink)' }}
          >
            <Bell className="h-4 w-4" />
            Enable iOS Push & Test Alert
          </button>
          {pushStatus && (
            <span className="text-xs" style={{ color: 'var(--text-main)' }}>
              {pushStatus}
            </span>
          )}
        </div>
      </section>

      {/* Apple Shortcuts */}
      <section className="surface-card rounded-2xl p-5 space-y-4">
        <h2
          className="font-display text-lg font-medium"
          style={{ color: 'var(--text-main)' }}
        >
          Apple Shortcuts Hooks
        </h2>

        <div>
          <label className="block text-xs" style={{ color: 'var(--text-muted)' }}>
            Personal API Token (matches GROUNDED_API_TOKEN)
          </label>
          <input
            value={state.progress.apiToken}
            onChange={(e) => updateDesktopSettings({ apiToken: e.target.value })}
            placeholder="Paste GROUNDED_API_TOKEN here"
            className="font-mono-num mt-1.5 w-full rounded-xl border px-3 py-2 text-xs"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--surface-inset)',
              color: 'var(--text-main)',
            }}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div
            className="rounded-xl border p-3.5 text-xs space-y-1.5"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--surface-inset)',
            }}
          >
            <div className="font-semibold" style={{ color: 'var(--sage)' }}>
              Morning Wake-Up Check-in
            </div>
            <p style={{ color: 'var(--text-muted)' }}>
              Shortcuts → Automation → Wake-Up Alarm Stopped → Open URLs:
            </p>
            <code
              className="font-mono-num block truncate rounded-lg p-2 text-[11px]"
              style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-main)' }}
            >
              {origin}/checkin?period=morning
            </code>
          </div>

          <div
            className="rounded-xl border p-3.5 text-xs space-y-1.5"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--surface-inset)',
            }}
          >
            <div className="font-semibold" style={{ color: 'var(--spark)' }}>
              Distracting App Pause
            </div>
            <p style={{ color: 'var(--text-muted)' }}>
              Shortcuts → Automation → App Opened → Open URLs:
            </p>
            <code
              className="font-mono-num block truncate rounded-lg p-2 text-[11px]"
              style={{ backgroundColor: 'var(--surface-2)', color: 'var(--text-main)' }}
            >
              {origin}/nudge?reason=distraction&app=iPhone
            </code>
          </div>
        </div>
      </section>

      {/* Scriptable Widget */}
      <section className="surface-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2
              className="font-display text-lg font-medium"
              style={{ color: 'var(--text-main)' }}
            >
              Scriptable iOS Home Screen Widget
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Paste into the free Scriptable iOS app for a live Slate & Sage widget.
            </p>
          </div>
          <button
            onClick={() => copyText('scriptable', scriptableCode)}
            className="tactile-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            style={{ backgroundColor: 'var(--blue)', color: 'var(--sage-ink)' }}
          >
            {copiedKey === 'scriptable' ? (
              <>
                <Check className="h-3.5 w-3.5" /> Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" /> Copy Script
              </>
            )}
          </button>
        </div>

        <pre
          className="font-mono-num max-h-56 overflow-auto rounded-xl border p-3 text-[11px]"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--surface-inset)',
            color: 'var(--text-main)',
          }}
        >
          {scriptableCode}
        </pre>
      </section>
      </>
      )}

      {/* Quiet Device Switcher */}
      <div
        className="flex items-center justify-center border-t pt-4 text-xs"
        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-soft)' }}
      >
        {viewOverride === 'auto' ? (
          <button
            type="button"
            onClick={() => setViewOverride(platform === 'ios' ? 'desktop' : 'ios')}
            className="underline decoration-dotted underline-offset-4 hover:opacity-80"
          >
            {platform === 'ios'
              ? 'Need Windows Desktop settings?'
              : 'Need iPhone setup, Shortcuts, or Scriptable widget?'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setViewOverride('auto')}
            className="underline decoration-dotted underline-offset-4 hover:opacity-80"
          >
            Viewing {activeView === 'ios' ? 'iPhone' : 'Windows Desktop'} settings · Back to{' '}
            {platform === 'ios' ? 'iPhone' : 'Desktop'}
          </button>
        )}
      </div>
    </div>
  );
}
