"use client";

import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { bi, translate, type DictKey } from "@/lib/i18n";
import { currentUser, useDB } from "@/lib/store";
import type { Bi, DB, Lang, User } from "@/lib/types";
import { fmtNum } from "@/lib/util";
import { FeedbackProvider } from "./ui";

type Ctx = {
  db: DB;
  me: User;
  lang: Lang;
  isAdmin: boolean;
  t: (k: DictKey, vars?: Record<string, string | number>) => string;
  b: (v: Bi | undefined) => string;
  n: (v: number, opts?: Intl.NumberFormatOptions) => string;
};

const AppCtx = createContext<Ctx | null>(null);

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside provider");
  return c;
}

function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center" aria-busy="true">
      <div className="flex flex-col items-center gap-4">
        <div className="flex gap-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="lamp on block w-5" style={{ animation: `pop-in .3s ${i * 0.12}s both` }} />
          ))}
        </div>
        <span className="sr-only">Loading</span>
      </div>
    </div>
  );
}

export function AppProvider({ children }: { children: ReactNode }) {
  const db = useDB();

  const value = useMemo<Ctx | null>(() => {
    if (!db) return null;
    const lang = db.settings.lang;
    const me = currentUser(db);
    return {
      db,
      me,
      lang,
      isAdmin: me.role === "admin" && !me.banned,
      t: (k, vars) => {
        // Format numeric vars with the chosen digit style.
        const v = vars ? Object.fromEntries(Object.entries(vars).map(([key, x]) => [key, typeof x === "number" ? fmtNum(x, lang, db.settings.digits) : x])) : undefined;
        return translate(lang, k, v);
      },
      b: (x) => bi(lang, x),
      n: (x, opts) => fmtNum(x, lang, db.settings.digits, opts),
    };
  }, [db]);

  const lang = db?.settings.lang;
  useEffect(() => {
    if (!lang) return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
  }, [lang]);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  if (!value) return <Splash />;
  return (
    <AppCtx.Provider value={value}>
      <FeedbackProvider>{children}</FeedbackProvider>
    </AppCtx.Provider>
  );
}
