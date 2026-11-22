"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { totalPoints } from "@/lib/games";
import { resetDemo, setSettings, switchToDemoAccount } from "@/lib/store";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";
import { Avatar, Modal, useFeedback } from "./ui";

export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
      <rect width="40" height="40" rx="10" fill="#e10600" />
      <path d="M8 27a12 12 0 1 1 24 0" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path d="M20 27l7-9" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="20" cy="27" r="2.6" fill="#fff" />
    </svg>
  );
}

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

function useOnline() {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
}

export function DemoControls({ inline = false }: { inline?: boolean }) {
  const { db, me, t, lang } = useApp();
  const { confirm, toast } = useFeedback();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const presentation = db.settings.presentation;
  const which = me.isGuest ? "guest" : me.id === "u-sara" ? "admin" : me.id === "u-arman" ? "player" : null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`no-print flex items-center gap-2 rounded-full border border-dashed border-demo/70 bg-[#1d1a08]/95 font-bold text-demo ${
          inline ? "px-2.5 py-1 text-[11px]" : `fixed bottom-[84px] start-3 z-40 shadow-lg backdrop-blur md:bottom-4 ${presentation ? "px-2.5 py-1 text-[11px] opacity-80" : "px-3.5 py-2 text-xs"}`
        }`}
        aria-label={`${t("demoBadge")} — ${t("demoPanel")}`}
      >
        <span className="inline-block h-2 w-2 rounded-full bg-demo" aria-hidden="true" />
        {inline ? "DEMO" : t("demoBadge")}
        {!presentation && !inline && <Icon name="sliders" size={15} />}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={t("demoPanel")}>
        <div className="space-y-5">
          <p className="rounded-xl border border-dashed border-demo/50 bg-[#1d1a08] p-3 text-sm leading-6 text-yellow-100">{t("demoPanelNote")}</p>
          <section>
            <h3 className="label">{t("switchAccount")}</h3>
            <div className="grid grid-cols-3 gap-2">
              {(["guest", "player", "admin"] as const).map((k) => (
                <button
                  key={k}
                  className={`btn btn-sm flex-col !gap-0.5 py-2 ${which === k ? "btn-primary" : "btn-ghost"}`}
                  aria-pressed={which === k}
                  onClick={() => {
                    switchToDemoAccount(k);
                    toast(`${t("switchAccount")}: ${t(k === "guest" ? "asGuest" : k === "player" ? "asPlayer" : "asAdmin")}`, "info");
                    setOpen(false);
                    if (k === "admin") router.push("/admin");
                  }}
                >
                  <span>{t(k === "guest" ? "asGuest" : k === "player" ? "asPlayer" : "asAdmin")}</span>
                  <span className="text-[11px] font-normal opacity-80">{k === "guest" ? "—" : k === "player" ? "arman" : "sara_admin"}</span>
                </button>
              ))}
            </div>
          </section>
          <section className="grid grid-cols-2 gap-3">
            <div>
              <h3 className="label">{t("language")}</h3>
              <div className="flex gap-1">
                {(["fa", "en"] as const).map((l) => (
                  <button key={l} className={`btn btn-sm flex-1 ${lang === l ? "btn-primary" : "btn-ghost"}`} aria-pressed={lang === l} onClick={() => setSettings({ lang: l, digits: l === "en" ? "en" : db.settings.digits })}>
                    {l === "fa" ? "فارسی" : "English"}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h3 className="label">{t("persianDigits")}</h3>
              <div className="flex gap-1">
                {(["fa", "en"] as const).map((d) => (
                  <button key={d} className={`btn btn-sm flex-1 ${db.settings.digits === d ? "btn-primary" : "btn-ghost"}`} aria-pressed={db.settings.digits === d} onClick={() => setSettings({ digits: d })}>
                    {d === "fa" ? "۱۲۳" : "123"}
                  </button>
                ))}
              </div>
            </div>
          </section>
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl border border-line px-3">
            <span className="text-sm font-semibold">{t("presentationMode")}</span>
            <input type="checkbox" className="h-5 w-5 accent-[#e10600]" checked={presentation} onChange={(e) => setSettings({ presentation: e.target.checked })} />
          </label>
          <div className="flex flex-col gap-2">
            <Link href="/review" className="btn btn-ghost justify-between" onClick={() => setOpen(false)}>
              <span className="flex items-center gap-2">
                <Icon name="doc" /> {t("clientReview")}
              </span>
              <Icon name="chevron" className="rtl:rotate-180" />
            </Link>
            <button
              className="btn btn-danger justify-between"
              onClick={async () => {
                const ok = await confirm(t("resetConfirm"), { ok: t("resetDemo"), cancel: t("cancel"), danger: true });
                if (!ok) return;
                resetDemo();
                setOpen(false);
                toast(t("resetDone"));
                router.push("/");
              }}
            >
              <span className="flex items-center gap-2">
                <Icon name="refresh" /> {t("resetDemo")}
              </span>
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}

const NAV = [
  { href: "/", key: "navHome", icon: "home" },
  { href: "/leaderboard", key: "navBoard", icon: "trophy" },
  { href: "/profile", key: "navProfile", icon: "user" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { db, me, t, n, isAdmin } = useApp();
  const online = useOnline();
  const inGame = pathname.startsWith("/play/");

  if (pathname.startsWith("/review")) {
    return (
      <>
        {children}
        <DemoControls />
      </>
    );
  }

  const nav = isAdmin ? [...NAV, { href: "/admin", key: "navAdmin", icon: "shield" } as const] : NAV;
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const pts = totalPoints(db, me.id);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="no-print sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <Link href="/" className="flex items-center gap-2.5" aria-label={t("appName")}>
            <BrandMark size={32} />
            <span className="section-title hidden text-[15px] sm:inline">{t("appName")}</span>
            <span className="section-title text-[15px] sm:hidden">{t("appShort")}</span>
          </Link>
          <nav className="ms-6 hidden items-center gap-1 md:flex" aria-label="main">
            {nav.map((x) => (
              <Link key={x.href} href={x.href} aria-current={active(x.href) ? "page" : undefined} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${active(x.href) ? "bg-surface-3 text-ink" : "text-muted hover:text-ink"}`}>
                <Icon name={x.icon} size={17} />
                {t(x.key)}
              </Link>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-2">
            {inGame && <DemoControls inline />}
            <span className="chip num !text-ink" title={t("pointsLong")}>
              <Icon name="trophy" size={14} className="text-gold" />
              {n(pts)}
            </span>
            {me.isGuest ? (
              <Link href="/login" className="btn btn-primary btn-sm">
                {t("login")}
              </Link>
            ) : (
              <Link href="/profile" aria-label={t("navProfile")} className="rounded-full">
                <Avatar value={me.avatar} size={34} />
              </Link>
            )}
          </div>
        </div>
        {!online && (
          <div className="flex items-center justify-center gap-2 bg-[#2a1a05] px-4 py-1.5 text-center text-xs text-amber-200" role="status">
            <Icon name="wifiOff" size={14} />
            {t("offline")}
          </div>
        )}
      </header>

      <main className={`mx-auto w-full max-w-6xl flex-1 px-4 pt-4 ${inGame ? "pb-10" : "pb-28 md:pb-12"}`}>{children}</main>

      {!inGame && (
        <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 backdrop-blur md:hidden safe-bottom" aria-label="main">
          <div className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${nav.length}, minmax(0, 1fr))` }}>
            {nav.map((x) => (
              <Link key={x.href} href={x.href} aria-current={active(x.href) ? "page" : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-bold ${active(x.href) ? "text-ink" : "text-faint"}`}>
                <span className={`flex h-7 w-12 items-center justify-center rounded-full ${active(x.href) ? "bg-brand/20 text-brand-hi" : ""}`}>
                  <Icon name={x.icon} size={20} />
                </span>
                {t(x.key)}
              </Link>
            ))}
          </div>
        </nav>
      )}
      {!inGame && <DemoControls />}
    </div>
  );
}
