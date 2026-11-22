"use client";

import { useState } from "react";
import { CAR_MODELS } from "@/lib/content/cars";
import { LOGO_BRANDS } from "@/lib/content/logos";
import { readAudio, resizeImage } from "@/lib/media";
import { saveMedia, saveQuestion, StorageFullError, ValidationError, type QuestionInput } from "@/lib/store";
import type { Bi, ChoiceGameId, Level, Media, Question } from "@/lib/types";
import { useApp } from "../AppProvider";
import { QuestionMedia } from "../games/QuestionMedia";
import { Icon } from "../Icon";
import { Modal, useFeedback } from "../ui";

const DEFAULT_PROMPT: Record<ChoiceGameId, Bi> = {
  logo: { fa: "این نشان متعلق به کدام برند است؟", en: "Which brand does this emblem belong to?" },
  car: { fa: "این کدام خودرو است؟", en: "Which car is this?" },
  engine: { fa: "این صدای کدام خودرو است؟", en: "Which car does this engine sound belong to?" },
  quiz: { fa: "", en: "" },
};

const empty = (): Bi => ({ fa: "", en: "" });

function BiInput({ id, label, value, onChange, invalid, multiline }: { id: string; label: string; value: Bi; onChange: (v: Bi) => void; invalid?: boolean; multiline?: boolean }) {
  const El = multiline ? "textarea" : "input";
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        <El id={`${id}-fa`} dir="rtl" lang="fa" className="input" placeholder="فارسی" aria-label={`${label} — فارسی`} aria-invalid={invalid && !value.fa.trim()} value={value.fa} onChange={(e) => onChange({ ...value, fa: e.target.value })} rows={2} />
        <El id={`${id}-en`} dir="ltr" lang="en" className="input" placeholder="English" aria-label={`${label} — English`} aria-invalid={invalid && !value.en.trim()} value={value.en} onChange={(e) => onChange({ ...value, en: e.target.value })} rows={2} />
      </div>
    </fieldset>
  );
}

export function QuestionForm({ initial, onClose, defaultGame }: { initial?: Question; onClose: (savedId?: string) => void; defaultGame?: ChoiceGameId }) {
  const { db, t, b } = useApp();
  const { toast } = useFeedback();
  const startGame: ChoiceGameId = initial?.game ?? defaultGame ?? "quiz";
  const [game, setGame] = useState<ChoiceGameId>(startGame);
  const [difficulty, setDifficulty] = useState<Level>(initial?.difficulty ?? 1);
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? db.categories.find((c) => c.game === startGame)?.id ?? "");
  const [prompt, setPrompt] = useState<Bi>(initial?.prompt ?? DEFAULT_PROMPT[startGame]);
  const [options, setOptions] = useState<Bi[]>(initial?.options ?? [empty(), empty(), empty(), empty()]);
  const [correctIndex, setCorrect] = useState(initial?.correctIndex ?? 0);
  const [hint, setHint] = useState<Bi>(initial?.hint ?? empty());
  const [explanation, setExplanation] = useState<Bi>(initial?.explanation ?? empty());
  const [media, setMedia] = useState<Media>(initial?.media ?? { kind: "none" });
  const [published, setPublished] = useState(initial?.published ?? true);
  const [error, setError] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  const cats = db.categories.filter((c) => c.game === game);
  const builtin = game === "logo" ? LOGO_BRANDS : game === "car" ? CAR_MODELS : [];

  const changeGame = (g: ChoiceGameId) => {
    setGame(g);
    setCategoryId(db.categories.find((c) => c.game === g)?.id ?? "");
    if (!initial) setPrompt(DEFAULT_PROMPT[g]);
    // Media kinds differ per game; clear incompatible media.
    setMedia({ kind: "none" });
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      if (game === "engine") setMedia({ kind: "audio", mediaId: saveMedia(await readAudio(file)) });
      else setMedia({ kind: "image", mediaId: saveMedia(await resizeImage(file, 800)) });
    } catch (e) {
      toast(e instanceof StorageFullError ? t("storageFull") : t("uploadTooBig"), "err");
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (busy) return;
    setTried(true);
    setError(null);
    const clean = (x: Bi): Bi | undefined => (x.fa.trim() || x.en.trim() ? { fa: x.fa.trim(), en: x.en.trim() } : undefined);
    const input: QuestionInput = {
      game,
      difficulty,
      categoryId,
      prompt: { fa: prompt.fa.trim(), en: prompt.en.trim() },
      options: options.map((o) => ({ fa: o.fa.trim(), en: o.en.trim() })),
      correctIndex,
      hint: clean(hint),
      explanation: clean(explanation),
      media,
      published,
    };
    setBusy(true);
    try {
      const id = saveQuestion(input, initial?.id);
      toast(t("questionSaved"));
      onClose(id);
    } catch (e) {
      if (e instanceof ValidationError) setError(e.message === "options" ? t("mustHave4") : e.message === "media" ? t("mediaRequired") : `${t("required")} (${e.message})`);
      else if (e instanceof StorageFullError) setError(t("storageFull"));
      else setError(String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      wide
      onClose={() => onClose()}
      title={initial ? t("editQuestion") : t("addQuestion")}
      footer={
        <>
          <label className="me-auto flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
            <input type="checkbox" className="h-5 w-5 accent-[#e10600]" checked={published} onChange={(e) => setPublished(e.target.checked)} />
            {t("published")}
          </label>
          <button className="btn btn-ghost" onClick={() => onClose()}>
            {t("cancel")}
          </button>
          <button className="btn btn-primary" onClick={save} disabled={busy}>
            {busy ? t("saving") : t("save")}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="qf-game">
              {t("game")}
            </label>
            <select id="qf-game" className="input" value={game} onChange={(e) => changeGame(e.target.value as ChoiceGameId)}>
              {(["car", "logo", "quiz", "engine"] as const).map((g) => (
                <option key={g} value={g}>
                  {t(`g_${g}` as "g_car")}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="qf-diff">
              {t("difficulty")}
            </label>
            <select id="qf-diff" className="input" value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value) as Level)}>
              {[1, 2, 3].map((l) => (
                <option key={l} value={l}>
                  {t(`lvl${l}` as "lvl1")}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="qf-cat">
              {t("category")}
            </label>
            <select id="qf-cat" className="input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              {cats.map((c) => (
                <option key={c.id} value={c.id}>
                  {b(c.name)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Media */}
        {game !== "quiz" || media.kind !== "none" ? (
          <fieldset className="space-y-3 rounded-xl border border-line p-3">
            <legend className="label px-1">{t("media")}</legend>
            <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
              <div className="space-y-2">
                {builtin.length > 0 && (
                  <div>
                    <label className="label" htmlFor="qf-builtin">
                      {t("mediaBuiltin")}
                    </label>
                    <select
                      id="qf-builtin"
                      className="input"
                      value={media.kind === "logo" || media.kind === "car" ? media.key : ""}
                      onChange={(e) => setMedia(e.target.value ? { kind: game === "logo" ? "logo" : "car", key: e.target.value } : { kind: "none" })}
                    >
                      <option value="">—</option>
                      {builtin.map((x) => (
                        <option key={x.key} value={x.key}>
                          {x.en}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <label className="btn btn-ghost btn-sm cursor-pointer">
                  <Icon name="upload" size={16} /> {game === "engine" ? t("uploadAudio") : t("uploadImage")}
                  <input type="file" accept={game === "engine" ? "audio/*" : "image/*"} className="sr-only" onChange={(e) => upload(e.target.files?.[0])} />
                </label>
                {media.kind !== "none" && (
                  <button className="btn btn-quiet btn-sm" onClick={() => setMedia({ kind: "none" })}>
                    <Icon name="x" size={14} /> {t("mediaNone")}
                  </button>
                )}
                <p className="text-xs leading-5 text-faint">{t("uploadHelp")}</p>
              </div>
              <div>
                {media.kind === "none" ? (
                  <div className={`flex aspect-[16/10] items-center justify-center rounded-2xl border border-dashed text-xs ${tried && game !== "quiz" && published ? "border-bad text-red-300" : "border-line text-faint"}`}>{t("mediaNone")}</div>
                ) : (
                  <QuestionMedia media={media} game={game} level={1} progress={1} revealed originSeed={0} />
                )}
              </div>
            </div>
          </fieldset>
        ) : (
          <label className="btn btn-ghost btn-sm cursor-pointer">
            <Icon name="upload" size={16} /> {t("uploadImage")} ({t("media")})
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} />
          </label>
        )}

        <BiInput id="qf-prompt" label={`${t("promptFa").split("(")[0].trim()}`} value={prompt} onChange={setPrompt} invalid={tried} multiline />

        <fieldset className="space-y-2">
          <legend className="label">
            {t("optionN")} · {t("correctOption")}
          </legend>
          {options.map((o, i) => (
            <div key={i} className={`flex items-start gap-2 rounded-xl border p-2 ${correctIndex === i ? "border-ok/60 bg-ok/5" : "border-line"}`}>
              <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 px-1 text-sm font-bold">
                <input type="radio" name="qf-correct" className="h-5 w-5 accent-[#22c55e]" checked={correctIndex === i} onChange={() => setCorrect(i)} aria-label={`${t("correctOption")} ${i + 1}`} />
                {i + 1}
              </label>
              <div className="grid flex-1 gap-2 sm:grid-cols-2">
                <input dir="rtl" lang="fa" className="input" placeholder="فارسی" aria-label={`${t("optionN")} ${i + 1} — فارسی`} aria-invalid={tried && !o.fa.trim()} value={o.fa} onChange={(e) => setOptions(options.map((x, j) => (j === i ? { ...x, fa: e.target.value } : x)))} />
                <input dir="ltr" lang="en" className="input" placeholder="English" aria-label={`${t("optionN")} ${i + 1} — English`} aria-invalid={tried && !o.en.trim()} value={o.en} onChange={(e) => setOptions(options.map((x, j) => (j === i ? { ...x, en: e.target.value } : x)))} />
              </div>
            </div>
          ))}
        </fieldset>

        <details className="rounded-xl border border-line p-3" open={!!(initial?.hint || initial?.explanation)}>
          <summary className="cursor-pointer text-sm font-semibold text-muted">
            {t("hint")} / {t("results")}
          </summary>
          <div className="mt-3 space-y-3">
            <BiInput id="qf-hint" label={t("hintFa").split("(")[0].trim()} value={hint} onChange={setHint} />
            <BiInput id="qf-exp" label="Explanation / توضیح" value={explanation} onChange={setExplanation} multiline />
          </div>
        </details>

        {error && (
          <p className="rounded-xl border border-bad/40 bg-bad/10 px-3 py-2 text-sm text-red-200" role="alert">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
