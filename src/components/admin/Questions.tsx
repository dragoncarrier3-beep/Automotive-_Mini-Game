"use client";

import { useEffect, useMemo, useState } from "react";
import { deleteQuestion, setPublished } from "@/lib/store";
import type { ChoiceGameId, Question } from "@/lib/types";
import { useApp } from "../AppProvider";
import { QuestionMedia } from "../games/QuestionMedia";
import { Icon } from "../Icon";
import { Empty, useFeedback } from "../ui";
import { QuestionForm } from "./QuestionForm";

const PAGE = 12;

export function Questions({ openNew, onOpened }: { openNew: boolean; onOpened: () => void }) {
  const { db, t, b, n } = useApp();
  const { confirm, toast } = useFeedback();
  const [game, setGame] = useState<ChoiceGameId | "all">("all");
  const [level, setLevel] = useState<0 | 1 | 2 | 3>(0);
  const [cat, setCat] = useState("all");
  const [status, setStatus] = useState<"all" | "pub" | "draft">("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Question | "new" | null>(openNew ? "new" : null);
  const [selected, setSelected] = useState<string[]>([]);

  // The "new question" request is consumed on mount (initial state above).
  useEffect(() => {
    if (openNew) onOpened();
  }, [openNew, onOpened]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.questions.filter(
      (x) =>
        (game === "all" || x.game === game) &&
        (level === 0 || x.difficulty === level) &&
        (cat === "all" || x.categoryId === cat) &&
        (status === "all" || (status === "pub" ? x.published : !x.published)) &&
        (!s || [x.prompt.fa, x.prompt.en, ...x.options.flatMap((o) => [o.fa, o.en])].some((v) => v.toLowerCase().includes(s))),
    );
  }, [db.questions, game, level, cat, status, q]);

  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const cur = Math.min(page, pages - 1);
  const shown = list.slice(cur * PAGE, cur * PAGE + PAGE);
  const catName = (id: string) => b(db.categories.find((c) => c.id === id)?.name);
  const filtersOn = game !== "all" || level !== 0 || cat !== "all" || status !== "all" || q !== "";
  const resetPage = () => setPage(0);

  const bulk = (pub: boolean) => {
    try {
      setPublished(selected, pub);
      toast(`${n(selected.length)} · ${pub ? t("published") : t("draft")}`);
      setSelected([]);
    } catch {
      toast(t("mediaRequired"), "err");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Icon name="search" size={18} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-faint" />
          <input
            className="input ps-10"
            type="search"
            placeholder={t("search")}
            aria-label={t("search")}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              resetPage();
            }}
          />
        </div>
        <button className="btn btn-primary" onClick={() => setEditing("new")}>
          <Icon name="plus" size={18} /> {t("addQuestion")}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <select
          className="input"
          aria-label={t("game")}
          value={game}
          onChange={(e) => {
            setGame(e.target.value as ChoiceGameId | "all");
            setCat("all");
            resetPage();
          }}
        >
          <option value="all">
            {t("game")}: {t("all")}
          </option>
          {(["car", "logo", "quiz", "engine"] as const).map((g) => (
            <option key={g} value={g}>
              {t(`g_${g}` as "g_car")}
            </option>
          ))}
        </select>
        <select
          className="input"
          aria-label={t("difficulty")}
          value={level}
          onChange={(e) => {
            setLevel(Number(e.target.value) as 0);
            resetPage();
          }}
        >
          <option value={0}>
            {t("difficulty")}: {t("all")}
          </option>
          {[1, 2, 3].map((l) => (
            <option key={l} value={l}>
              {t(`lvl${l}` as "lvl1")}
            </option>
          ))}
        </select>
        <select
          className="input"
          aria-label={t("category")}
          value={cat}
          onChange={(e) => {
            setCat(e.target.value);
            resetPage();
          }}
        >
          <option value="all">
            {t("category")}: {t("all")}
          </option>
          {db.categories
            .filter((c) => game === "all" || c.game === game)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {b(c.name)}
              </option>
            ))}
        </select>
        <select
          className="input"
          aria-label={t("status")}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as "all");
            resetPage();
          }}
        >
          <option value="all">
            {t("status")}: {t("all")}
          </option>
          <option value="pub">{t("published")}</option>
          <option value="draft">{t("draft")}</option>
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <span>
          {t("showing")} <b className="num text-ink">{n(list.length)}</b> {t("questions")}
        </span>
        {filtersOn && (
          <button
            className="btn btn-quiet btn-sm"
            onClick={() => {
              setGame("all");
              setLevel(0);
              setCat("all");
              setStatus("all");
              setQ("");
              resetPage();
            }}
          >
            <Icon name="x" size={14} /> {t("clearFilters")}
          </button>
        )}
        {selected.length > 0 && (
          <span className="ms-auto flex items-center gap-2">
            <span className="num">{n(selected.length)} ✓</span>
            <button className="btn btn-ghost btn-sm" onClick={() => bulk(true)}>
              {t("publish")}
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => bulk(false)}>
              {t("unpublish")}
            </button>
            <button className="btn btn-quiet btn-sm" onClick={() => setSelected([])} aria-label={t("cancel")}>
              <Icon name="x" size={14} />
            </button>
          </span>
        )}
      </div>

      {shown.length === 0 ? (
        <Empty icon="search" text={t("noResults")} />
      ) : (
        <ul className="space-y-2">
          {shown.map((x) => {
            const rate = x.shown ? Math.round((x.correct / x.shown) * 100) : null;
            const checked = selected.includes(x.id);
            return (
              <li key={x.id} className={`card flex items-start gap-3 p-3 ${checked ? "border-brand/60" : ""}`}>
                <input
                  type="checkbox"
                  className="mt-1 h-5 w-5 shrink-0 accent-[#e10600]"
                  aria-label={`select: ${b(x.prompt)}`}
                  checked={checked}
                  onChange={(e) => setSelected((s) => (e.target.checked ? [...s, x.id] : s.filter((y) => y !== x.id)))}
                />
                <div className="hidden w-28 shrink-0 sm:block">
                  {x.media.kind === "none" ? (
                    <div className="flex aspect-[16/10] items-center justify-center rounded-xl border border-dashed border-line text-faint">
                      <Icon name={x.game === "quiz" ? "list" : "info"} size={18} />
                    </div>
                  ) : (
                    <QuestionMedia media={x.media} game={x.game} level={1} progress={1} revealed originSeed={0} />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="chip !text-[11px]">{t(`g_${x.game}` as "g_car")}</span>
                    <span className="chip !text-[11px]">{t(`lvl${x.difficulty}` as "lvl1")}</span>
                    <span className="chip !text-[11px]">{catName(x.categoryId)}</span>
                    <span className={`chip !text-[11px] ${x.published ? "!border-ok/50 !text-green-300" : "!border-amber-400/50 !text-amber-200"}`}>
                      <Icon name={x.published ? "check" : "edit"} size={11} />
                      {x.published ? t("published") : t("draft")}
                    </span>
                  </div>
                  <p className="font-semibold leading-6">{b(x.prompt)}</p>
                  <p className="text-sm text-muted">
                    <Icon name="check" size={14} className="inline text-ok" /> {b(x.options[x.correctIndex])}
                    {x.options[x.correctIndex].en !== x.options[x.correctIndex].fa && (
                      <span className="ltr-name ms-1 text-xs text-faint" dir="ltr">
                        ({x.options[x.correctIndex].en})
                      </span>
                    )}
                  </p>
                  <p className="num text-xs text-faint">
                    {t("shownCorrect")}: {n(x.shown)} / {n(x.correct)} {rate !== null && `(${n(rate)}%)`}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                  <button className="btn btn-ghost btn-sm" onClick={() => setEditing(x)} aria-label={`${t("edit")}: ${b(x.prompt)}`}>
                    <Icon name="edit" size={16} />
                    <span className="hidden lg:inline">{t("edit")}</span>
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      try {
                        setPublished([x.id], !x.published);
                        toast(x.published ? t("draft") : t("published"));
                      } catch {
                        toast(t("mediaRequired"), "err");
                      }
                    }}
                    aria-label={x.published ? t("unpublish") : t("publish")}
                    title={x.published ? t("unpublish") : t("publish")}
                  >
                    <Icon name={x.published ? "eyeOff" : "eye"} size={16} />
                  </button>
                  <button
                    className="btn btn-quiet btn-sm hover:!text-red-300"
                    aria-label={`${t("delete")}: ${b(x.prompt)}`}
                    onClick={async () => {
                      if (await confirm(t("deleteConfirm"), { ok: t("delete"), cancel: t("cancel"), danger: true })) {
                        deleteQuestion(x.id);
                        setSelected((s) => s.filter((y) => y !== x.id));
                        toast(t("questionDeleted"));
                      }
                    }}
                  >
                    <Icon name="trash" size={16} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 && (
        <nav className="flex items-center justify-center gap-2" aria-label="pagination">
          <button className="btn btn-ghost btn-sm" disabled={cur === 0} onClick={() => setPage(cur - 1)}>
            {t("prev")}
          </button>
          <span className="num text-sm text-muted">
            {n(cur + 1)} / {n(pages)}
          </span>
          <button className="btn btn-ghost btn-sm" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)}>
            {t("nextPage")}
          </button>
        </nav>
      )}

      {editing && <QuestionForm initial={editing === "new" ? undefined : editing} defaultGame={game === "all" ? undefined : game} onClose={() => setEditing(null)} />}
    </div>
  );
}
