"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useApp } from "@/components/AppProvider";
import { GameArt } from "@/components/GameArt";
import { Icon } from "@/components/Icon";
import { PlaySummary } from "@/components/PlaySummary";
import { VerifyBadge } from "@/components/games/ResultsPanel";
import { Avatar, AVATAR_PRESETS, Empty, Field, Modal, Stat, useFeedback } from "@/components/ui";
import { ACHIEVEMENTS, GAMES, personalBest, totalPoints, unlockedAchievements } from "@/lib/games";
import { resizeImage } from "@/lib/media";
import { logout, saveMedia, setSettings, StorageFullError, updateProfile } from "@/lib/store";
import { fmtDate } from "@/lib/util";

function EditProfile({ onClose }: { onClose: () => void }) {
  const { me, t } = useApp();
  const { toast } = useFeedback();
  const [name, setName] = useState(me.displayName);
  const [avatar, setAvatar] = useState(me.avatar);
  const [err, setErr] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const upload = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    try {
      const data = await resizeImage(f, 256, 0.85);
      setAvatar(`media:${saveMedia(data)}`);
    } catch (e) {
      toast(e instanceof StorageFullError ? t("storageFull") : t("uploadTooBig"), "err");
    } finally {
      setBusy(false);
    }
  };
  const save = () => {
    if (!name.trim()) {
      setErr(t("required"));
      return;
    }
    try {
      updateProfile({ displayName: name, avatar });
      toast(t("profileSaved"));
      onClose();
    } catch (e) {
      toast(e instanceof StorageFullError ? t("storageFull") : String(e), "err");
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={t("editProfile")}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            {t("cancel")}
          </button>
          <button className="btn btn-primary" onClick={save} disabled={busy}>
            {t("save")}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <Field id="pf-name" label={t("displayName")} error={err}>
          <input
            id="pf-name"
            className="input"
            value={name}
            maxLength={32}
            aria-invalid={!!err}
            aria-describedby={err ? "pf-name-err" : undefined}
            onChange={(e) => {
              setName(e.target.value);
              setErr(undefined);
            }}
          />
        </Field>
        <div>
          <div className="label">{t("avatar")}</div>
          <div className="flex flex-wrap gap-2">
            {AVATAR_PRESETS.map((a) => (
              <button key={a} className={`rounded-full p-0.5 ${avatar === a ? "ring-2 ring-brand" : ""}`} aria-pressed={avatar === a} aria-label={a.replace("helmet-", "helmet ")} onClick={() => setAvatar(a)}>
                <Avatar value={a} size={44} />
              </button>
            ))}
            {avatar.startsWith("media:") && (
              <span className="rounded-full p-0.5 ring-2 ring-brand">
                <Avatar value={avatar} size={44} />
              </span>
            )}
          </div>
          <label className="btn btn-ghost btn-sm mt-3 cursor-pointer">
            <Icon name="upload" size={16} /> {t("uploadImage")}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} />
          </label>
        </div>
      </div>
    </Modal>
  );
}

export default function ProfilePage() {
  const { db, me, t, n, b, lang } = useApp();
  const { toast } = useFeedback();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const plays = db.plays.filter((p) => p.userId === me.id).sort((a, c) => c.createdAt - a.createdAt);
  const unlocked = unlockedAchievements(db, me.id);
  const f1 = personalBest(db, me.id, "reaction");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="card flex flex-wrap items-center gap-4 p-5">
        <Avatar value={me.avatar} size={72} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold">{me.isGuest ? t("guestName") : me.displayName}</h1>
          {!me.isGuest && (
            <p className="text-sm text-faint">
              <span dir="ltr">@{me.username}</span> · {t("memberSince")} {fmtDate(me.createdAt, lang, db.settings.digits)}
              {me.role === "admin" && <span className="chip ms-2 !border-brand/50 !text-red-200">{t("roleAdmin")}</span>}
            </p>
          )}
        </div>
        {me.isGuest ? (
          <div className="flex w-full gap-2 sm:w-auto">
            <Link href="/login?mode=register" className="btn btn-primary flex-1">
              {t("register")}
            </Link>
            <Link href="/login" className="btn btn-ghost flex-1">
              {t("login")}
            </Link>
          </div>
        ) : (
          <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>
            <Icon name="edit" size={16} /> {t("editProfile")}
          </button>
        )}
        {me.isGuest && <p className="w-full text-sm leading-6 text-muted">{t("guestNotice")}</p>}
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label={t("pointsLong")} value={n(totalPoints(db, me.id))} />
        <Stat label={t("gamesPlayed")} value={n(plays.length)} />
        <Stat label={t("badges")} value={`${n(unlocked.size)}/${n(ACHIEVEMENTS.length)}`} />
        <Stat label={`${t("personalBest")} · F1`} value={f1 === null ? "—" : `${n(f1)} ${t("r_ms")}`} />
      </section>

      <section className="space-y-3">
        <h2 className="section-title text-lg">{t("bests")}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {GAMES.map((g) => {
            const v = personalBest(db, me.id, g.id);
            return (
              <Link key={g.id} href={`/play/${g.id}`} className="card flex items-center gap-3 p-3 hover:bg-surface-2">
                <div className="h-10 w-14 shrink-0">
                  <GameArt id={g.id} className="h-full w-full" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs text-muted">{t(g.name)}</div>
                  <div className="num font-bold">{v === null ? "—" : g.lowerIsBetter ? `${n(v)} ${t("r_ms")}` : n(v)}</div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="section-title text-lg">{t("badges")}</h2>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {ACHIEVEMENTS.map((a) => {
            const on = unlocked.has(a.id);
            return (
              <li key={a.id} className={`card flex flex-col items-center gap-1.5 p-3 text-center ${on ? "border-gold/40" : "opacity-50"}`}>
                <span className={`flex h-10 w-10 items-center justify-center rounded-full ${on ? "bg-gold/15 text-gold" : "bg-surface-3 text-faint"}`}>
                  <Icon name={on ? a.icon : "lock"} size={20} />
                </span>
                <span className="text-sm font-bold">{b(a.name)}</span>
                <span className="text-[11px] leading-4 text-muted">{b(a.desc)}</span>
                {!on && <span className="sr-only">{t("locked")}</span>}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="section-title text-lg">{t("history")}</h2>
        {plays.length === 0 ? (
          <Empty icon="clock" text={t("noHistory")} />
        ) : (
          <ul className="card divide-y divide-line">
            {plays.slice(0, 30).map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="h-9 w-14 shrink-0">
                  <GameArt id={p.game} className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold">
                    {t(GAMES.find((g) => g.id === p.game)!.name)}
                    {p.game !== "reaction" && <span className="ms-2 text-xs text-faint">{t(`lvl${p.level}` as "lvl1")}</span>}
                    {p.daily && <span className="chip ms-2 !py-0 !text-[10px]">{t("dailyChallenge")}</span>}
                  </div>
                  <div className="text-xs text-faint">{fmtDate(p.createdAt, lang, db.settings.digits)}</div>
                </div>
                {!p.detail.jumpStart && <VerifyBadge play={p} />}
                <PlaySummary play={p} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="section-title text-lg">{t("settings")}</h2>
        <div className="card divide-y divide-line">
          <div className="flex items-center justify-between gap-3 p-4">
            <span className="font-semibold">{t("language")}</span>
            <div className="flex gap-1">
              {(["fa", "en"] as const).map((l) => (
                <button key={l} className={`btn btn-sm ${lang === l ? "btn-primary" : "btn-ghost"}`} aria-pressed={lang === l} onClick={() => setSettings({ lang: l, digits: l === "en" ? "en" : db.settings.digits })}>
                  {l === "fa" ? "فارسی" : "English"}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 p-4">
            <span className="font-semibold">{t("persianDigits")}</span>
            <div className="flex gap-1">
              {(["fa", "en"] as const).map((d) => (
                <button key={d} className={`btn btn-sm ${db.settings.digits === d ? "btn-primary" : "btn-ghost"}`} aria-pressed={db.settings.digits === d} onClick={() => setSettings({ digits: d })}>
                  {d === "fa" ? "۱۲۳" : "123"}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 p-4">
            <span className="font-semibold">{t("sound")}</span>
            <button className={`btn btn-sm ${db.settings.sound ? "btn-primary" : "btn-ghost"}`} aria-pressed={db.settings.sound} onClick={() => setSettings({ sound: !db.settings.sound })}>
              <Icon name={db.settings.sound ? "volume" : "volumeOff"} size={16} /> {t(db.settings.sound ? "on" : "off")}
            </button>
          </div>
        </div>
        {!me.isGuest && (
          <button
            className="btn btn-danger w-full"
            onClick={() => {
              logout();
              toast(t("loggedOut"), "info");
              router.push("/");
            }}
          >
            <Icon name="logout" /> {t("logout")}
          </button>
        )}
      </section>
      {editing && <EditProfile onClose={() => setEditing(false)} />}
    </div>
  );
}
