"use client";

import { useMemo, useState } from "react";
import { board, GAMES, gameMeta, publicPlays, totalPoints } from "@/lib/games";
import { deleteCategory, importQuestions, saveCategory, setBanned, setPlayHidden, type QuestionInput, ValidationError } from "@/lib/store";
import { timeAgo } from "@/lib/timeago";
import type { ChoiceGameId, GameId, Level } from "@/lib/types";
import { daysAgo, startOfDay } from "@/lib/util";
import { useApp } from "../AppProvider";
import { VerifyBadge } from "../games/ResultsPanel";
import { Icon } from "../Icon";
import { PlaySummary } from "../PlaySummary";
import { Avatar, Empty, Stat, useFeedback } from "../ui";

/* ================= Overview ================= */

export function Overview({ go }: { go: (tab: string, opts?: { newQuestion?: boolean }) => void }) {
  const { db, t, n } = useApp();
  const today = startOfDay();
  const choice = db.plays.filter((p) => typeof p.detail.total === "number" && Number(p.detail.total) > 0);
  const acc = choice.length ? Math.round((choice.reduce((s, p) => s + Number(p.detail.correct) / Number(p.detail.total), 0) / choice.length) * 100) : 0;
  const recent = [...db.plays].sort((a, b) => b.createdAt - a.createdAt).slice(0, 8);
  const user = (id: string) => db.users.find((u) => u.id === id);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label={t("publishedQ")} value={n(db.questions.filter((q) => q.published).length)} />
        <Stat label={t("drafts")} value={n(db.questions.filter((q) => !q.published).length)} />
        <Stat label={t("playersCount")} value={n(db.users.filter((u) => !u.isGuest).length)} />
        <Stat label={t("playsToday")} value={n(db.plays.filter((p) => p.createdAt >= today).length)} />
        <Stat label={t("avgAccuracy")} value={`${n(acc)}%`} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary" onClick={() => go("questions", { newQuestion: true })}>
          <Icon name="plus" size={18} /> {t("addQuestion")}
        </button>
        <button className="btn btn-ghost" onClick={() => go("import")}>
          <Icon name="upload" size={18} /> {t("tImport")}
        </button>
        <button className="btn btn-ghost" onClick={() => go("boards")}>
          <Icon name="shield" size={18} /> {t("flagged")}: <span className="num">{n(db.plays.filter((p) => p.verified === "unverified" || p.verified === "rejected").length)}</span>
        </button>
      </div>
      <section className="space-y-2">
        <h3 className="section-title">{t("recentPlays")}</h3>
        <ul className="card divide-y divide-line">
          {recent.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm">
              <Avatar value={user(p.userId)?.avatar ?? "helmet-white"} size={28} />
              <span className="min-w-0 flex-1 truncate">
                <b>{user(p.userId)?.isGuest ? t("guestName") : user(p.userId)?.displayName}</b> · {t(gameMeta(p.game).name)}
              </span>
              <span className="text-xs text-faint">{timeAgo(p.createdAt, t, n)}</span>
              <PlaySummary play={p} compact />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/* ================= CSV import ================= */

export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((x) => x.trim() !== "")) rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== "")) rows.push(row);
  return rows;
}

const COLS = ["game", "difficulty", "category", "prompt_fa", "prompt_en", "o1_fa", "o1_en", "o2_fa", "o2_en", "o3_fa", "o3_en", "o4_fa", "o4_en", "correct", "published"];

const SAMPLE = `${COLS.join(",")}
quiz,1,q-makers,"خودروساز «کرولا» کدام شرکت است؟","Which company makes the Corolla?",تویوتا,Toyota,هوندا,Honda,نیسان,Nissan,مزدا,Mazda,1,true
quiz,2,q-tech,"ESP در خودرو برای چیست؟","What is ESP in a car for?",کنترل پایداری,Stability control,گرمایش صندلی,Seat heating,تنظیم آینه,Mirror adjustment,سیستم صوتی,Audio system,1,true
quiz,3,q-f1,"کدام پیست میزبان گرندپری ایتالیا است؟","Which circuit hosts the Italian Grand Prix?",ایمولا,Imola,مونزا,Monza,موجلو,Mugello,میزانو,Misano,2,false
logo,2,l-eu,"این نشان متعلق به کدام برند است؟","Which brand does this emblem belong to?",پژو,Peugeot,رنو,Renault,سیتروئن,Citroën,دی‌اس,DS,1,false`;

export function ImportPanel() {
  const { db, t, n } = useApp();
  const { toast } = useFeedback();
  const [text, setText] = useState("");
  const [checked, setChecked] = useState(false);

  const result = useMemo(() => {
    if (!checked) return null;
    const rows = parseCSV(text);
    const errors: { row: number; msg: string }[] = [];
    const valid: QuestionInput[] = [];
    const notes: { row: number; msg: string }[] = [];
    if (!rows.length) return { valid, errors: [{ row: 0, msg: "empty" }], notes };
    const header = rows[0].map((h) => h.trim().toLowerCase());
    const missing = COLS.filter((c) => !header.includes(c));
    if (missing.length) return { valid, errors: [{ row: 1, msg: `missing columns: ${missing.join(", ")}` }], notes };
    const col = (r: string[], name: string) => (r[header.indexOf(name)] ?? "").trim();
    rows.slice(1).forEach((r, i) => {
      const rowNo = i + 2;
      const game = col(r, "game") as ChoiceGameId;
      if (!["car", "logo", "quiz", "engine"].includes(game)) return errors.push({ row: rowNo, msg: `game "${col(r, "game")}"` });
      const diff = Number(col(r, "difficulty"));
      if (![1, 2, 3].includes(diff)) return errors.push({ row: rowNo, msg: "difficulty must be 1–3" });
      const category = col(r, "category");
      if (!db.categories.some((c) => c.id === category && c.game === game)) return errors.push({ row: rowNo, msg: `category "${category}" not found for ${game}` });
      const correct = Number(col(r, "correct"));
      if (![1, 2, 3, 4].includes(correct)) return errors.push({ row: rowNo, msg: "correct must be 1–4" });
      const options = [1, 2, 3, 4].map((k) => ({ fa: col(r, `o${k}_fa`), en: col(r, `o${k}_en`) }));
      if (options.some((o) => !o.fa || !o.en)) return errors.push({ row: rowNo, msg: t("mustHave4") });
      const prompt = { fa: col(r, "prompt_fa"), en: col(r, "prompt_en") };
      if (!prompt.fa || !prompt.en) return errors.push({ row: rowNo, msg: "prompt_fa / prompt_en" });
      let published = /^(true|1|yes)$/i.test(col(r, "published"));
      if (published && game !== "quiz") {
        published = false;
        notes.push({ row: rowNo, msg: `${t(`g_${game}` as "g_car")}: ${t("draft")} — ${t("mediaRequired")}` });
      }
      valid.push({ game, difficulty: diff as Level, categoryId: category, prompt, options, correctIndex: correct - 1, media: { kind: "none" }, published });
    });
    return { valid, errors, notes };
  }, [checked, text, db.categories, t]);

  const run = () => {
    if (!result?.valid.length) return;
    try {
      const count = importQuestions(result.valid);
      toast(t("importDone", { n: count }));
      setText("");
      setChecked(false);
    } catch (e) {
      toast(e instanceof ValidationError ? e.message : String(e), "err");
    }
  };

  return (
    <div className="space-y-4">
      <div className="card space-y-2 p-4">
        <h3 className="font-bold">{t("importTitle")}</h3>
        <p className="text-sm leading-6 text-muted">{t("importHelp")}</p>
        <p className="text-xs text-faint" dir="ltr">
          Category IDs: {db.categories.map((c) => c.id).join(", ")}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <label className="btn btn-ghost btn-sm cursor-pointer">
          <Icon name="upload" size={16} /> {t("importChoose")}
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) {
                setText(await f.text());
                setChecked(false);
              }
            }}
          />
        </label>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => {
            setText(SAMPLE);
            setChecked(false);
          }}
        >
          {t("importSample")}
        </button>
      </div>
      <textarea
        className="input min-h-48 font-mono text-xs"
        dir="ltr"
        aria-label={t("importPaste")}
        placeholder={t("importPaste")}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setChecked(false);
        }}
      />
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-ghost" disabled={!text.trim()} onClick={() => setChecked(true)}>
          <Icon name="check" size={18} /> {t("importValidate")}
        </button>
        {result && (
          <button className="btn btn-primary" disabled={!result.valid.length} onClick={run}>
            <Icon name="download" size={18} /> {t("importRun", { n: result.valid.length })}
          </button>
        )}
      </div>
      {result && (
        <div className="grid gap-3 md:grid-cols-2">
          <div className="card p-4">
            <div className="font-bold text-green-300">
              {t("valid")}: <span className="num">{n(result.valid.length)}</span>
            </div>
            {result.notes.length > 0 && (
              <ul className="mt-2 space-y-1 text-xs text-amber-200">
                {result.notes.map((x, i) => (
                  <li key={i}>
                    {t("row")} {n(x.row)}: {x.msg}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="card p-4">
            <div className={`font-bold ${result.errors.length ? "text-red-300" : "text-muted"}`}>
              {t("importErrors")}: <span className="num">{n(result.errors.length)}</span>
            </div>
            <ul className="mt-2 space-y-1 text-xs text-red-200" dir="auto">
              {result.errors.map((x, i) => (
                <li key={i}>
                  {t("row")} {n(x.row)}: {x.msg}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

/* ================= Categories ================= */

export function CategoriesPanel() {
  const { db, t, b, n } = useApp();
  const { toast, confirm } = useFeedback();
  const [game, setGame] = useState<ChoiceGameId>("quiz");
  const [fa, setFa] = useState("");
  const [en, setEn] = useState("");
  const [err, setErr] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [ef, setEf] = useState({ fa: "", en: "" });
  const cats = db.categories.filter((c) => c.game === game);
  const count = (id: string) => db.questions.filter((q) => q.categoryId === id).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("game")}>
        {(["car", "logo", "quiz", "engine"] as const).map((g) => (
          <button key={g} role="tab" aria-selected={game === g} className={`btn btn-sm ${game === g ? "btn-primary" : "btn-ghost"}`} onClick={() => setGame(g)}>
            {t(`g_${g}` as "g_car")}
          </button>
        ))}
      </div>
      <ul className="card divide-y divide-line">
        {cats.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            {editing === c.id ? (
              <>
                <input className="input max-w-48" dir="rtl" aria-label={t("nameFa")} value={ef.fa} onChange={(e) => setEf({ ...ef, fa: e.target.value })} />
                <input className="input max-w-48" dir="ltr" aria-label={t("nameEn")} value={ef.en} onChange={(e) => setEf({ ...ef, en: e.target.value })} />
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    try {
                      saveCategory({ game, name: ef }, c.id);
                      setEditing(null);
                      toast(t("save"));
                    } catch {
                      toast(t("required"), "err");
                    }
                  }}
                >
                  {t("save")}
                </button>
                <button className="btn btn-quiet btn-sm" onClick={() => setEditing(null)}>
                  {t("cancel")}
                </button>
              </>
            ) : (
              <>
                <span className="flex-1 font-semibold">
                  {b(c.name)}{" "}
                  <span className="text-xs font-normal text-faint" dir="ltr">
                    ({c.id})
                  </span>
                </span>
                <span className="num chip">
                  {n(count(c.id))} {t("questions")}
                </span>
                <button
                  className="btn btn-ghost btn-sm"
                  aria-label={`${t("edit")}: ${b(c.name)}`}
                  onClick={() => {
                    setEditing(c.id);
                    setEf({ ...c.name });
                  }}
                >
                  <Icon name="edit" size={16} />
                </button>
                <button
                  className="btn btn-quiet btn-sm"
                  aria-label={`${t("delete")}: ${b(c.name)}`}
                  disabled={count(c.id) > 0}
                  title={count(c.id) > 0 ? t("inUse") : t("delete")}
                  onClick={async () => {
                    if (await confirm(`${t("delete")}: ${b(c.name)}?`, { ok: t("delete"), cancel: t("cancel"), danger: true })) {
                      deleteCategory(c.id);
                      toast(t("delete"));
                    }
                  }}
                >
                  <Icon name="trash" size={16} />
                </button>
              </>
            )}
          </li>
        ))}
        {cats.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted">{t("noResults")}</li>}
      </ul>
      <form
        className="card flex flex-wrap items-end gap-2 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!fa.trim() || !en.trim()) {
            setErr(true);
            return;
          }
          saveCategory({ game, name: { fa, en } });
          setFa("");
          setEn("");
          setErr(false);
          toast(t("addCategory"));
        }}
      >
        <div className="min-w-40 flex-1">
          <label className="label" htmlFor="cat-fa">
            {t("nameFa")}
          </label>
          <input id="cat-fa" className="input" dir="rtl" value={fa} aria-invalid={err && !fa.trim()} onChange={(e) => setFa(e.target.value)} />
        </div>
        <div className="min-w-40 flex-1">
          <label className="label" htmlFor="cat-en">
            {t("nameEn")}
          </label>
          <input id="cat-en" className="input" dir="ltr" value={en} aria-invalid={err && !en.trim()} onChange={(e) => setEn(e.target.value)} />
        </div>
        <button className="btn btn-primary" type="submit">
          <Icon name="plus" size={18} /> {t("addCategory")}
        </button>
        {err && <p className="w-full text-sm text-red-300">{t("required")}</p>}
      </form>
    </div>
  );
}

/* ================= Players ================= */

export function PlayersPanel() {
  const { db, me, t, n } = useApp();
  const { toast } = useFeedback();
  const [q, setQ] = useState("");
  const users = db.users.filter((u) => !u.isGuest && (!q.trim() || `${u.displayName} ${u.username}`.toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <div className="space-y-3">
      <div className="relative">
        <Icon name="search" size={18} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-faint" />
        <input className="input ps-10" type="search" placeholder={t("search")} aria-label={t("search")} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {users.length === 0 ? (
        <Empty icon="users" text={t("noResults")} />
      ) : (
        <ul className="card divide-y divide-line">
          {users.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <Avatar value={u.avatar} size={36} />
              <div className="min-w-0 flex-1">
                <div className="font-semibold">
                  {u.displayName}
                  {u.seeded && <span className="chip ms-2 !py-0 !text-[10px]">{t("sampleTag")}</span>}
                </div>
                <div className="text-xs text-faint" dir="ltr">
                  @{u.username}
                </div>
              </div>
              <span className={`chip ${u.role === "admin" ? "!border-brand/50 !text-red-200" : ""}`}>{u.role === "admin" ? t("roleAdmin") : t("rolePlayer")}</span>
              <span className="num chip">
                {n(db.plays.filter((p) => p.userId === u.id).length)} {t("plays")}
              </span>
              <span className="num chip">
                {n(totalPoints(db, u.id))} {t("points")}
              </span>
              <span className={`chip ${u.banned ? "!border-bad/50 !text-red-300" : "!border-ok/40 !text-green-300"}`}>{u.banned ? t("banned") : t("active")}</span>
              {u.id !== me.id && u.role !== "admin" && (
                <button
                  className={`btn btn-sm ${u.banned ? "btn-ghost" : "btn-danger"}`}
                  onClick={() => {
                    setBanned(u.id, !u.banned);
                    toast(`${u.displayName}: ${u.banned ? t("active") : t("banned")}`, "info");
                  }}
                >
                  {u.banned ? t("restore") : t("suspend")}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ================= Leaderboard moderation ================= */

export function BoardsPanel() {
  const { db, t, n } = useApp();
  const { toast } = useFeedback();
  const [game, setGame] = useState<GameId | "all">("all");
  const [ver, setVer] = useState<"all" | "server" | "seed" | "unverified" | "rejected" | "hidden">("all");
  const user = (id: string) => db.users.find((u) => u.id === id);
  const list = [...db.plays]
    .filter((p) => !p.detail.jumpStart && (game === "all" || p.game === game) && (ver === "all" || (ver === "hidden" ? p.hidden : p.verified === ver)))
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 60);
  return (
    <div className="space-y-3">
      <p className="flex gap-2 text-sm leading-6 text-muted">
        <Icon name="shield" size={16} className="mt-1 shrink-0" />
        {t("boardRules")}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <select className="input" aria-label={t("game")} value={game} onChange={(e) => setGame(e.target.value as GameId)}>
          <option value="all">
            {t("game")}: {t("all")}
          </option>
          {GAMES.map((g) => (
            <option key={g.id} value={g.id}>
              {t(g.name)}
            </option>
          ))}
        </select>
        <select className="input" aria-label={t("verification")} value={ver} onChange={(e) => setVer(e.target.value as "all")}>
          <option value="all">
            {t("verification")}: {t("all")}
          </option>
          <option value="server">{t("verifiedServer")}</option>
          <option value="seed">{t("sampleTag")}</option>
          <option value="unverified">Unverified / بدون تأیید</option>
          <option value="rejected">{t("verifiedRejected")}</option>
          <option value="hidden">{t("hiddenEntry")}</option>
        </select>
      </div>
      {list.length === 0 ? (
        <Empty icon="trophy" text={t("noResults")} />
      ) : (
        <ul className="card divide-y divide-line">
          {list.map((p) => {
            const u = user(p.userId);
            return (
              <li key={p.id} className={`flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm ${p.hidden ? "opacity-50" : ""}`}>
                <Avatar value={u?.avatar ?? "helmet-white"} size={28} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">
                    {u?.isGuest ? t("guestName") : u?.displayName} · <span className="font-normal text-muted">{t(gameMeta(p.game).name)}</span>
                  </div>
                  <div className="text-xs text-faint">{timeAgo(p.createdAt, t, n)}</div>
                </div>
                <VerifyBadge play={p} />
                {p.hidden && <span className="chip">{t("hiddenEntry")}</span>}
                <PlaySummary play={p} compact />
                <button
                  className={`btn btn-sm ${p.hidden ? "btn-ghost" : "btn-danger"}`}
                  onClick={() => {
                    setPlayHidden(p.id, !p.hidden);
                    toast(p.hidden ? t("restoreEntry") : t("removeEntry"), "info");
                  }}
                >
                  {p.hidden ? t("restoreEntry") : t("removeEntry")}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ================= Performance ================= */

export function PerformancePanel() {
  const { db, t, b, n } = useApp();
  const weekAgo = daysAgo(7);
  const pub = publicPlays(db);
  const hardest = db.questions
    .filter((q) => q.shown >= 5)
    .map((q) => ({ q, rate: q.correct / q.shown }))
    .sort((a, b2) => a.rate - b2.rate)
    .slice(0, 8);
  return (
    <div className="space-y-6">
      <div className="overflow-x-auto">
        <table className="table card min-w-[560px]">
          <thead>
            <tr>
              <th>{t("game")}</th>
              <th>{t("plays")}</th>
              <th>{t("periodWeek")}</th>
              <th>{t("avgScore")}</th>
              <th>{t("accuracy")}</th>
              <th>{t("playersCount")}</th>
            </tr>
          </thead>
          <tbody>
            {GAMES.map((g) => {
              const ps = db.plays.filter((p) => p.game === g.id && !p.detail.jumpStart);
              const avg = ps.length ? Math.round(ps.reduce((s, p) => s + p.metric, 0) / ps.length) : null;
              const ch = ps.filter((p) => Number(p.detail.total) > 0);
              const acc = ch.length ? Math.round((ch.reduce((s, p) => s + Number(p.detail.correct) / Number(p.detail.total), 0) / ch.length) * 100) : null;
              return (
                <tr key={g.id}>
                  <td className="font-semibold">{t(g.name)}</td>
                  <td className="num">{n(ps.length)}</td>
                  <td className="num">{n(ps.filter((p) => p.createdAt >= weekAgo).length)}</td>
                  <td className="num">{avg === null ? "—" : g.lowerIsBetter ? `${n(avg)} ${t("r_ms")}` : n(avg)}</td>
                  <td className="num">{acc === null ? "—" : `${n(acc)}%`}</td>
                  <td className="num">{n(board(db, g.id, "all").length)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-faint">
        {t("periodAll")}: <span className="num">{n(pub.length)}</span> {t("verifiedServer")} / {t("sampleTag")}
      </p>
      <section className="space-y-2">
        <h3 className="section-title">{t("hardestQ")}</h3>
        <ul className="card divide-y divide-line">
          {hardest.map(({ q, rate }) => (
            <li key={q.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
              <span className="chip !text-[11px]">{t(`g_${q.game}` as "g_car")}</span>
              <span className="min-w-0 flex-1 truncate">
                {b(q.prompt)} — <b>{b(q.options[q.correctIndex])}</b>
              </span>
              <span className="w-24">
                <span className="block h-1.5 overflow-hidden rounded-full bg-surface-3">
                  <span className="block h-full bg-brand" style={{ width: `${Math.round(rate * 100)}%` }} />
                </span>
              </span>
              <span className="num w-12 text-end">{n(Math.round(rate * 100))}%</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
