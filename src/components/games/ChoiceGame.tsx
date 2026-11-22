"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { dailyChallenge, dailyDoneBy } from "@/lib/daily";
import { choicePoints, personalBest, ROUND_SIZE, TIMER_SEC, unlockedAchievements } from "@/lib/games";
import { sfx } from "@/lib/sfx";
import { getDB, recordPlay, recordQuestionStats } from "@/lib/store";
import type { ChoiceGameId, DB, Level, Play, Question } from "@/lib/types";
import { hashStr, rng, shuffle } from "@/lib/util";
import { startServerSession, verifyPlay } from "@/lib/verify";
import { useApp } from "../AppProvider";
import { Icon } from "../Icon";
import { Empty, useFeedback } from "../ui";
import { QuestionMedia } from "./QuestionMedia";
import { ResultsPanel } from "./ResultsPanel";

type RoundQ = { q: Question; order: number[] }; // order: display position -> original option index

function pickRound(db: DB, game: ChoiceGameId, level: Level, seed?: number): RoundQ[] {
  const rand = seed !== undefined ? rng(seed) : Math.random;
  const pool = db.questions.filter((q) => q.game === game && q.published);
  const exact = shuffle(pool.filter((q) => q.difficulty === level), rand);
  const lower = shuffle(pool.filter((q) => q.difficulty < level), rand);
  const higher = shuffle(pool.filter((q) => q.difficulty > level), rand);
  return [...exact, ...lower, ...higher]
    .slice(0, ROUND_SIZE)
    .sort((a, b) => a.difficulty - b.difficulty) // progressive difficulty within a round
    .map((q) => ({ q, order: shuffle([0, 1, 2, 3], rand) }));
}

type Answer = { qid: string; picked: number | null; correct: boolean; points: number };

export function ChoiceGame({ game, daily: wantDaily, target }: { game: ChoiceGameId; daily: boolean; target: number | null }) {
  const { db, me, t, b, n, lang } = useApp();
  const { confirm } = useFeedback();
  const dc = dailyChallenge();
  const isDaily = wantDaily && dc.game === game && !dailyDoneBy(db, me.id, dc.date);
  const [level, setLevel] = useState<Level>(isDaily ? dc.level : 1);
  const [phase, setPhase] = useState<"setup" | "play" | "done">("setup");
  const [round, setRound] = useState<RoundQ[]>([]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [picked, setPicked] = useState<number | null | undefined>(undefined); // undefined = unanswered; null = timeout
  const [left, setLeft] = useState(0);
  const [hinted, setHinted] = useState(false);
  const [removed, setRemoved] = useState<number[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [streak, setStreak] = useState(0);
  const [result, setResult] = useState<{ play: Play; isPB: boolean; newBadges: string[] } | null>(null);
  const deadline = useRef(0);
  const token = useRef<Promise<string | null> | null>(null);
  const sound = db.settings.sound;

  const available = useMemo(() => db.questions.filter((q) => q.game === game && q.published).length, [db.questions, game]);
  const cur = round[idx];
  const total = TIMER_SEC[level];

  /** Reset per-question state and start the clock (called from event handlers). */
  const beginQuestion = useCallback(() => {
    setPicked(undefined);
    setHinted(false);
    setRemoved([]);
    setShowHint(false);
    deadline.current = performance.now() + total * 1000;
    setLeft(total * 1000);
  }, [total]);

  const start = () => {
    const r = pickRound(getDB(), game, level, isDaily ? dc.seed : undefined);
    setRound(r);
    setIdx(0);
    setAnswers([]);
    setStreak(0);
    setResult(null);
    token.current = startServerSession(game);
    beginQuestion();
    setPhase("play");
  };

  const answer = useCallback(
    (orig: number | null) => {
      if (!cur || picked !== undefined) return;
      const ok = orig === cur.q.correctIndex;
      const remainingFrac = Math.max(0, (deadline.current - performance.now()) / (total * 1000));
      const nextStreak = ok ? streak + 1 : 0;
      const pts = ok ? choicePoints(level, remainingFrac, nextStreak, hinted) : 0;
      setPicked(orig);
      setStreak(nextStreak);
      setAnswers((a) => [...a, { qid: cur.q.id, picked: orig, correct: ok, points: pts }]);
      if (sound) (ok ? sfx.correct : sfx.wrong)();
    },
    [cur, picked, total, streak, level, hinted, sound],
  );

  // Countdown
  useEffect(() => {
    if (phase !== "play" || picked !== undefined) return;
    const id = setInterval(() => {
      const ms = deadline.current - performance.now();
      setLeft(Math.max(0, ms));
      if (ms <= 0) answer(null);
    }, 100);
    return () => clearInterval(id);
  }, [phase, picked, answer, idx]);

  const finish = useCallback(() => {
    const before = getDB();
    const prevBest = personalBest(before, me.id, game);
    const badgesBefore = unlockedAchievements(before, me.id);
    const correct = answers.filter((a) => a.correct).length;
    const points = answers.reduce((s, a) => s + a.points, 0);
    let best = 0;
    let s = 0;
    for (const a of answers) {
      s = a.correct ? s + 1 : 0;
      best = Math.max(best, s);
    }
    const play = recordPlay({
      game,
      level,
      points,
      metric: points,
      detail: { correct, total: answers.length, bestStreak: best },
      verified: "unverified",
      daily: isDaily ? dc.date : undefined,
    });
    recordQuestionStats(answers.map((a) => ({ id: a.qid, correct: a.correct })));
    const after = getDB();
    const newBadges = [...unlockedAchievements(after, me.id)].filter((x) => !badgesBefore.has(x));
    setResult({ play, isPB: points > 0 && (prevBest === null || points > prevBest), newBadges });
    setPhase("done");
    void verifyPlay(play, token.current);
  }, [answers, game, level, isDaily, dc.date, me.id]);

  const next = useCallback(() => {
    if (idx + 1 >= round.length) finish();
    else {
      setIdx((i) => i + 1);
      beginQuestion();
    }
  }, [idx, round.length, finish, beginQuestion]);

  // Keyboard: 1-4 to answer, Enter for next
  useEffect(() => {
    if (phase !== "play" || !cur) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (picked === undefined && /^[1-4]$/.test(e.key)) {
        const pos = Number(e.key) - 1;
        const orig = cur.order[pos];
        if (!removed.includes(orig)) answer(orig);
      } else if (picked !== undefined && e.key === "Enter") {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, cur, picked, removed, answer, next]);

  const fiftyFifty = () => {
    if (!cur || hinted) return;
    const wrong = shuffle([0, 1, 2, 3].filter((i) => i !== cur.q.correctIndex)).slice(0, 2);
    setRemoved(wrong);
    setHinted(true);
  };

  /* ---------------- Render ---------------- */

  if (available === 0) {
    return (
      <Empty
        icon={game === "engine" ? "music" : "info"}
        text={game === "engine" ? t("engineEmpty") : t("noQuestions")}
        action={
          <Link href="/admin?tab=questions" className="btn btn-ghost btn-sm">
            <Icon name="shield" size={16} /> {t("openAdmin")}
          </Link>
        }
      />
    );
  }

  if (phase === "setup") {
    return (
      <div className="space-y-4">
        {isDaily && (
          <div className="card flex items-center gap-3 border-brand/40 p-4">
            <Icon name="calendar" className="text-brand-hi" />
            <div>
              <div className="font-bold">{t("dailyChallenge")}</div>
              <div className="text-sm text-muted">{t("dailyDesc")}</div>
            </div>
          </div>
        )}
        <fieldset className="space-y-2" disabled={isDaily}>
          <legend className="label">{t("chooseLevel")}</legend>
          {([1, 2, 3] as Level[]).map((l) => (
            <label key={l} className={`card flex min-h-16 cursor-pointer items-center gap-3 p-3 transition ${level === l ? "border-brand bg-brand/10" : "hover:border-line-strong"} ${isDaily && level !== l ? "opacity-40" : ""}`}>
              <input type="radio" name="level" className="h-5 w-5 accent-[#e10600]" checked={level === l} onChange={() => setLevel(l)} />
              <span className="flex-1">
                <span className="block font-bold">{t(`lvl${l}` as "lvl1")}</span>
                <span className="block text-xs text-muted">
                  {t(`lvl${l}d` as "lvl1d")} · <span className="num">{n(TIMER_SEC[l])}s</span>
                </span>
              </span>
              <span className="flex gap-0.5" aria-hidden="true">
                {[1, 2, 3].map((d) => (
                  <span key={d} className={`h-3 w-1.5 rounded-sm ${d <= l ? "bg-brand" : "bg-line"}`} />
                ))}
              </span>
            </label>
          ))}
        </fieldset>
        <button className="btn btn-primary min-h-14 w-full text-lg" onClick={start}>
          <Icon name="play" /> {t("start")}
        </button>
        <p className="text-center text-xs text-faint">
          {n(Math.min(ROUND_SIZE, available))} {t("question")} · {t("hintCost")}
        </p>
        {(game === "car" || game === "logo") && <p className="text-center text-[11px] leading-5 text-faint">{t("demoArtNote")}</p>}
      </div>
    );
  }

  if (phase === "done" && result) {
    const correct = answers.filter((a) => a.correct).length;
    let best = 0;
    let s = 0;
    for (const a of answers) {
      s = a.correct ? s + 1 : 0;
      best = Math.max(best, s);
    }
    return (
      <ResultsPanel
        play={result.play}
        isPB={result.isPB}
        newBadges={result.newBadges}
        target={target}
        onAgain={() => setPhase("setup")}
        headline={
          <div className="num text-5xl font-bold">
            {n(result.play.points)} <span className="text-lg text-muted">{t("points")}</span>
          </div>
        }
        stats={[
          { label: t("correct").replace("!", ""), value: `${n(correct)}/${n(answers.length)}` },
          { label: t("accuracy"), value: `${n(Math.round((correct / Math.max(1, answers.length)) * 100))}%` },
          { label: t("bestStreak"), value: n(best) },
        ]}
      />
    );
  }

  if (!cur) return null;
  const answered = picked !== undefined;
  const pct = Math.max(0, Math.min(1, left / (total * 1000)));
  const scoreSoFar = answers.reduce((s2, a) => s2 + a.points, 0);
  const lastPts = answered ? answers[answers.length - 1]?.points ?? 0 : 0;

  return (
    <div className="space-y-3">
      {/* HUD */}
      <div className="flex items-center gap-3 text-sm">
        <span className="chip num">
          {t("question")} {n(idx + 1)} {t("of")} {n(round.length)}
        </span>
        <span className="chip num !text-ink">
          <Icon name="trophy" size={13} className="text-gold" /> {n(scoreSoFar)}
        </span>
        {streak >= 2 && (
          <span className="chip num !border-brand/50 !text-red-200">
            <Icon name="fire" size={13} /> {n(streak)} {t("streak")}
          </span>
        )}
        <button
          className="btn btn-quiet btn-sm ms-auto"
          onClick={async () => {
            if (await confirm(t("quitConfirm"), { ok: t("quit"), cancel: t("cancel"), danger: true })) setPhase("setup");
          }}
        >
          {t("quit")}
        </button>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-label="timer" aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.ceil(left / 1000)}>
        <div className={`h-full rounded-full ${pct < 0.3 ? "bg-bad" : "bg-brand"}`} style={{ width: `${pct * 100}%`, transition: "width .1s linear" }} />
      </div>

      <QuestionMedia
        media={cur.q.media}
        game={game}
        level={level}
        progress={1 - pct}
        revealed={answered || (showHint && game === "car")}
        originSeed={hashStr(cur.q.id)}
        autoPlay={game === "engine"}
      />

      <h2 className={`font-bold leading-8 ${cur.q.media.kind === "none" ? "card p-5 text-xl" : "text-lg"}`}>{b(cur.q.prompt)}</h2>

      {showHint && cur.q.hint && <p className="rounded-xl border border-gold/30 bg-gold/10 px-3 py-2 text-sm text-yellow-100">{b(cur.q.hint)}</p>}

      <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label={t("question")}>
        {cur.order.map((orig, pos) => {
          const opt = cur.q.options[orig];
          const isCorrect = orig === cur.q.correctIndex;
          const isPicked = picked === orig;
          const gone = removed.includes(orig);
          let cls = "border-line bg-surface-2 hover:border-line-strong hover:bg-surface-3";
          if (answered && isCorrect) cls = "border-ok bg-ok/15";
          else if (answered && isPicked) cls = "border-bad bg-bad/15 shake";
          else if (answered) cls = "border-line bg-surface-2 opacity-50";
          return (
            <button
              key={orig}
              disabled={answered || gone}
              onClick={() => answer(orig)}
              className={`flex min-h-14 items-center gap-3 rounded-xl border px-3 py-2 text-start font-semibold transition ${cls} ${gone ? "invisible" : ""}`}
              aria-label={`${pos + 1}. ${b(opt)}${answered && isCorrect ? ` — ${t("correct")}` : ""}`}
            >
              <span className="num flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-3 text-xs text-muted">{n(pos + 1)}</span>
              <span className="min-w-0 flex-1">
                <span className="block leading-6">{lang === "fa" ? opt.fa : opt.en}</span>
                {lang === "fa" && opt.en !== opt.fa && (
                  <span className="ltr-name text-xs font-normal text-faint" dir="ltr">
                    {opt.en}
                  </span>
                )}
              </span>
              {answered && isCorrect && <Icon name="check" className="text-ok" />}
              {answered && isPicked && !isCorrect && <Icon name="x" className="text-bad" />}
            </button>
          );
        })}
      </div>

      {!answered ? (
        <div className="flex gap-2">
          <button className="btn btn-ghost btn-sm flex-1" disabled={hinted} onClick={fiftyFifty}>
            {t("hint5050")}
          </button>
          {game === "car" && (
            <button
              className="btn btn-ghost btn-sm flex-1"
              disabled={hinted}
              onClick={() => {
                setShowHint(true);
                setHinted(true);
              }}
            >
              <Icon name="eye" size={16} /> {t("hint")}
            </button>
          )}
        </div>
      ) : (
        <div className="pop-in space-y-3">
          <div className={`rounded-xl border p-3 ${answers[answers.length - 1]?.correct ? "border-ok/40 bg-ok/10" : "border-bad/40 bg-bad/10"}`} role="status">
            <div className="flex items-center justify-between font-bold">
              <span>{picked === null ? t("timeUp") : answers[answers.length - 1]?.correct ? t("correct") : t("wrong")}</span>
              {lastPts > 0 && <span className="num text-green-300">+{n(lastPts)}</span>}
            </div>
            {!answers[answers.length - 1]?.correct && (
              <p className="mt-1 text-sm">
                {t("correctAnswerWas")} <b>{b(cur.q.options[cur.q.correctIndex])}</b>
              </p>
            )}
            {cur.q.explanation && <p className="mt-1 text-sm leading-6 text-muted">{b(cur.q.explanation)}</p>}
          </div>
          <button className="btn btn-primary min-h-12 w-full" onClick={next} autoFocus>
            {idx + 1 >= round.length ? t("finish") : t("next")}
            <Icon name="chevron" size={18} className="rtl:rotate-180" />
          </button>
        </div>
      )}
    </div>
  );
}
