import type { DictKey } from "./i18n";

export function timeAgo(ts: number, t: (k: DictKey) => string, n: (v: number) => string): string {
  const s = (Date.now() - ts) / 1000;
  if (s < 60) return t("justNow");
  if (s < 3600) return `${n(Math.floor(s / 60))} ${t("minAgo")}`;
  if (s < 86400) return `${n(Math.floor(s / 3600))} ${t("hrAgo")}`;
  return `${n(Math.floor(s / 86400))} ${t("dayAgo")}`;
}
