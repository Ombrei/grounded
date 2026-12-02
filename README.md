# Grounded

**Grounded** is an ADHD-first personal habit tracker built to defeat *"out of sight, out of mind"* across both **Windows PC** and **iPhone (iOS PWA + Apple Shortcuts + Scriptable)** — without streak shame, glowing cyber clutter, or overwhelming walls of checkboxes.

---

## Why Grounded?

Traditional habit trackers fail ADHD brains for three predictable reasons:
1. **Out of sight, out of mind** — if you have to remember to open an app, the habit doesn't happen.
2. **Task paralysis & overwhelm** — staring at 15 unorganized checkboxes shuts down executive function.
3. **Streak shame** — missing one day resets a 12-day streak to zero, triggering an all-or-nothing quit spiral.

Grounded replaces rigid streaks with gentle visibility, scaled low-energy wins, and compassionate momentum.

---

## Core Functionalities

### 1. ADHD Focus & Initiation Mechanics
- **"Right Now" Time-Windowed Queue**: Automatically filters habits into **Morning** (`05:00–11:59`), **Work** (`12:00–17:59`), **Evening** (`18:00+`), and **Anytime** buckets. Only what belongs to the current window is visible by default; upcoming habits stay tucked in a collapsed *"Later today"* drawer.
- **Asymmetric "Up Next" Hierarchy**: Highlights a single **Up Next** hero habit with a terracotta initiation rail so your eyes land on one clear starting point, while remaining habits sit in a quiet hairline list.
- **Scaled Completion + Low-Battery Mode**: Every habit defines three tiers (**Minimum**, **Standard**, **Bonus**). Flipping on **Low-Battery Mode** collapses every card to its tiny Minimum version (e.g., *"3 sips of water"* or *"2 min stretch"*) so low-energy days still count as real wins.
- **2-Minute "Just Start" Helper**: One-tap breathing countdown modal (`120s`) displaying the habit's **Tiny First Step** to break task paralysis.
- **Quick Brain Dump / Parking Lot**: Instant thought-capture box built into both the main cockpit and the floating Windows HUD so fleeting thoughts don't derail your focus.

### 2. Anti-Shame Momentum & Flexible Scheduling
- **14-Day Rolling Momentum + Grace Shields**: Measures rolling consistency (`Minimum = 0.8×`, `Standard = 1.0×`, `Bonus = 1.15×`) and banks **Grace Shields** every 4 wins to absorb occasional missed days without zeroing out progress.
- **Flexible Schedule Types**:
  - `daily` — every day
  - `weekdays` — specific days of the week (e.g., Mon–Fri)
  - `weekly_quota` — flexible *"X times per week"* (e.g., 3×/week whenever energy allows)
  - `interval` — every *N* days since last completion
- **Avoid & Replace Habits**: Track unwanted habits (`kind: 'avoid'`) alongside a concrete **Healthy Replacement Action**, with compassionate reflection logging (`Slipped +5 XP`) instead of punishment.

### 3. Calm Design & Dopamine Novelty Studio
- **Slate & Sage Aesthetic**: Low-glare warm charcoal (`#14181c`) with subtle paper grain, botanical sage (`#7ea88e`), dusty blue (`#7d9db8`), warm sand (`#d4c5ae`), and terracotta (`#d98a54`) reserved solely for primary initiation cues.
- **Bundled Self-Hosted Typography**: `Fraunces` (editorial display), `Plus Jakarta Sans` (calm UI copy), and `JetBrains Mono` (tabular numerals for momentum %, XP, and timers) bundled offline via `@fontsource`.
- **XP Levels & Unlockables**: Every check-in awards XP toward unlockable calm palettes (**Slate & Sage**, **Nordic Mist**, **Warm Linen** daylight paper, **Moss & Cedar**, **Harbor Blue**, **Warm Stone**) and Web Audio API synthesized sound packs (**Soft Chimes**, **Lo-Fi Mechanical**, **Warm Marimba**, **Zen Singing Bowl**, **Silent Mode**).

### 4. Windows PC Desktop Integration (`apps/desktop`)
- **Floating Translucent HUD (`/hud`)**: Always-on-top (or desktop-pinned), draggable, collapsible mini window with 1-click completion, 2-min Just Start, Low-Battery toggle, and 1-line Brain Dump.
- **System Tray & Auto-Start**: Lives quietly in the Windows notification tray with quick actions and optional *Start with Windows* toggle.
- **Morning & Evening Check-In Popups (`/checkin`)**: Automatically surfaces on screen unlock or wake once per morning/evening window to calibrate your energy level.
- **Respectful Active-Window & Idle-Return Awareness (`/nudge`)**:
  - Lightweight Win32 foreground-window sampler (persistent PowerShell P/Invoke — zero native C++ build tools required).
  - Non-focus-stealing bottom-right slide-in nudge (`showInactive()`) when drifting into configured distracting sites/apps or returning from extended idle.
  - Enforces a configurable cooldown (`25 min` default) and automatically pauses during fullscreen apps/games and video calls (`Zoom`, `Teams`, `Google Meet`, `Webex`).

### 5. iPhone Integration (`apps/web`)
- **Installable iOS Home Screen PWA**: Includes `manifest.json`, Service Worker (`sw.js`), Web Push notifications, and Home Screen app badge count (`navigator.setAppBadge`).
- **Apple Shortcuts Hooks**: Ready-to-use endpoints and automation recipes in `/integrations` (triggering Morning Check-in when your alarm stops, or Drift Nudge when opening distracting apps).
- **Scriptable Home/Lock Screen Widget**: Built-in Scriptable JS generator in `/integrations` wired to `/api/widget` for a live Slate & Sage widget without needing a Mac or paid Apple Developer account.

### 6. Dual-Mode Storage (Instant Local + Optional Cloud Sync)
- **Local Mode (Zero Config)**: Works immediately out of the box using `localStorage` + `BroadcastChannel` for instant sync across browser tabs and the Electron HUD.
- **Cloud Mode (Supabase + Vercel)**: Add `.env.local` keys to activate Supabase Postgres + Realtime sync across PC & iOS and scheduled Web Push via Vercel Cron.

---

## Monorepo Structure

```text
grounded/
├── packages/shared/          # Domain types, schedules, anti-shame momentum, rewards, unit tests
├── apps/web/                 # Next.js 15 App Router PWA, UI pages, & Shortcuts/Widget/Push APIs
├── apps/desktop/             # Electron Windows HUD, System Tray, & Win32 awareness monitor
├── supabase/migrations/      # Postgres schema + RLS policies + Realtime setup
└── scripts/                  # Zero-dependency PNG icon generator
```

---

## API Reference (`apps/web/src/app/api`)

All personal automation endpoints accept `?token=<GROUNDED_API_TOKEN>` or `Authorization: Bearer <GROUNDED_API_TOKEN>` when `GROUNDED_API_TOKEN` is set.

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Server health check & active storage/push mode |
| `/api/widget` | `GET` | Compact JSON payload for the iOS Scriptable widget |
| `/api/shortcuts/checkin` | `GET` | Human-readable Right Now briefing + JSON for Apple Shortcuts |
| `/api/shortcuts/complete` | `POST` | Log a habit completion (`{ habitId, level }`) |
| `/api/shortcuts/braindump` | `POST` | Append an item to Brain Dump (`{ text }`) |
| `/api/push/subscribe` | `POST` | Save browser/iOS Web Push subscription |
| `/api/push/test` | `POST` | Send a test Web Push alert |
| `/api/cron/nudges` | `GET` | Scheduled Web Push dispatcher (protected by `CRON_SECRET`) |

---

## Quickstart (Local Mode)

No Supabase or API keys are required to run Grounded locally:

```bash
npm install
npm run generate:icons
npm run dev
```

> **Windows PowerShell tip**: If your system restricts `.ps1` script execution, use `npm.cmd` (e.g., `npm.cmd install`, `npm.cmd run dev`).

This starts the Next.js app at `http://localhost:3000` and launches the Electron Windows floating HUD + System Tray.

---

## Cloud Sync & iOS Web Push Setup (Free Supabase + Vercel)

1. **Supabase**: Create a free project at [supabase.com](https://supabase.com) and run [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) in the SQL Editor.
2. **Generate VAPID keys** for Web Push:
   ```bash
   npx web-push generate-vapid-keys
   ```
3. **Environment variables**: Copy `.env.example` to `apps/web/.env.local` (and add the same variables in Vercel Project Settings):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
   - `VAPID_PRIVATE_KEY`
   - `VAPID_SUBJECT` (`mailto:you@example.com`)
   - `GROUNDED_API_TOKEN`
   - `CRON_SECRET`
4. **Deploy to Vercel**: Point Vercel at the repo with Root Directory `apps/web` (or run `cd ../.. && npm run build -w packages/shared && npm run build -w apps/web` as the build command).
5. **Connect Windows Desktop to Vercel**: Set `GROUNDED_WEB_URL=https://your-app.vercel.app` or update `webAppUrl` in `%APPDATA%\grounded\grounded-desktop.json`.

---

## iPhone Setup (PWA, Shortcuts & Scriptable)

1. **Install PWA**: Open your Vercel HTTPS URL in **Safari on iPhone** → tap **Share** → **Add to Home Screen**.
2. **Enable Push**: Launch Grounded from your Home Screen icon → open **iOS & PC** (`/integrations`) → tap **Enable iOS Push & Test Alert**.
3. **Apple Shortcuts & Scriptable**: Copy the ready-made Shortcuts automations and auto-generated Scriptable widget code directly from `/integrations`.

---

## Scripts & Testing

```bash
npm test            # Run @grounded/shared unit tests (node:test)
npm run typecheck   # Typecheck shared, web, and desktop workspaces
npm run build       # Build shared, Next.js production bundle, and Electron TypeScript
```
