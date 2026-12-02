'use client';

import React, { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  Copy,
  Monitor,
  Plus,
  Smartphone,
  Sparkles,
  Trash2,
} from 'lucide-react';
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
        setPushStatus('Push is only supported in installed iOS Home Screen PWA (iOS 16.4+) or modern desktop browsers.');
        return;
      }
      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidKey) {
        setPushStatus('Add NEXT_PUBLIC_VAPID_PUBLIC_KEY to .env.local / Vercel to activate Web Push.');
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
      <div>
        <h1 className="text-2xl font-bold text-white">iOS & Windows PC Integration</h1>
        <p className="text-xs text-slate-400">
          Mode: <strong className="text-teal-300">{storageMode === 'supabase' ? 'Cloud Sync Active' : 'Local Mode (Zero-Key Quickstart)'}</strong>
        </p>
      </div>

      {/* Windows PC Awareness & Distraction Rules */}
      <section className="glass-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Monitor className="h-5 w-5 text-indigo-300" />
            <h2 className="text-base font-semibold text-white">
              Windows PC HUD & Smart Nudge Rules
            </h2>
          </div>
          {bridge && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => bridge.triggerTestCheckin('morning')}
                className="tactile-btn rounded-xl bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/15"
              >
                Test Check-In Popup
              </button>
              <button
                onClick={() => bridge.triggerTestNudge('distraction', 'YouTube')}
                className="tactile-btn rounded-xl bg-indigo-500/80 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-400"
              >
                Test Gentle Nudge
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
            <label className="block text-xs text-slate-300">
              Nudge Cooldown (minutes between reminders)
            </label>
            <input
              type="number"
              min={5}
              max={180}
              value={state.progress.cooldownMinutes}
              onChange={(e) =>
                updateDesktopSettings({ cooldownMinutes: Number(e.target.value) || 25 })
              }
              className="mt-1.5 w-28 rounded-xl border border-white/15 bg-black/40 px-3 py-1.5 text-sm text-white"
            />
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
            <label className="block text-xs text-slate-300">
              Idle Return Nudge After (minutes away from keyboard)
            </label>
            <input
              type="number"
              min={2}
              max={120}
              value={state.progress.idleReturnMinutes}
              onChange={(e) =>
                updateDesktopSettings({ idleReturnMinutes: Number(e.target.value) || 10 })
              }
              className="mt-1.5 w-28 rounded-xl border border-white/15 bg-black/40 px-3 py-1.5 text-sm text-white"
            />
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
            Watched Distracting Apps / Browser Tab Titles (auto-paused in fullscreen & calls)
          </h3>
          <div className="flex flex-wrap gap-2">
            {state.progress.distractionRules.map((rule) => (
              <div
                key={rule.id}
                className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs ${
                  rule.enabled
                    ? 'border-indigo-400/40 bg-indigo-500/15 text-indigo-100'
                    : 'border-white/10 bg-white/5 text-slate-400'
                }`}
              >
                <button onClick={() => toggleRule(rule.id)} className="font-medium">
                  {rule.label} <span className="opacity-60">({rule.match})</span>
                </button>
                <button
                  onClick={() => removeRule(rule.id)}
                  className="text-slate-400 hover:text-rose-300"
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
              className="rounded-xl border border-white/15 bg-black/30 px-3 py-1.5 text-xs text-white"
            />
            <input
              value={newRuleMatch}
              onChange={(e) => setNewRuleMatch(e.target.value)}
              placeholder="Match keyword (e.g., discord)"
              className="rounded-xl border border-white/15 bg-black/30 px-3 py-1.5 text-xs text-white"
            />
            <button
              type="submit"
              className="tactile-btn inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
            >
              <Plus className="h-3.5 w-3.5" /> Add Watch Rule
            </button>
          </form>
        </div>
      </section>

      {/* iOS PWA + Push Notifications */}
      <section className="glass-card rounded-3xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Smartphone className="h-5 w-5 text-teal-300" />
          <h2 className="text-base font-semibold text-white">
            iPhone PWA + Home Screen Push & Badge
          </h2>
        </div>
        <ol className="list-decimal space-y-1.5 pl-5 text-xs text-slate-300">
          <li>Open your deployed Vercel HTTPS URL in <strong>Safari on iPhone</strong>.</li>
          <li>Tap the <strong>Share</strong> icon and choose <strong>Add to Home Screen</strong>.</li>
          <li>Open Grounded from your Home Screen icon, come back here, and tap Enable Push below.</li>
        </ol>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleEnablePush}
            className="tactile-btn inline-flex items-center gap-2 rounded-2xl bg-teal-500/90 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-teal-400"
          >
            <Bell className="h-4 w-4" />
            Enable iOS Push & Test Alert
          </button>
          {pushStatus && <span className="text-xs text-slate-200">{pushStatus}</span>}
        </div>
      </section>

      {/* Personal API Token & Apple Shortcuts */}
      <section className="glass-card rounded-3xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-amber-300" />
          <h2 className="text-base font-semibold text-white">
            Apple Shortcuts Automation Hooks
          </h2>
        </div>

        <div>
          <label className="block text-xs text-slate-300">
            Personal API Token (matches GROUNDED_API_TOKEN in Vercel/env)
          </label>
          <input
            value={state.progress.apiToken}
            onChange={(e) => updateDesktopSettings({ apiToken: e.target.value })}
            placeholder="Paste your GROUNDED_API_TOKEN here for copy-ready snippets"
            className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-xs text-white"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5 text-xs space-y-1.5">
            <div className="font-semibold text-teal-300">Recipe 1: Morning Wake-Up Check-in</div>
            <p className="text-slate-300">
              iOS Shortcuts → Automation → <strong>When Wake-Up Alarm is Stopped</strong> → Action:{' '}
              <strong>Open URLs</strong>:
            </p>
            <code className="block truncate rounded-lg bg-black/50 p-2 text-[11px] text-indigo-200">
              {origin}/checkin?period=morning
            </code>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5 text-xs space-y-1.5">
            <div className="font-semibold text-amber-300">Recipe 2: Distracting App Pause</div>
            <p className="text-slate-300">
              iOS Shortcuts → Automation → <strong>When TikTok / Instagram / YouTube is Opened</strong>{' '}
              → <strong>Open URLs</strong>:
            </p>
            <code className="block truncate rounded-lg bg-black/50 p-2 text-[11px] text-indigo-200">
              {origin}/nudge?reason=distraction&app=iPhone
            </code>
          </div>
        </div>
      </section>

      {/* Scriptable Home Screen / Lock Screen Widget */}
      <section className="glass-card rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-white">
              iPhone Home / Lock Screen Widget (via Scriptable)
            </h2>
            <p className="text-xs text-slate-400">
              Copy this script into the free Scriptable iOS app to pin live Grounded habits right on your Home Screen.
            </p>
          </div>
          <button
            onClick={() => copyText('scriptable', scriptableCode)}
            className="tactile-btn inline-flex items-center gap-1.5 rounded-xl bg-indigo-500/85 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-400"
          >
            {copiedKey === 'scriptable' ? (
              <>
                <Check className="h-3.5 w-3.5" /> Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" /> Copy Script
              </>
            )}
          </button>
        </div>

        <pre className="max-h-56 overflow-auto rounded-2xl border border-white/10 bg-black/50 p-3 text-[11px] text-slate-200">
          {scriptableCode}
        </pre>
      </section>
    </div>
  );
}
