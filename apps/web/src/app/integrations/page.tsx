'use client';

import React, { useEffect, useState } from 'react';
import { Bell, Check, Copy, Monitor, Plus, Smartphone, Trash2 } from 'lucide-react';
import { DistractionRule } from '@grounded/shared';
import { getDesktopBridge } from '@/lib/desktopBridge';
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
  const { state, storageMode, updateDesktopSettings } = useGrounded();
  const [origin, setOrigin] = useState('https://your-grounded-app.vercel.app');
  const [pushStatus, setPushStatus] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [newRuleLabel, setNewRuleLabel] = useState('');
  const [newRuleMatch, setNewRuleMatch] = useState('');
  const bridge = getDesktopBridge();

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
          Always In Sight · {storageMode === 'supabase' ? 'Cloud Sync Active' : 'Local Mode'}
        </div>
        <h1
          className="font-display mt-1 text-3xl font-medium"
          style={{ color: 'var(--text-main)' }}
        >
          iPhone & Windows Integration
        </h1>
      </div>

      {/* Windows PC Awareness & Distraction Rules */}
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

      {/* iOS PWA + Push Notifications */}
      <section className="surface-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Smartphone className="h-4 w-4" style={{ color: 'var(--sage)' }} />
          <h2
            className="font-display text-lg font-medium"
            style={{ color: 'var(--text-main)' }}
          >
            iPhone Home Screen PWA & Push
          </h2>
        </div>
        <ol
          className="list-decimal space-y-1.5 pl-5 text-xs"
          style={{ color: 'var(--text-muted)' }}
        >
          <li>Open your deployed Vercel HTTPS URL in Safari on iPhone.</li>
          <li>Tap Share and choose Add to Home Screen.</li>
          <li>Open Grounded from your Home Screen icon and enable push below.</li>
        </ol>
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
    </div>
  );
}
