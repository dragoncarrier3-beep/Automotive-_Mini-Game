# Automotive Game Center — Bid Demo

Interactive demo of a Persian-first (RTL) automotive mini-game platform, built as a **bid demonstration**.
It runs on **sample data stored in the browser**. It is not a delivered production system.

- **App:** `/` (Persian RTL; English via the yellow *Demo* pill)
- **Client Review (English):** `/review` — overview, acceptance matrix, 5-min script, checklist + live API checks, roles, architecture, milestones, handoff, verification, Markdown/PDF export

## What's inside

| Area | Status |
|---|---|
| Guess the Car, Guess the Logo, F1 Reaction (Phase 1) | Playable |
| Gear Shift, Automotive Quiz (Phase 2 previews) | Playable |
| Guess the Engine Sound | Engine ready; activates when an admin uploads audio |
| Game Center, guest mode, sign-up/login, profile, badges, daily challenge | Working (browser storage) |
| Leaderboards per game + overall, day/week/all-time | Working (browser storage) |
| Admin: questions, image/audio upload, categories, CSV import, players, moderation, performance | Working (browser storage) |
| Score plausibility checks | Real API routes: `/api/session`, `/api/score`, `/api/health` |
| PWA | Manifest, icons, service worker (production build only) |

**Simulated:** accounts (salted SHA-256 in localStorage, demo only), all persistence (localStorage). No email/SMS/payments.

## Run locally

```bash
npm ci
npm run dev        # http://localhost:3000
npm run build && npm start   # production mode (enables the service worker)
npm run lint
```

## Deploy to Vercel

1. Push this folder to a Git repository and import it in Vercel (framework preset: Next.js; no build settings to change).
2. Optional but recommended: add an environment variable `SCORE_SIGNING_SECRET` (see `.env.example`).
3. Deploy. Then open `/review` → **Run live checks** to confirm the API checks pass on the deployment.

Or with the CLI: `npx vercel` (preview) / `npx vercel --prod`.

## Demo controls

The yellow **"Interactive demo • Sample data"** pill opens: switch account (guest / sample player `arman` / content admin `sara_admin`),
language and digits, presentation mode, link to Client Review, and **Reset demo data** (asks for confirmation; normal refreshes never reset).

## Structure

```
src/app/            routes: / play/[game] leaderboard profile login challenge admin review api/*
src/components/     AppShell, UI kit, games/ (ChoiceGame, ReactionGame, GearShiftGame), admin/
src/lib/            store (demo data layer), seed, games (scoring/boards/badges), gearPhysics,
                    i18n (fa/en), review content + Markdown export, server/scoreCheck
src/fonts/          self-hosted Vazirmatn + Chakra Petch (SIL OFL 1.1)
public/sw.js        service worker
```

## Licences

Next.js, React, Tailwind CSS, server-only — MIT. Vazirmatn, Chakra Petch — SIL OFL 1.1.
Car and logo artwork are original simplified drawings for the demo; brand emblems and car designs are trademarks of their owners — production must use licensed assets.
