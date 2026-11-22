/**
 * Client Review content — single source for the on-screen pages and the Markdown exports.
 * Statuses are deliberately conservative. Nothing here claims production delivery.
 */

export type Status = "Working in demo" | "Working in demo (server API)" | "Simulated" | "Phase 2 preview" | "Requires production setup" | "Not yet verified";

export const STATUS_STYLE: Record<Status, string> = {
  "Working in demo": "border-green-500/40 text-green-300",
  "Working in demo (server API)": "border-sky-400/40 text-sky-300",
  Simulated: "border-yellow-400/50 text-yellow-200",
  "Phase 2 preview": "border-purple-400/40 text-purple-300",
  "Requires production setup": "border-orange-400/40 text-orange-300",
  "Not yet verified": "border-gray-500/50 text-gray-300",
};

export const OVERVIEW = {
  problem:
    "Persian-speaking car enthusiasts have no dedicated, mobile-first place to test automotive knowledge and skill, compete with friends and climb leaderboards. The platform must run well on typical Iranian connections, avoid region-restricted services, support Persian RTL properly, and let a non-technical team add hundreds of questions without a developer.",
  scope: [
    "Phase 1 MVP: Guess the Car, Guess the Logo, F1 Reaction Challenge",
    "Game Center homepage, guest mode, registration/login, profiles",
    "Shared points, per-game and overall leaderboards (daily / weekly / all-time)",
    "Admin dashboard: questions, images, logos, audio, categories, publishing, players, moderation, performance",
    "Persian RTL interface with English names rendered correctly, PWA, basic anti-cheat",
  ],
  demonstrates: [
    "All three Phase 1 games are fully playable on phone and desktop, with difficulty levels, timers, hints, streaks and results",
    "Two Phase 2 games (Gear Shift, Automotive Quiz) playable as previews; Engine Sound engine ready and waiting for licensed audio",
    "A working admin CMS: create/edit/publish questions, upload images/audio, CSV bulk import, categories, player suspension, leaderboard moderation",
    "Server-side score plausibility checks running as real API routes (signed round tokens)",
    "Full Persian RTL UI with an English toggle, optional Persian numerals, self-hosted Persian font",
    "Installable PWA with an offline-capable shell",
  ],
  notProduction: [
    "Data lives in this browser (localStorage), not PostgreSQL — each visitor sees their own copy",
    "Accounts are simulated in the browser; production uses server-side authentication",
    "Car and logo artwork are simplified demo drawings; production uses client-licensed images",
    "No real email/SMS, payment, or multiplayer integrations",
    "Repository, hosting, database and domain under the client's ownership are not set up yet",
  ],
};

export type MatrixRow = { req: string; where: string; verify: string; status: Status };

export const MATRIX: MatrixRow[] = [
  { req: "Guess the Car (4 options, levels, timer, hints, progressive reveal/zoom, score)", where: "/play/car", verify: "Play Medium (tile reveal) and Hard (zoom-out). Use 50/50 and Hint. Finish 10 questions.", status: "Working in demo" },
  { req: "Guess the Logo (easy/medium/hard, timed, progressive difficulty)", where: "/play/logo", verify: "Easy = colour, Medium = monochrome, Hard = monochrome + cropped. Questions get harder within a round.", status: "Working in demo" },
  { req: "F1 Reaction (5 lights, random delay, ms, false starts, personal best)", where: "/play/reaction", verify: "Tap to start; tap before lights out → Jump start. Tap after → ms result, PB, session best/avg.", status: "Working in demo" },
  { req: "Game Center homepage (games, categories, featured/daily, recent, new)", where: "/", verify: "Filter Knowledge/Skill; open daily challenge; play a game and see it under Recently played.", status: "Working in demo" },
  { req: "Guest mode", where: "Default session", verify: "Play without an account; then Sign up — guest scores move to the new account.", status: "Working in demo" },
  { req: "Registration & login, username, profile picture", where: "/login, /profile", verify: "Create an account, log out, log back in; change name and avatar (preset or upload).", status: "Simulated" },
  { req: "User stats, game history, personal bests, badges", where: "/profile", verify: "Stats, 10 badges, history with verification status update after each game.", status: "Working in demo" },
  { req: "Leaderboards: per game + overall, daily/weekly/all-time", where: "/leaderboard", verify: "Switch game and period; your row is highlighted; guests are excluded.", status: "Working in demo" },
  { req: "Basic anti-cheat / server score validation", where: "/api/session, /api/score", verify: "Client Review → Live checks: valid score accepted, tampered score rejected.", status: "Working in demo (server API)" },
  { req: "Shareable results & challenge-a-friend links", where: "Results screen, /challenge", verify: "Copy challenge link, open it in another tab, accept — target shown during play.", status: "Working in demo" },
  { req: "Admin: add/edit questions, upload images/audio, manage logos, correct answers, difficulty, categories, publish/unpublish", where: "/admin → Questions & media, Categories", verify: "Create a question with an uploaded image, publish it, see it in the game.", status: "Working in demo" },
  { req: "Admin: bulk content (hundreds of questions without code changes)", where: "/admin → Bulk import", verify: "Load sample CSV → Validate → Import. Errors are reported per row.", status: "Working in demo" },
  { req: "Admin: user statistics, game performance, leaderboard management, basic user admin", where: "/admin → Overview, Players, Leaderboards, Performance", verify: "Suspend a sample player (disappears from boards); remove/restore a score.", status: "Working in demo" },
  { req: "Content stored in a database (not hard-coded)", where: "Demo data layer", verify: "Content is editable at runtime, but stored in the browser. PostgreSQL schema is proposed in Architecture.", status: "Requires production setup" },
  { req: "Persian RTL, English names inside Persian text, Persian numerals, multilingual-ready", where: "Whole app; Demo controls → Language", verify: "Switch FA/EN and ۱۲۳/123; brand names render LTR under Persian labels.", status: "Working in demo" },
  { req: "Mobile-first, portrait-optimised, desktop compatible", where: "Whole app", verify: "Checked in desktop and phone-sized viewports during development.", status: "Working in demo" },
  { req: "Physical iOS / Android device testing", where: "—", verify: "To be done on real devices and Iranian mobile networks.", status: "Not yet verified" },
  { req: "PWA (installable, HTTPS, offline shell)", where: "manifest.webmanifest, /sw.js", verify: "Install from the browser menu on a deployed HTTPS URL; reload while offline.", status: "Working in demo" },
  { req: "Gear Shift Challenge (Phase 2)", where: "/play/gearshift", verify: "Canvas tachometer, shift window by level, limiter, 402 m time, score.", status: "Phase 2 preview" },
  { req: "Automotive Quiz with daily challenge (Phase 2)", where: "/play/quiz", verify: "Categories via admin; daily challenge rotates between quiz/logo/car.", status: "Phase 2 preview" },
  { req: "Guess the Engine Sound (Phase 2)", where: "/play/engine", verify: "Upload an audio clip as a question in admin and publish — the game activates.", status: "Phase 2 preview" },
  { req: "Git repository under client ownership", where: "—", verify: "Client creates the GitHub organisation; developer is added as collaborator.", status: "Requires production setup" },
  { req: "Client-controlled hosting, database, staging", where: "—", verify: "Client-owned accounts and environment variables; staging URL from week one.", status: "Requires production setup" },
];

export const SCRIPT: { time: string; title: string; steps: string[] }[] = [
  {
    time: "0:00–0:30",
    title: "Scope and demo mode",
    steps: [
      "Open the home page. Point out the yellow “Interactive demo • Sample data” pill: everything is stored in this browser.",
      "One sentence on scope: three Phase 1 games, game center, accounts, leaderboards, admin CMS, Persian RTL, PWA.",
    ],
  },
  {
    time: "0:30–1:30",
    title: "F1 Reaction and Guess the Logo",
    steps: [
      "Open F1 Reaction. Do one jump start on purpose (tap during the lights) to show false-start detection.",
      "Do a clean run: show the millisecond result, personal best and the “Server-checked ✓” badge.",
      "Open Guess the Logo on Hard: monochrome, cropped emblems, 8-second timer. Answer two or three.",
    ],
  },
  {
    time: "1:30–2:30",
    title: "Guess the Car, results and sharing",
    steps: [
      "Guess the Car on Medium: tiles reveal over time; use the Hint button (shows a clue, costs 30%).",
      "Finish the round: score, accuracy, best streak, new badges. Tap “Challenge a friend” and open the copied link.",
    ],
  },
  {
    time: "2:30–3:30",
    title: "Accounts and leaderboards",
    steps: [
      "Sign up from the results banner — guest progress moves to the new account.",
      "Leaderboard: switch Today / This week / All-time and between games. Your row is highlighted.",
      "Profile: stats, badges, history with verification status; change avatar.",
    ],
  },
  {
    time: "3:30–4:30",
    title: "Admin dashboard",
    steps: [
      "Demo controls → Content admin. Overview shows content, players, plays today and unverified scores.",
      "Questions & media: create a logo question with an uploaded image, publish it. Bulk import: load sample → validate → import.",
      "Players: suspend a sample player and show they vanish from the leaderboard.",
    ],
  },
  {
    time: "4:30–5:00",
    title: "Phase 2 preview and handoff",
    steps: [
      "Show Gear Shift (tachometer, shift lights, limiter) as a Phase 2 preview.",
      "Close in Client Review: acceptance matrix, architecture (demo vs production) and the ownership plan.",
    ],
  },
];

export const NARRATIVE =
  "“Sara, the content admin, adds a new Logo question with a licensed image and publishes it. Arman, a player in Tehran, opens the PWA on his phone during a break, gets 193 ms on the F1 lights, sends his friend a challenge link, and climbs into today’s top three. Sara sees the play on the admin overview and removes a suspicious score from the board.” (Names and scores are fictional sample data.)";

export const CHECKLIST: { id: string; text: string }[] = [
  { id: "c1", text: "Home page loads in Persian RTL with the demo indicator visible" },
  { id: "c2", text: "F1 Reaction: jump start detected; clean run shows ms and personal best" },
  { id: "c3", text: "Guess the Logo: Easy/Medium/Hard visual difference is clear" },
  { id: "c4", text: "Guess the Car: progressive reveal, hint and 50/50 work; results screen shows score" },
  { id: "c5", text: "A finished game shows a server-check badge" },
  { id: "c6", text: "Challenge link opens and shows the target score" },
  { id: "c7", text: "Sign up as a new user; guest progress carried over" },
  { id: "c8", text: "Leaderboard switches game and period; my row highlighted" },
  { id: "c9", text: "Admin: create and publish a question with an uploaded image; it appears in the game" },
  { id: "c10", text: "Admin: CSV sample import validates and imports" },
  { id: "c11", text: "Admin: suspended player disappears from the leaderboard" },
  { id: "c12", text: "Switch to English and Latin digits, then back to Persian" },
  { id: "c13", text: "Layout checked on a phone" },
  { id: "c14", text: "Installed as a PWA from a phone browser" },
];

export const ROLES: { cap: string; guest: boolean | string; player: boolean | string; admin: boolean | string }[] = [
  { cap: "Play all games", guest: true, player: true, admin: true },
  { cap: "Personal stats, history, badges", guest: "This device", player: true, admin: true },
  { cap: "Share results / challenge links", guest: true, player: true, admin: true },
  { cap: "Appear on public leaderboards", guest: false, player: true, admin: true },
  { cap: "Edit display name and avatar", guest: false, player: true, admin: true },
  { cap: "Open admin dashboard", guest: false, player: false, admin: true },
  { cap: "Create / edit / publish / delete questions and media", guest: false, player: false, admin: true },
  { cap: "Manage categories, bulk import", guest: false, player: false, admin: true },
  { cap: "Suspend / restore players", guest: false, player: false, admin: "Not self or other admins" },
  { cap: "Remove / restore leaderboard entries", guest: false, player: false, admin: true },
];

export const ARCH_DEMO: [string, string][] = [
  ["Frontend", "Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4. Pages render in the browser after load."],
  ["Games", "React + HTML5 Canvas 2D + Web Audio. No game engine dependency (Phaser/Pixi not needed for these 2D games — smaller download)."],
  ["Persistence", "Browser localStorage (key agc:db:v3; uploaded media under agc:media:*). Synced across tabs. Not a database."],
  ["Authentication", "Simulated in the browser: salted SHA-256 password hashes in localStorage. Not secure; for demonstration only."],
  ["Server", "Next.js route handlers: POST /api/session (HMAC-signed round token), POST /api/score (plausibility checks), GET /api/health. Stateless; best-effort in-memory rate limit."],
  ["Roles", "Guest / player / admin checks in the UI and in the shared data-layer actions. Production must enforce them on the server."],
  ["PWA", "Web manifest, hand-written service worker (static cache-first, pages network-first, API never cached), self-hosted fonts."],
  ["Localization", "fa/en dictionary, RTL/LTR switch on <html>, Intl number/date formatting (Persian calendar and digits), LTR isolation for brand names."],
];

export const ARCH_PROD: [string, string][] = [
  ["Frontend", "Same Next.js codebase and game components (reused as-is)."],
  ["API", "Node.js REST API (Next.js route handlers or a separate Fastify/NestJS service), validated with zod, versioned under /api/v1."],
  ["Database", "PostgreSQL with migrations (Prisma or Drizzle). Tables: users, sessions, categories, questions, question_options, media, plays, daily_challenges, user_achievements, admin_audit_log."],
  ["Auth", "Username/email (or phone OTP via an Iranian SMS provider — client decision) + Argon2id password hashes, httpOnly secure session cookies, server-side role checks on every admin route."],
  ["Media", "S3-compatible object storage + CDN (an Iran-reachable provider is recommended). Images resized to WebP/AVIF, audio to AAC/Opus at upload."],
  ["Anti-cheat", "Single-use round tokens stored in DB; questions served one at a time with answers checked on the server; reaction/gear-shift plausibility checks; per-account + per-IP rate limits (Redis)."],
  ["Leaderboards", "Indexed queries / materialised views for daily-weekly-all-time; Redis sorted sets if traffic requires."],
  ["Hosting", "Client-owned accounts. Docker image deployable to Vercel or an Iran-based VPS/cloud. Reachability from Iranian networks must be tested before choosing."],
  ["Scaling", "Stateless app servers scale horizontally behind a load balancer/CDN; PostgreSQL connection pooling and read replicas; Redis for hot leaderboards and rate limits; static assets and media on CDN."],
];

export const DATA_MODEL = `Category 1 ── * Question (game, difficulty, fa/en prompt, 4 fa/en options, correct index, hint, media, published)
Question * ── 0..1 Media (built-in demo art | uploaded image | uploaded audio)
User 1 ── * Play (game, level, points, metric, detail, verification, daily date, hidden)
User achievements = derived from Plays (no separate store in the demo)
Leaderboards = best metric per user per game in period; overall = sum of points`;

export const MILESTONES: { name: string; deliver: string[]; accept: string }[] = [
  { name: "M1 — Foundation", deliver: ["Repository in the client's GitHub org, CI, client-owned staging", "PostgreSQL schema + migrations", "Guest mode, registration/login, profiles", "RTL design system, PWA shell"], accept: "Client can sign up/log in on staging; migrations run from a clean database." },
  { name: "M2 — Content system", deliver: ["Admin dashboard: questions, media, logos, categories, publishing", "CSV bulk import", "Object storage for images/audio"], accept: "Client team adds and publishes content without developer help." },
  { name: "M3 — Phase 1 games", deliver: ["Guess the Car, Guess the Logo, F1 Reaction", "Shared results, sharing and challenge links"], accept: "All three games playable on staging from mobile and desktop." },
  { name: "M4 — Leaderboards & anti-cheat", deliver: ["Server-side scoring and round tokens", "Daily/weekly/all-time + overall boards", "Moderation, rate limiting"], accept: "Tampered submissions are rejected; boards match database records." },
  { name: "M5 — Hardening & handover", deliver: ["Performance on Iranian mobile networks", "Device testing", "Deployment + technical documentation, licence list", "Agreed bug-fix period"], accept: "Production deployment on client accounts; documentation accepted." },
];

export const PHASE2 = ["Guess the Engine Sound (with audio pipeline)", "Gear Shift Challenge (from this preview)", "Automotive Quiz with categories and daily challenges", "Advanced scoring and achievements", "Social challenges"];

export const HANDOFF = [
  "Client creates the GitHub organisation and repository; developer is invited as a collaborator (no developer-owned repos)",
  "Client creates hosting, database, object storage, domain/DNS and email/SMS accounts; developer receives scoped access",
  "Environment variables documented in .env.example (DATABASE_URL, SCORE_SIGNING_SECRET, AUTH_SECRET, STORAGE_*), stored only in the client's secret manager",
  "Database migrations committed and run through CI; seed script for demo content only",
  "Staging environment on client accounts available from week one",
  "Automated daily database backups with a tested restore",
  "README, deployment guide, architecture notes, admin user guide",
  "Third-party library and font licence list; asset licence register for images/audio",
  "Work-for-hire / IP assignment and confidentiality terms in the contract (to be confirmed by the client — not verified here)",
];

export const DECISIONS = [
  "Login method: username+password, email, or phone OTP (which SMS provider?)",
  "Hosting region: international (e.g. Vercel) vs Iran-based cloud — affects reachability and payment options",
  "Source and licensing of car photos, logos and engine audio",
  "Leaderboard reset times (Tehran midnight?) and tie-break rules",
  "Whether guests may appear on leaderboards with a nickname",
  "Content moderation roles (one admin role, or editor + admin?)",
];

export const EXCLUDED = ["Real-time multiplayer", "Premium memberships, payments, virtual credits", "Tournaments", "Native iOS/Android apps", "Integration with the engine sound simulator"];

export const LICENSES: [string, string][] = [
  ["Next.js, React, React DOM", "MIT"],
  ["Tailwind CSS", "MIT"],
  ["server-only", "MIT"],
  ["TypeScript (dev)", "Apache-2.0"],
  ["ESLint, eslint-config-next (dev)", "MIT"],
  ["Vazirmatn font (self-hosted)", "SIL OFL 1.1"],
  ["Chakra Petch font (self-hosted)", "SIL OFL 1.1"],
  ["Demo car/logo artwork", "Original simplified drawings made for this demo. Brand emblems and car designs are trademarks of their owners; production must use assets the client is licensed to use."],
];

/** Filled in from the checks actually performed before delivery. */
export const VERIFICATION: { check: string; result: "Pass" | "Fail" | "Not run"; note?: string }[] = [];

export const LIMITATIONS = [
  "Data is per-browser; clearing site data or using another device starts from the sample data",
  "Simulated accounts are not secure and must not be used with real passwords",
  "In-memory rate limiting resets with each serverless instance",
  "Round tokens are not single-use in the demo (no database to record them)",
  "Quiz-type scores are checked for plausibility only; answers are client-side in the demo",
  "Physical iOS/Android devices and Iranian mobile networks were not tested",
  "localStorage caps uploads at a few MB in total",
];
