# Grounded

**Grounded** is an ADHD-first habit tracker built to beat *"out of sight, out of mind"* across both **Windows PC** and **iPhone (iOS PWA + Apple Shortcuts + Scriptable)**.

## Key ADHD-Supporting Features
- **Right Now Focus View**: Groups habits into Morning, Work, Evening, and Anytime buckets so you never stare at an overwhelming wall of tasks.
- **Scaled Completion & Low-Battery Mode**: Every habit has a tiny **Minimum**, **Standard**, and **Bonus** tier. Flip on Low-Battery Mode to collapse everything to tiny 1-minute wins.
- **Anti-Shame Momentum & Grace Shields**: Uses a 14-day rolling consistency score + banked Grace Shields instead of streaks that reset to zero after one missed day.
- **2-Minute "Just Start" Helper**: One-tap countdown timer with a tiny first-step prompt to break task paralysis.
- **Quick Brain Dump / Parking Lot**: Capture distracting thoughts straight from the floating Windows HUD or main cockpit.
- **Dopamine & Novelty Studio**: Tactile micro-animations, Web Audio API synthesized sound packs, and XP levels that unlock fresh HUD & app color themes.
- **Windows Desktop Integration (`apps/desktop`)**:
  - Always-on-top translucent floating HUD (`/hud`) + Windows System Tray
  - Morning/Evening Check-in popup (`/checkin`) on PC wake/unlock
  - Smart active-window & idle-return awareness (`/nudge`) with 25-minute cooldown and automatic pause during fullscreen apps/video calls
- **iOS Integration (`apps/web`)**:
  - Installable Home Screen PWA with Web Push & Home Screen badge count
  - Apple Shortcuts recipes & endpoints (`/api/shortcuts/*`)
  - Scriptable Home/Lock Screen widget feed (`/api/widget`)

---

## 1. Local Quickstart (Zero Cloud Keys Needed)

Grounded starts immediately in **Local Mode** using `localStorage` + `BroadcastChannel` sync between the main window and the floating Windows HUD:

```bash
npm install
npm run generate:icons
npm run dev
```

This starts Next.js at `http://localhost:3000` and launches the Electron Windows floating HUD + Tray app.

---

## 2. Pushing to GitHub

```bash
git add .
git commit -m "Initial commit: Grounded ADHD habit tracker"
git branch -M main
git remote add origin https://github.com/<your-username>/grounded.git
git push -u origin main
```

---

## 3. Cloud Sync & iOS Web Push Setup (Free Supabase + Vercel)

1. **Create a free Supabase project** at [supabase.com](https://supabase.com) and run `supabase/migrations/001_initial_schema.sql` in the SQL Editor.
2. **Generate VAPID keys** for iOS Web Push:
   ```bash
   npx web-push generate-vapid-keys
   ```
3. **Copy `.env.example` to `apps/web/.env.local`** (and add the same variables in Vercel Project Settings):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
   - `VAPID_PRIVATE_KEY`
   - `VAPID_SUBJECT` (`mailto:you@example.com`)
   - `GROUNDED_API_TOKEN` (any random secret string)
   - `CRON_SECRET` (any random secret string)
4. **Deploy `apps/web` to Vercel** (set Root Directory to `apps/web` or use monorepo settings with build command `cd ../.. && npm run build -w packages/shared && npm run build -w apps/web`).
5. Point the Windows desktop app to your deployed URL by setting `GROUNDED_WEB_URL=https://your-app.vercel.app` (or updating `webAppUrl` in `%APPDATA%\grounded\grounded-desktop.json`).

---

## 4. iPhone Home Screen PWA, Shortcuts & Scriptable

1. **Install PWA**: Open your Vercel HTTPS URL in **Safari on iPhone** → tap **Share** → **Add to Home Screen**.
2. **Enable Push**: Open Grounded from your Home Screen icon → go to **iOS & PC** (`/integrations`) → tap **Enable iOS Push & Test Alert**.
3. **Apple Shortcuts**: Follow the two copy-ready recipes in `/integrations` to open `/checkin?period=morning` when your alarm stops, and `/nudge?reason=distraction&app=iPhone` when opening distracting apps.
4. **Scriptable Widget**: Install the free **Scriptable** app on iOS and paste the auto-generated script from `/integrations` to show your live Right Now habits & Momentum % on your Home Screen.
