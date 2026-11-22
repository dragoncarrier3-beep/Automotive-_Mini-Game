"use client";

import { useCallback, useState } from "react";
import { BoardsPanel, CategoriesPanel, ImportPanel, Overview, PerformancePanel, PlayersPanel } from "@/components/admin/AdminPanels";
import { Questions } from "@/components/admin/Questions";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { switchToDemoAccount } from "@/lib/store";

const TABS = [
  { id: "overview", key: "tOverview", icon: "chart" },
  { id: "questions", key: "tQuestions", icon: "list" },
  { id: "import", key: "tImport", icon: "upload" },
  { id: "categories", key: "tCategories", icon: "layers" },
  { id: "players", key: "tPlayers", icon: "users" },
  { id: "boards", key: "tBoards", icon: "trophy" },
  { id: "performance", key: "tPerformance", icon: "gauge" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default function AdminPage() {
  const { isAdmin, t, me } = useApp();
  const [tab, setTab] = useState<TabId>(() => {
    const q = new URLSearchParams(window.location.search).get("tab");
    return q && TABS.some((x) => x.id === q) ? (q as TabId) : "overview";
  });
  const [newQ, setNewQ] = useState(false);

  const go = useCallback((id: string, opts?: { newQuestion?: boolean }) => {
    setTab(id as TabId);
    if (opts?.newQuestion) setNewQ(true);
    const u = new URL(window.location.href);
    u.searchParams.set("tab", id);
    window.history.replaceState(null, "", u);
  }, []);
  const opened = useCallback(() => setNewQ(false), []);

  if (!isAdmin) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-2 text-brand-hi">
          <Icon name="lock" size={30} />
        </span>
        <h1 className="text-2xl font-bold">{t("adminDenied")}</h1>
        <p className="leading-7 text-muted">{t("adminDeniedBody")}</p>
        <button className="btn border border-dashed border-demo/60 bg-[#1d1a08] text-demo" onClick={() => switchToDemoAccount("admin")}>
          <Icon name="shield" size={18} /> {t("enterAsAdmin")}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="section-title text-2xl">{t("adminTitle")}</h1>
        <span className="chip !border-brand/50 !text-red-200">
          <Icon name="shield" size={13} /> {me.displayName}
        </span>
      </div>
      <div className="scroll-x -mx-4 flex gap-1 border-b border-line px-4" role="tablist" aria-label={t("adminTitle")}>
        {TABS.map((x) => (
          <button key={x.id} role="tab" aria-selected={tab === x.id} aria-controls={`panel-${x.id}`} className="tab flex shrink-0 items-center gap-2 !rounded-b-none" onClick={() => go(x.id)}>
            <Icon name={x.icon} size={16} />
            {t(x.key)}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`}>
        {tab === "overview" && <Overview go={go} />}
        {tab === "questions" && <Questions openNew={newQ} onOpened={opened} />}
        {tab === "import" && <ImportPanel />}
        {tab === "categories" && <CategoriesPanel />}
        {tab === "players" && <PlayersPanel />}
        {tab === "boards" && <BoardsPanel />}
        {tab === "performance" && <PerformancePanel />}
      </div>
    </div>
  );
}
