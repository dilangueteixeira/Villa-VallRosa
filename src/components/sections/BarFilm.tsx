"use client";

import { useEffect, useRef, useState } from "react";

export function BarFilm({ locale }: { locale: "pt" | "en" }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPlayback = () => {
      if (motionPreference.matches) {
        video.pause();
        return;
      }
      void video.play().catch(() => undefined);
    };

    syncPlayback();
    motionPreference.addEventListener("change", syncPlayback);
    return () => motionPreference.removeEventListener("change", syncPlayback);
  }, []);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => undefined);
    else video.pause();
  };

  return (
    <div className="group relative h-full w-full overflow-hidden bg-ink">
      <video
        ref={videoRef}
        muted
        loop
        playsInline
        preload="metadata"
        poster="/bar/bar-pordosol-2.jpeg"
        aria-label={locale === "pt" ? "Vídeo do bar e da esplanada" : "Video of the bar and terrace"}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.015]"
      >
        <source src="/bar/video-bar.mp4" type="video/mp4" />
      </video>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/45 via-transparent to-ink/10" aria-hidden="true" />
      <span className="absolute left-4 top-4 inline-flex items-center gap-2 border border-white/35 bg-ink/35 px-3 py-2 font-meta text-[9px] uppercase tracking-[.2em] text-white backdrop-blur-sm">
        <span className="h-1.5 w-1.5 rounded-full bg-champagne" aria-hidden="true" />
        Villa ValRosa
      </span>
      <button
        type="button"
        onClick={togglePlayback}
        aria-label={playing ? (locale === "pt" ? "Pausar vídeo" : "Pause video") : (locale === "pt" ? "Reproduzir vídeo" : "Play video")}
        aria-pressed={playing}
        className="absolute bottom-4 right-4 inline-flex h-10 min-w-10 items-center justify-center border border-white/55 bg-ink/45 px-3 font-meta text-[10px] uppercase tracking-[.14em] text-white backdrop-blur-sm transition-colors hover:bg-ink/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>
      </button>
    </div>
  );
}
