"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { getMedia } from "@/lib/store";
import { Icon } from "./Icon";

/* ---------------- Modal ---------------- */

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const node = ref.current;
    const first = node?.querySelector<HTMLElement>("input,select,textarea,button:not([data-close])");
    (first ?? node)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab" && node) {
        const f = [...node.querySelectorAll<HTMLElement>("a,button,input,select,textarea,[tabindex]:not([tabindex='-1'])")].filter((x) => !x.hasAttribute("disabled"));
        if (!f.length) return;
        const [a, b] = [f[0], f[f.length - 1]];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          b.focus();
        } else if (!e.shiftKey && document.activeElement === b) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus?.();
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4 no-print" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`pop-in flex max-h-[92dvh] w-full flex-col rounded-t-2xl border border-line bg-surface shadow-2xl sm:rounded-2xl ${wide ? "sm:max-w-3xl" : "sm:max-w-md"}`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 id={titleId} className="text-lg font-bold">
            {title}
          </h2>
          <button data-close className="btn btn-quiet btn-sm -me-2" onClick={onClose} aria-label="close">
            <Icon name="x" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3 safe-bottom">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------------- Toasts & confirm ---------------- */

type Toast = { id: number; text: string; kind: "ok" | "err" | "info" };
type ConfirmReq = { text: string; ok: string; cancel: string; danger?: boolean; resolve: (v: boolean) => void };

const FeedbackCtx = createContext<{
  toast: (text: string, kind?: Toast["kind"]) => void;
  confirm: (text: string, labels: { ok: string; cancel: string; danger?: boolean }) => Promise<boolean>;
} | null>(null);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [req, setReq] = useState<ConfirmReq | null>(null);
  const toast = useCallback((text: string, kind: Toast["kind"] = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);
  const confirm = useCallback(
    (text: string, labels: { ok: string; cancel: string; danger?: boolean }) =>
      new Promise<boolean>((resolve) => setReq({ text, ...labels, resolve })),
    [],
  );
  const close = (v: boolean) => {
    req?.resolve(v);
    setReq(null);
  };
  return (
    <FeedbackCtx.Provider value={{ toast, confirm }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[80] flex flex-col items-center gap-2 px-4 no-print" aria-live="polite" role="status">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pop-in pointer-events-auto flex max-w-md items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold shadow-xl ${
              t.kind === "err" ? "border-bad/50 bg-[#2a0d0d] text-red-100" : t.kind === "info" ? "border-line bg-surface-2" : "border-ok/40 bg-[#0c2416] text-green-100"
            }`}
          >
            <Icon name={t.kind === "err" ? "info" : "check"} size={18} />
            {t.text}
          </div>
        ))}
      </div>
      <Modal
        open={!!req}
        onClose={() => close(false)}
        title={req?.ok ?? ""}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => close(false)}>
              {req?.cancel}
            </button>
            <button className={`btn ${req?.danger ? "btn-danger" : "btn-primary"}`} onClick={() => close(true)}>
              {req?.ok}
            </button>
          </>
        }
      >
        <p className="leading-7 text-muted">{req?.text}</p>
      </Modal>
    </FeedbackCtx.Provider>
  );
}

export function useFeedback() {
  const c = useContext(FeedbackCtx);
  if (!c) throw new Error("FeedbackProvider missing");
  return c;
}

/* ---------------- Segmented control ---------------- */

export function Seg<T extends string | number>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="scroll-x flex gap-1 rounded-xl border border-line bg-surface p-1">
      {options.map((o) => (
        <button key={String(o.value)} role="tab" aria-selected={o.value === value} className="tab flex-1" onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------- Misc ---------------- */

export function Empty({ icon = "info", text, action }: { icon?: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line px-6 py-10 text-center text-muted">
      <Icon name={icon} size={28} />
      <p className="max-w-sm leading-7">{text}</p>
      {action}
    </div>
  );
}

const HELMETS: Record<string, string> = {
  "helmet-red": "#e10600",
  "helmet-white": "#e9eaee",
  "helmet-blue": "#2563eb",
  "helmet-gold": "#f5c542",
  "helmet-green": "#16a34a",
  "helmet-purple": "#8b5cf6",
  "helmet-orange": "#f97316",
};
export const AVATAR_PRESETS = Object.keys(HELMETS);

export function Avatar({ value, size = 40, label }: { value: string; size?: number; label?: string }) {
  if (value.startsWith("media:")) {
    const src = getMedia(value.slice(6));
    if (src)
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={src} alt={label ?? ""} width={size} height={size} className="shrink-0 rounded-full border border-line object-cover" style={{ width: size, height: size }} />;
  }
  const c = HELMETS[value] ?? HELMETS["helmet-red"];
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className="shrink-0 rounded-full border border-line bg-surface-3" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path d="M6 25.5C6 15.5 12.5 9 21 9c7.5 0 13 5.2 13 12.5V28H11.5C8.4 28 6 27.2 6 25.5Z" fill={c} />
      <path d="M18.5 15.5H33c.6 0 1 .5 1 1V22H20.8c-1.4 0-2.6-1.1-2.6-2.5v-2.6c0-.8.1-1.4.3-1.4Z" fill="#0b0d12" opacity=".9" />
      <path d="M7 23.5c4 .8 9 1 14 .6" stroke="#fff" strokeOpacity=".55" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="card p-4">
      <div className="text-xs font-semibold text-muted">{label}</div>
      <div className="num mt-1 text-2xl font-bold">{value}</div>
      {sub && <div className="mt-1 text-xs text-muted">{sub}</div>}
    </div>
  );
}

export function Field({ label, error, hint, children, id }: { label: string; error?: string; hint?: string; children: ReactNode; id: string }) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-err`} className="mt-1 text-sm text-red-300" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-faint">{hint}</p>
      ) : null}
    </div>
  );
}
