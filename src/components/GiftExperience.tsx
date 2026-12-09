"use client";

import { Gift, LockOpen, Music, Pause, Play, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import CelebrationBurst from "@/components/CelebrationBurst";
import GiftStorySections from "@/components/GiftStorySections";
import ThemeCard from "@/components/ThemeCard";
import { ambientAudio } from "@/lib/ambientAudio";
import { trackEvent } from "@/lib/analytics";
import {
  calculateDaysTogether,
  type GiftData,
  parseMusicUrl,
  resolveSongMetadataAndAudio,
  THEMES,
} from "@/types/gift";

interface GiftExperienceProps {
  gift: GiftData;
  /** Controlled open state (used by PhoneMockup preview tabs) */
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Controlled audio playback state (used in Builder so audio stops when changing steps) */
  isPlaying?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  /** Compact layout when rendered inside the iPhone Mockup */
  inMockup?: boolean;
}

/**
 * Plays a gentle warm Web Audio API chord upon user gesture ("Toca para abrir")
 * so unlocking the experience feels tactile without requiring external MP3 assets.
 */
function playUnlockChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 major arpeggio

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.09 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.75);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.8);
    });
  } catch {
    // Ignore audio context restrictions silently
  }
}

export default function GiftExperience({
  gift,
  isOpen: controlledIsOpen,
  onOpenChange,
  isPlaying: controlledIsPlaying,
  onPlayingChange,
  inMockup = false,
}: GiftExperienceProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  // Default to false inside the Builder mockup so music only plays when explicitly tested
  const [internalPlaying, setInternalPlaying] = useState(!inMockup);
  const [nowTimestamp, setNowTimestamp] = useState<number | undefined>(
    undefined,
  );
  const heroRef = useRef<HTMLDivElement>(null);
  const [showFloatingMusic, setShowFloatingMusic] = useState(false);
  const [unlockShowerKey, setUnlockShowerKey] = useState(0);

  useEffect(() => {
    setNowTimestamp(Date.now());
  }, []);

  const unlocked =
    controlledIsOpen !== undefined ? controlledIsOpen : internalOpen;

  // Show a compact floating music control pill when the recipient scrolls past the Hero card
  useEffect(() => {
    if (inMockup || !unlocked) {
      setShowFloatingMusic(false);
      return;
    }
    const heroEl = heroRef.current;
    if (!heroEl || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setShowFloatingMusic(!entry.isIntersecting);
        }
      },
      { threshold: 0.15 },
    );

    observer.observe(heroEl);
    return () => observer.disconnect();
  }, [inMockup, unlocked]);

  const setUnlocked = (next: boolean) => {
    if (onOpenChange) {
      onOpenChange(next);
    } else {
      setInternalOpen(next);
    }
  };

  const playing =
    controlledIsPlaying !== undefined ? controlledIsPlaying : internalPlaying;

  // Pre-resolve direct HTML5 audio while on the Splash screen so clicking "Toca para abrir"
  // starts playback immediately on the first frame (crucial for iOS/Android autoplay policies)
  useEffect(() => {
    if (!gift.musicUrl) return;
    resolveSongMetadataAndAudio(gift.musicUrl, gift.songTitle);
  }, [gift.musicUrl, gift.songTitle]);

  // On the standalone recipient page (/d/[slug]), pause global ambient music while the card's song plays
  useEffect(() => {
    if (inMockup) return;
    ambientAudio.setExternalAudioActive(unlocked && playing);
    return () => {
      ambientAudio.setExternalAudioActive(false);
    };
  }, [inMockup, unlocked, playing]);

  const setPlaying = (next: boolean) => {
    if (onPlayingChange) {
      onPlayingChange(next);
    } else {
      setInternalPlaying(next);
    }
  };

  const handleUnlock = () => {
    const parsedMusic = parseMusicUrl(gift.musicUrl);
    if (parsedMusic.provider === "none") {
      playUnlockChime();
    }
    trackEvent({
      eventType: inMockup ? "preview_open" : "gift_unlock",
      theme: gift.theme,
      label: inMockup ? "mockup_unlock" : gift.slug,
    });
    setUnlockShowerKey((k) => k + 1);
    setPlaying(true);
    setUnlocked(true);
  };

  const themeMeta = THEMES[gift.theme];
  const senderDisplay = gift.senderName.trim() || "Alguien especial";
  const recipientDisplay = gift.recipientName.trim() || "ti";
  const daysTogether = calculateDaysTogether(gift.startDate, nowTimestamp);

  const splashAccent =
    gift.theme === "hotwheels"
      ? {
          glow: "bg-orange-500/25",
          ring: "border-orange-400/40 bg-gradient-to-br from-sky-600/30 to-orange-500/30",
          btn: "from-sky-500 via-blue-600 to-orange-500 text-white shadow-orange-500/30",
          pill: "text-orange-300 border-orange-400/30 bg-orange-500/10",
        }
      : gift.theme === "flores"
        ? {
            glow: "bg-amber-400/25",
            ring: "border-amber-300/40 bg-gradient-to-br from-amber-400/25 to-yellow-500/20",
            btn: "from-amber-300 via-yellow-400 to-amber-500 text-zinc-950 shadow-amber-400/30",
            pill: "text-amber-300 border-amber-400/30 bg-amber-400/10",
          }
        : gift.theme === "navidad"
          ? {
              glow: "bg-red-600/25",
              ring: "border-amber-300/50 bg-gradient-to-br from-red-600/35 to-emerald-600/30",
              btn: "from-red-600 via-rose-600 to-amber-500 text-white shadow-red-600/30",
              pill: "text-amber-200 border-amber-300/40 bg-red-600/20",
            }
          : {
              glow: "bg-rose-500/25",
              ring: "border-rose-400/40 bg-gradient-to-br from-rose-500/25 to-red-600/25",
              btn: "from-rose-500 via-pink-600 to-red-600 text-white shadow-rose-500/30",
              pill: "text-rose-300 border-rose-400/30 bg-rose-500/10",
            };

  if (!unlocked) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center text-center px-6 ${
          inMockup ? "min-h-[590px] py-8" : "flex-1 pt-20 pb-10"
        } bg-zinc-950 overflow-hidden select-none`}
      >
        {/* Ambient Pulsing Glow */}
        <div
          className={`absolute w-72 h-72 rounded-full blur-3xl animate-pulse pointer-events-none ${splashAccent.glow}`}
        />

        {/* Top Intrigue Pill */}
        <div
          className={`relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border text-[11px] font-semibold tracking-wider uppercase mb-7 ${splashAccent.pill}`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>
            {gift.theme === "navidad"
              ? "Regalo Navideño Digital"
              : "Detalle Digital Exclusivo"}
          </span>
        </div>

        {/* Pulsing Gift Icon */}
        <div className="relative z-10 mb-8 flex items-center justify-center">
          <span
            className={`absolute inline-flex h-28 w-28 rounded-full opacity-35 animate-ping ${splashAccent.glow}`}
          />
          <div
            className={`relative w-24 h-24 rounded-3xl border flex items-center justify-center shadow-2xl backdrop-blur-md animate-pulse ${splashAccent.ring}`}
          >
            <span className="text-4xl" role="img" aria-label={themeMeta.name}>
              {themeMeta.emoji}
            </span>
            <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-zinc-900 border border-zinc-700 flex items-center justify-center shadow-lg">
              <Gift className="w-4 h-4 text-zinc-200" />
            </div>
          </div>
        </div>

        {/* Intrigue Copy */}
        <div className="relative z-10 max-w-xs space-y-2.5 mb-9">
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">
            Hola, {recipientDisplay}
          </p>
          <h1
            className={`font-serif font-bold text-zinc-50 leading-snug ${
              inMockup ? "text-xl" : "text-2xl sm:text-3xl"
            }`}
          >
            Tienes un detalle especial de{" "}
            <span className="underline decoration-wavy decoration-white/30 underline-offset-4">
              {senderDisplay}
            </span>
          </h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Sube el volumen de tu celular para vivir la experiencia completa con
            música.
          </p>
        </div>

        {/* Toca para abrir CTA */}
        <button
          type="button"
          onClick={handleUnlock}
          className={`relative z-10 group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full font-bold text-sm bg-gradient-to-r shadow-xl transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer animate-cta-hop shimmer-btn ${splashAccent.btn}`}
        >
          <LockOpen className="w-4 h-4 transition-transform group-hover:-rotate-12" />
          <span>Toca para abrir</span>
        </button>

        <p className="relative z-10 mt-6 text-[11px] text-zinc-500">
          Creado con amor en Grelly
        </p>
      </div>
    );
  }

  const floatingSongLabel = gift.songTitle?.trim() || themeMeta.defaultSong;

  return (
    <div
      className={`relative flex flex-col items-center ${
        inMockup
          ? "min-h-[590px] p-3.5 pb-6"
          : "flex-1 px-4 pt-20 pb-24 sm:pt-20 sm:pb-16"
      } bg-zinc-950`}
    >
      <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-500">
        {/* Confetti & Theme Emoji Shower when unlocking the gift */}
        <CelebrationBurst
          triggerKey={unlockShowerKey}
          theme={gift.theme}
          mode="shower"
          contained={inMockup}
        />

        {/* SECTION 1: HERO / PORTADA (Existing ThemeCard — keeps audio mounted seamlessly while scrolling) */}
        <div ref={heroRef}>
          <ThemeCard
            gift={gift}
            daysTogether={daysTogether}
            nowTimestamp={nowTimestamp}
            isPlaying={playing}
            onTogglePlay={() => setPlaying(!playing)}
            compact={inMockup}
          />
        </div>

        {/* SECTIONS 2–6: VERTICAL INTERACTIVE STORY EXPERIENCE */}
        <GiftStorySections
          gift={gift}
          nowTimestamp={nowTimestamp}
          compact={inMockup}
          onReplaySplash={() => {
            setPlaying(false);
            setUnlocked(false);
            if (!inMockup && typeof window !== "undefined") {
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }}
        />
      </div>

      {/* Floating Mini Music Control portaled to document.body at z-50 so it ALWAYS stays above SiteFooter */}
      {!inMockup &&
        showFloatingMusic &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-50 animate-in fade-in slide-in-from-bottom-3 duration-300">
            <button
              type="button"
              onClick={() => setPlaying(!playing)}
              aria-label={
                playing
                  ? "Pausar música del detalle"
                  : "Reproducir música del detalle"
              }
              className="inline-flex items-center gap-2 min-h-[40px] max-w-[200px] sm:max-w-[240px] pl-2 pr-3 py-1.5 rounded-full bg-zinc-900/95 hover:bg-zinc-800 border border-zinc-700/90 text-xs font-semibold text-zinc-100 backdrop-blur-xl shadow-2xl transition-all active:scale-95 cursor-pointer"
            >
              <span className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-zinc-950 flex items-center justify-center shrink-0 shadow">
                {playing ? (
                  <Pause className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </span>
              <Music className="w-3 h-3 text-amber-300 shrink-0" />
              <span className="truncate text-[11px]">{floatingSongLabel}</span>
            </button>
          </div>,
          document.body,
        )}
    </div>
  );
}
