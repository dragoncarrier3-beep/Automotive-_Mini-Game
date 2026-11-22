"use client";

import { useEffect, useRef, useState } from "react";
import { CarArt } from "@/lib/content/cars";
import { LogoArt } from "@/lib/content/logos";
import { getMedia } from "@/lib/store";
import type { Level, Media } from "@/lib/types";
import { useApp } from "../AppProvider";
import { Icon } from "../Icon";

const TILE_ORDER = [5, 0, 10, 3, 8, 1, 11, 6, 2, 9, 4, 7];

/**
 * Renders question media with difficulty effects:
 *  - logo:   L1 colour · L2 monochrome · L3 monochrome + cropped zoom
 *  - image:  L1 full · L2 progressive tile reveal · L3 zoom-out from a detail
 */
export function QuestionMedia({
  media,
  game,
  level,
  progress,
  revealed,
  originSeed,
  autoPlay,
}: {
  media: Media;
  game: string;
  level: Level;
  progress: number; // 0..1 elapsed fraction of the timer
  revealed: boolean;
  originSeed: number;
  autoPlay?: boolean;
}) {
  const { t } = useApp();
  const origins = ["20% 30%", "80% 30%", "25% 75%", "75% 70%", "50% 40%"];
  const origin = origins[originSeed % origins.length];

  if (media.kind === "none") return null;

  if (media.kind === "audio") return <AudioPrompt mediaId={media.mediaId} autoPlay={autoPlay} label={t("playAudio")} />;

  const isLogo = media.kind === "logo" || (media.kind === "image" && game === "logo");
  let inner: React.ReactNode;
  if (media.kind === "logo") inner = <LogoArt k={media.key} className="h-full w-full" />;
  else if (media.kind === "car") inner = <CarArt k={media.key} className="h-full w-full" />;
  else {
    const src = getMedia(media.mediaId);
    // eslint-disable-next-line @next/next/no-img-element
    inner = src ? <img src={src} alt="" className="h-full w-full object-contain" draggable={false} /> : <span className="text-sm text-muted">—</span>;
  }

  let style: React.CSSProperties = {};
  let tiles = 0;
  if (!revealed) {
    if (isLogo) {
      if (level >= 2) style.filter = "grayscale(1) brightness(1.5) contrast(1.1)";
      if (level === 3) style = { ...style, transform: "scale(1.9)", transformOrigin: origin };
    } else {
      if (level === 2) tiles = Math.max(0, 12 - (2 + Math.floor(progress * 12)));
      if (level === 3) style = { transform: `scale(${(2.6 - 1.6 * Math.min(1, progress * 1.15)).toFixed(3)})`, transformOrigin: origin, transition: "transform .25s linear" };
    }
  }
  const hidden = new Set(TILE_ORDER.slice(12 - tiles));

  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-line bg-[radial-gradient(ellipse_at_center,#1d2129,#0b0c0f_70%)]">
      <div className={`absolute inset-0 flex items-center justify-center ${isLogo ? "p-[9%]" : "p-[3%]"}`} style={{ transition: "filter .3s, transform .3s", ...style }}>
        {inner}
      </div>
      {tiles > 0 && (
        <div className="absolute inset-0 grid grid-cols-4 grid-rows-3" aria-hidden="true">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className={`border border-black/40 transition-opacity duration-300 ${hidden.has(i) ? "bg-[#14161b] opacity-100" : "opacity-0"}`} />
          ))}
        </div>
      )}
    </div>
  );
}

function AudioPrompt({ mediaId, autoPlay, label }: { mediaId: string; autoPlay?: boolean; label: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const src = getMedia(mediaId);
  useEffect(() => {
    if (autoPlay && ref.current) ref.current.play().catch(() => {});
  }, [autoPlay, mediaId]);
  return (
    <div className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-4 rounded-2xl border border-line bg-[radial-gradient(ellipse_at_center,#14233a,#0b0c0f_70%)]">
      <div className="flex h-16 items-end gap-1" aria-hidden="true">
        {Array.from({ length: 18 }).map((_, i) => (
          <span key={i} className="w-1.5 rounded bg-sky-400/80" style={{ height: `${20 + Math.abs(Math.sin(i * 0.9)) * 70}%`, opacity: playing ? 1 : 0.4, transition: "opacity .3s" }} />
        ))}
      </div>
      <button className="btn btn-primary" onClick={() => ref.current?.play().catch(() => {})}>
        <Icon name="play" size={18} /> {label}
      </button>
      {src && <audio ref={ref} src={src} preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />}
    </div>
  );
}
