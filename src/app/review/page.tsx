"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useApp } from "@/components/AppProvider";
import { BrandMark } from "@/components/AppShell";
import { Icon } from "@/components/Icon";
import { useFeedback } from "@/components/ui";
import {
  ARCH_DEMO,
  ARCH_PROD,
  CHECKLIST,
  DATA_MODEL,
  DECISIONS,
  EXCLUDED,
  HANDOFF,
  LICENSES,
  LIMITATIONS,
  MATRIX,
  MILESTONES,
  NARRATIVE,
  OVERVIEW,
  PHASE2,
  ROLES,
  SCRIPT,
  STATUS_STYLE,
  VERIFICATION,
  type Status,
} from "@/lib/review";
import { demoGuideMd, handoffMd, verificationMd, type LiveResult } from "@/lib/reviewExport";
import { switchToDemoAccount } from "@/lib/store";

const SECTIONS = [
  ["overview", "Executive overview"],
  ["matrix", "Acceptance matrix"],
  ["script", "5-minute script"],
  ["checklist", "Acceptance checklist"],
  ["roles", "Roles & permissions"],
  ["architecture", "Architecture & data"],
  ["plan", "Milestones & scope"],
  ["handoff", "Ownership & handoff"],
  ["verification", "Verification report"],
  ["export", "Export pack"],
] as const;

const CHECK_KEY = "agc:review:checklist";

function StatusChip({ s }: { s: Status }) {
  return <span className={`chip whitespace-nowrap ${STATUS_STYLE[s]}`}>{s}</span>;
}

function Section({ id, title, children, printable }: { id: string; title: string; children: ReactNode; printable?: () => void }) {
  return (
    <section id={id} className="print-section scroll-mt-20 space-y-4 border-b border-line pb-10 pt-2" data-section={id}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="section-title text-xl">{title}</h2>
        {printable && (
          <button className="btn btn-ghost btn-sm no-print ms-auto" onClick={printable}>
            <Icon name="printer" size={16} /> Print / Save as PDF
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function List({ items, icon = "check", tone = "text-ok" }: { items: string[]; icon?: string; tone?: string }) {
  return (
    <ul className="space-y-1.5">
      {items.map((x) => (
        <li key={x} className="flex gap-2 leading-6">
          <Icon name={icon} size={16} className={`mt-1 shrink-0 ${tone}`} />
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}

function download(name: string, text: string) {
  const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function printOnly(id: string) {
  const el = document.querySelector(`[data-section="${id}"]`);
  if (!el) return;
  document.body.classList.add("printing-one");
  el.classList.add("print-target");
  const done = () => {
    document.body.classList.remove("printing-one");
    el.classList.remove("print-target");
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  window.print();
}

async function runLiveChecks(): Promise<LiveResult[]> {
  const out: LiveResult[] = [];
  const post = (url: string, body: unknown) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  try {
    const r = await fetch("/api/health", { cache: "no-store" });
    const j = await r.json();
    out.push({ name: "Score-check API reachable (/api/health)", ok: r.ok && j.ok === true, detail: `HTTP ${r.status}; signing secret: ${j.signingSecret}${j.region ? `; region ${j.region}` : ""}` });
  } catch (e) {
    out.push({ name: "Score-check API reachable (/api/health)", ok: false, detail: String(e) });
    return out;
  }
  let token = "";
  try {
    const r = await post("/api/session", { game: "reaction" });
    const j = await r.json();
    token = j.token ?? "";
    out.push({ name: "Signed round token issued (/api/session)", ok: r.ok && !!token, detail: `HTTP ${r.status}` });
  } catch (e) {
    out.push({ name: "Signed round token issued (/api/session)", ok: false, detail: String(e) });
  }
  const sub = (ms: number, tok = token) => post("/api/score", { token: tok, game: "reaction", level: 1, points: Math.max(0, Math.round(1000 - ms * 2)), metric: ms, detail: { ms } });
  try {
    const r = await sub(220);
    const j = await r.json();
    out.push({ name: "Result submitted faster than the light sequence is rejected", ok: r.status === 422 && j.reason === "too-fast-sequence", detail: `HTTP ${r.status} ${j.reason ?? ""}` });
  } catch (e) {
    out.push({ name: "Result submitted faster than the light sequence is rejected", ok: false, detail: String(e) });
  }
  try {
    const forged = token.slice(0, -3) + (token.endsWith("AAA") ? "BBB" : "AAA");
    const r = await sub(220, forged);
    const j = await r.json();
    out.push({ name: "Forged token signature is rejected", ok: r.status === 422 && j.reason === "invalid-token", detail: `HTTP ${r.status} ${j.reason ?? ""}` });
  } catch (e) {
    out.push({ name: "Forged token signature is rejected", ok: false, detail: String(e) });
  }
  await new Promise((res) => setTimeout(res, 4600));
  try {
    const r = await sub(40);
    const j = await r.json();
    out.push({ name: "Impossible reaction time (40 ms) is rejected", ok: r.status === 422 && j.reason === "reaction-out-of-range", detail: `HTTP ${r.status} ${j.reason ?? ""}` });
  } catch (e) {
    out.push({ name: "Impossible reaction time (40 ms) is rejected", ok: false, detail: String(e) });
  }
  try {
    const r = await sub(231);
    const j = await r.json();
    out.push({ name: "Plausible reaction (231 ms after 4.6 s) is accepted", ok: r.ok && j.ok === true, detail: `HTTP ${r.status}` });
  } catch (e) {
    out.push({ name: "Plausible reaction (231 ms after 4.6 s) is accepted", ok: false, detail: String(e) });
  }
  try {
    const r = await fetch("/manifest.webmanifest", { cache: "no-store" });
    const j = await r.json();
    out.push({ name: "PWA manifest served", ok: r.ok && !!j.name, detail: `HTTP ${r.status}; display ${j.display}; dir ${j.dir}` });
  } catch (e) {
    out.push({ name: "PWA manifest served", ok: false, detail: String(e) });
  }
  if ("serviceWorker" in navigator) {
    const reg = await navigator.serviceWorker.getRegistration();
    out.push({ name: "Service worker registered (production builds only)", ok: !!reg, detail: reg ? `scope ${reg.scope}` : "not registered (expected in development mode)" });
  }
  try {
    localStorage.setItem("agc:probe", "1");
    localStorage.removeItem("agc:probe");
    out.push({ name: "Browser storage writable (demo data layer)", ok: true, detail: "localStorage" });
  } catch {
    out.push({ name: "Browser storage writable (demo data layer)", ok: false, detail: "blocked — demo runs in memory only" });
  }
  return out;
}

export default function ReviewPage() {
  const { toast } = useFeedback();
  const { db } = useApp();
  const [checks, setChecks] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(CHECK_KEY) ?? "{}");
    } catch {
      return {};
    }
  });
  const [live, setLive] = useState<LiveResult[] | null>(null);
  const [liveAt, setLiveAt] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [origin] = useState(() => window.location.origin);

  const toggle = (id: string, v: boolean) => {
    const next = { ...checks, [id]: v };
    setChecks(next);
    try {
      localStorage.setItem(CHECK_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const run = async () => {
    setRunning(true);
    try {
      const r = await runLiveChecks();
      setLive(r);
      setLiveAt(new Date().toLocaleString("en-GB"));
    } finally {
      setRunning(false);
    }
  };

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(`${label} copied`);
    } catch {
      toast("Clipboard is not available in this browser", "err");
    }
  };

  const done = CHECKLIST.filter((c) => checks[c.id]).length;
  const counts = MATRIX.reduce<Record<string, number>>((m, r) => ((m[r.status] = (m[r.status] ?? 0) + 1), m), {});

  return (
    <div dir="ltr" lang="en" className="min-h-dvh font-sans">
      <style>{`
        @media print {
          body.printing-one .print-section:not(.print-target) { display: none !important; }
          body.printing-one .print-hide-when-one { display: none !important; }
          .review-main { padding: 0 !important; }
        }
      `}</style>
      <header className="no-print sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <BrandMark size={30} />
          <div className="min-w-0">
            <div className="section-title truncate text-sm">Automotive Game Center</div>
            <div className="text-[11px] text-muted">Client Review · bid demonstration</div>
          </div>
          <Link href="/" className="btn btn-ghost btn-sm ms-auto">
            <Icon name="back" size={16} /> Open the app
          </Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[220px_1fr]">
        <nav className="no-print lg:sticky lg:top-20 lg:self-start" aria-label="Client review sections">
          <label className="label lg:hidden" htmlFor="sec-jump">
            Jump to section
          </label>
          <select id="sec-jump" className="input lg:hidden" onChange={(e) => document.getElementById(e.target.value)?.scrollIntoView({ behavior: "smooth" })} defaultValue="">
            <option value="" disabled>
              Choose…
            </option>
            {SECTIONS.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <ul className="hidden space-y-1 lg:block">
            {SECTIONS.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="block rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface-2 hover:text-ink">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <main className="review-main min-w-0 space-y-8">
          <div className="print-hide-when-one rounded-2xl border border-dashed border-demo/50 bg-[#1d1a08] p-4 text-sm leading-6 text-yellow-100">
            <b>Bid demonstration, not a delivered system.</b> The app runs on sample data stored in your browser. Accounts are simulated. Score checks run on a real
            server endpoint. Statuses below are deliberately conservative.
          </div>

          <Section id="overview" title="A. Executive overview" printable={() => printOnly("overview")}>
            <p className="leading-7 text-muted">{OVERVIEW.problem}</p>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="card p-4">
                <h3 className="mb-2 font-bold">Phase 1 scope (from the brief)</h3>
                <List items={OVERVIEW.scope} icon="flag" tone="text-brand-hi" />
              </div>
              <div className="card p-4">
                <h3 className="mb-2 font-bold">What this demo demonstrates</h3>
                <List items={OVERVIEW.demonstrates} />
              </div>
              <div className="card p-4 md:col-span-2">
                <h3 className="mb-2 font-bold">Still requires production implementation or configuration</h3>
                <List items={OVERVIEW.notProduction} icon="info" tone="text-orange-300" />
              </div>
            </div>
            <div className="no-print flex flex-wrap gap-2">
              <Link href="/" className="btn btn-primary" onClick={() => switchToDemoAccount("guest")}>
                <Icon name="play" size={18} /> Start player walkthrough (as guest)
              </Link>
              <Link href="/admin" className="btn btn-ghost" onClick={() => switchToDemoAccount("admin")}>
                <Icon name="shield" size={18} /> Start admin walkthrough
              </Link>
              <Link href="/play/reaction" className="btn btn-ghost">
                <Icon name="bolt" size={18} /> Jump to F1 Reaction
              </Link>
            </div>
          </Section>

          <Section id="matrix" title="B. Acceptance matrix" printable={() => printOnly("matrix")}>
            <div className="flex flex-wrap gap-2 text-xs">
              {Object.entries(counts).map(([s, c]) => (
                <span key={s} className={`chip ${STATUS_STYLE[s as Status]}`}>
                  {s}: {c}
                </span>
              ))}
            </div>
            <div className="overflow-x-auto rounded-2xl border border-line">
              <table className="table min-w-[760px]">
                <thead>
                  <tr>
                    <th>Requirement</th>
                    <th>Demo location</th>
                    <th>How to verify</th>
                    <th>Actual status</th>
                  </tr>
                </thead>
                <tbody>
                  {MATRIX.map((r) => (
                    <tr key={r.req}>
                      <td className="font-semibold">{r.req}</td>
                      <td>{r.where.startsWith("/") && !r.where.startsWith("/api") ? <Link className="text-sky-300 underline-offset-2 hover:underline" href={r.where.split(",")[0].split(" ")[0]}>{r.where}</Link> : r.where}</td>
                      <td className="text-muted">{r.verify}</td>
                      <td>
                        <StatusChip s={r.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section id="script" title="C. Five-minute presentation script">
            <ol className="space-y-3">
              {SCRIPT.map((s) => (
                <li key={s.time} className="card p-4">
                  <div className="flex flex-wrap items-baseline gap-3">
                    <span className="num chip !text-ink">{s.time}</span>
                    <h3 className="font-bold">{s.title}</h3>
                  </div>
                  <ul className="mt-2 list-disc space-y-1 ps-5 leading-6 text-muted">
                    {s.steps.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
            <p className="card p-4 italic leading-7 text-muted">{NARRATIVE}</p>
          </Section>

          <Section id="checklist" title="D. Client acceptance checklist" printable={() => printOnly("checklist")}>
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="card p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="font-bold">Manual checks (ticked by a person)</h3>
                  <span className="num chip">
                    {done}/{CHECKLIST.length}
                  </span>
                </div>
                <p className="mb-3 text-xs text-faint">Ticking a box records your own observation only. It is not an automated test result.</p>
                <ul className="space-y-1">
                  {CHECKLIST.map((c) => (
                    <li key={c.id}>
                      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg px-2 py-2 hover:bg-surface-2">
                        <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#22c55e]" checked={!!checks[c.id]} onChange={(e) => toggle(c.id, e.target.checked)} />
                        <span className={`leading-6 ${checks[c.id] ? "text-muted line-through" : ""}`}>{c.text}</span>
                      </label>
                    </li>
                  ))}
                </ul>
                <button
                  className="btn btn-ghost btn-sm no-print mt-3"
                  onClick={() => {
                    setChecks({});
                    try {
                      localStorage.removeItem(CHECK_KEY);
                    } catch {
                      /* ignore */
                    }
                    toast("Checklist reset (demo data unchanged)");
                  }}
                >
                  <Icon name="refresh" size={16} /> Reset checklist
                </button>
              </div>
              <div className="card p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="font-bold">Automatic evidence (live from this browser)</h3>
                  <button className="btn btn-primary btn-sm no-print" onClick={run} disabled={running}>
                    <Icon name={running ? "clock" : "play"} size={16} /> {running ? "Running… (~5 s)" : live ? "Run again" : "Run live checks"}
                  </button>
                </div>
                {!live ? (
                  <p className="text-sm leading-6 text-muted">Calls the real API routes on this deployment: health, token issue, forged token, timing check, impossible value, a valid submission, plus manifest, service worker and storage.</p>
                ) : (
                  <ul className="space-y-2" aria-live="polite">
                    {live.map((l) => (
                      <li key={l.name} className="flex gap-2 text-sm">
                        <Icon name={l.ok ? "check" : "x"} size={18} className={`mt-0.5 shrink-0 ${l.ok ? "text-ok" : "text-bad"}`} />
                        <span>
                          <b>{l.ok ? "Pass" : "Fail"}</b> — {l.name}
                          <span className="block text-xs text-faint">{l.detail}</span>
                        </span>
                      </li>
                    ))}
                    <li className="text-xs text-faint">Run at {liveAt}</li>
                  </ul>
                )}
              </div>
            </div>
          </Section>

          <Section id="roles" title="E. Roles & permissions (matches demo behaviour)">
            <div className="overflow-x-auto rounded-2xl border border-line">
              <table className="table min-w-[560px]">
                <thead>
                  <tr>
                    <th>Capability</th>
                    <th>Guest</th>
                    <th>Player</th>
                    <th>Admin</th>
                  </tr>
                </thead>
                <tbody>
                  {ROLES.map((r) => (
                    <tr key={r.cap}>
                      <td className="font-semibold">{r.cap}</td>
                      {[r.guest, r.player, r.admin].map((v, i) => (
                        <td key={i}>
                          {v === true ? (
                            <span className="inline-flex items-center gap-1 text-green-300">
                              <Icon name="check" size={16} /> Yes
                            </span>
                          ) : v === false ? (
                            <span className="inline-flex items-center gap-1 text-faint">
                              <Icon name="x" size={16} /> No
                            </span>
                          ) : (
                            <span className="text-yellow-200">{v}</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-muted">In the demo, role checks run in the browser (UI and shared data actions). In production every admin action and every score is authorised and validated on the server.</p>
          </Section>

          <Section id="architecture" title="F. Architecture & data">
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="card p-4">
                <h3 className="mb-1 font-bold">1. Implemented demo architecture</h3>
                <p className="mb-3 text-xs text-faint">What is running right now.</p>
                <dl className="space-y-2.5 text-sm">
                  {ARCH_DEMO.map(([k, v]) => (
                    <div key={k}>
                      <dt className="font-semibold">{k}</dt>
                      <dd className="leading-6 text-muted">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="card border-dashed p-4">
                <h3 className="mb-1 font-bold">2. Proposed production architecture</h3>
                <p className="mb-3 text-xs text-faint">Planned — not implemented in this demo.</p>
                <dl className="space-y-2.5 text-sm">
                  {ARCH_PROD.map(([k, v]) => (
                    <div key={k}>
                      <dt className="font-semibold">{k}</dt>
                      <dd className="leading-6 text-muted">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
            <div className="card p-4">
              <h3 className="mb-2 font-bold">Data relationships</h3>
              <pre className="overflow-x-auto whitespace-pre text-xs leading-6 text-muted">{DATA_MODEL}</pre>
              <p className="mt-2 text-xs text-faint">
                Current demo dataset: {db.questions.length} questions ({db.questions.filter((q) => q.published).length} published), {db.categories.length} categories, {db.users.filter((u) => !u.isGuest).length} accounts, {db.plays.length} plays.
              </p>
            </div>
          </Section>

          <Section id="plan" title="G. Milestones & scope">
            <p className="text-sm text-muted">Fixed price and timeline per milestone are stated in the written proposal. This page describes deliverables and acceptance only.</p>
            <ol className="grid gap-3 md:grid-cols-2">
              {MILESTONES.map((m) => (
                <li key={m.name} className="card p-4">
                  <h3 className="font-bold">{m.name}</h3>
                  <ul className="mt-2 list-disc space-y-1 ps-5 text-sm leading-6 text-muted">
                    {m.deliver.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                  <p className="mt-2 text-sm">
                    <b>Acceptance:</b> <span className="text-muted">{m.accept}</span>
                  </p>
                </li>
              ))}
            </ol>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="card p-4">
                <h3 className="mb-2 font-bold">Phase 2 (separately agreed)</h3>
                <List items={PHASE2} icon="layers" tone="text-purple-300" />
              </div>
              <div className="card p-4">
                <h3 className="mb-2 font-bold">Client decisions needed</h3>
                <List items={DECISIONS} icon="info" tone="text-sky-300" />
              </div>
              <div className="card p-4">
                <h3 className="mb-2 font-bold">Out of Phase 1 scope</h3>
                <List items={EXCLUDED} icon="x" tone="text-faint" />
              </div>
            </div>
          </Section>

          <Section id="handoff" title="H. Ownership & handoff plan">
            <div className="card space-y-2 p-4 text-sm leading-6">
              <p>
                <b>Principle:</b> the client owns the repository, hosting, database, storage, domain and all external accounts from day one. The developer works as a collaborator with scoped access. All custom-developed IP transfers to the client on completion and payment, subject to the third-party licences listed below.
              </p>
              <p className="text-muted">Nothing on this page claims that accounts were created, ownership was verified, or a legal assignment was signed.</p>
            </div>
            <ul className="card space-y-1 p-4">
              {HANDOFF.map((h) => (
                <li key={h} className="flex gap-2 text-sm leading-6">
                  <span className="mt-1 inline-block h-4 w-4 shrink-0 rounded border border-line-strong" aria-hidden="true" />
                  {h}
                </li>
              ))}
            </ul>
            <div className="overflow-x-auto rounded-2xl border border-line">
              <table className="table min-w-[520px]">
                <thead>
                  <tr>
                    <th>Third-party component</th>
                    <th>Licence</th>
                  </tr>
                </thead>
                <tbody>
                  {LICENSES.map(([a, b]) => (
                    <tr key={a}>
                      <td className="font-semibold">{a}</td>
                      <td className="text-muted">{b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section id="verification" title="I. Verification report" printable={() => printOnly("verification")}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Persistence", "Local (browser)"],
                ["Authentication", "Simulated"],
                ["Score checks", "Server API"],
                ["Email / SMS", "None"],
              ].map(([k, v]) => (
                <div key={k} className="card p-3">
                  <div className="text-xs text-muted">{k}</div>
                  <div className="font-bold">{v}</div>
                </div>
              ))}
            </div>
            <div className="overflow-x-auto rounded-2xl border border-line">
              <table className="table min-w-[620px]">
                <thead>
                  <tr>
                    <th>Check performed before delivery</th>
                    <th>Result</th>
                    <th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {VERIFICATION.map((v) => (
                    <tr key={v.check}>
                      <td>{v.check}</td>
                      <td className={v.result === "Pass" ? "text-green-300" : v.result === "Fail" ? "text-red-300" : "text-faint"}>{v.result}</td>
                      <td className="text-muted">{v.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="card p-4">
              <h3 className="mb-2 font-bold">Known limitations</h3>
              <List items={LIMITATIONS} icon="info" tone="text-orange-300" />
            </div>
          </Section>

          <Section id="export" title="J. Export pack">
            <p className="text-sm text-muted">Markdown files are generated from the same content shown on this page. For PDFs, use the Print buttons and choose “Save as PDF” in the browser print dialog — demo controls and navigation are hidden in print.</p>
            <div className="grid gap-3 md:grid-cols-3">
              {[
                { name: "Demo guide", file: "agc-demo-guide.md", make: () => demoGuideMd(origin) },
                { name: "Technical handoff", file: "agc-technical-handoff.md", make: () => handoffMd() },
                { name: "Verification report", file: "agc-verification-report.md", make: () => verificationMd(live, liveAt) },
              ].map((x) => (
                <div key={x.file} className="card flex flex-col gap-2 p-4">
                  <div className="flex items-center gap-2 font-bold">
                    <Icon name="doc" size={18} /> {x.name}
                  </div>
                  <div className="text-xs text-faint">{x.file}</div>
                  <div className="mt-auto flex gap-2 pt-2">
                    <button className="btn btn-primary btn-sm flex-1" onClick={() => download(x.file, x.make())}>
                      <Icon name="download" size={16} /> Download
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => copy(x.make(), x.name)} aria-label={`Copy ${x.name}`}>
                      <Icon name="copy" size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-ghost btn-sm" onClick={() => printOnly("overview")}>
                <Icon name="printer" size={16} /> Print client overview
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => printOnly("checklist")}>
                <Icon name="printer" size={16} /> Print acceptance checklist
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => window.print()}>
                <Icon name="printer" size={16} /> Print everything
              </button>
            </div>
            <p className="text-xs text-faint">The verification report export includes the live check results only after you run them in section D.</p>
          </Section>
        </main>
      </div>
    </div>
  );
}
