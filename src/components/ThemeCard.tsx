"use client";

import {
  CalendarHeart,
  Clock,
  Flame,
  Flower2,
  Gift,
  Heart,
  Music,
  Pause,
  Play,
  Snowflake,
  Sparkles,
  Trophy,
  Volume2,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  calculateChristmasCountdown,
  formatSecondsToMmSs,
  type GiftData,
  getCachedResolvedSongAudio,
  parseMusicUrl,
  type ResolvedSongAudio,
  resolveSongMetadataAndAudio,
  THEMES,
} from "@/types/gift";

interface ThemeCardProps {
  gift: GiftData;
  daysTogether: number;
  nowTimestamp?: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  compact?: boolean;
}

export default function ThemeCard({
  gift,
  daysTogether,
  nowTimestamp,
  isPlaying,
  onTogglePlay,
  compact = false,
}: ThemeCardProps) {
  const themeMeta = THEMES[gift.theme];
  const displayImage = gift.imageUrl || themeMeta.defaultImageSvg;
  const recipient = gift.recipientName.trim() || "Persona Especial";
  const sender = gift.senderName.trim() || "Alguien que te quiere";
  const fullDedication = gift.message.trim() || themeMeta.defaultMessage;
  const dedication =
    fullDedication.length > 165
      ? `${fullDedication.slice(0, 160).trimEnd()}…`
      : fullDedication;
  const songLabel = gift.songTitle?.trim() || themeMeta.defaultSong;

  if (gift.theme === "hotwheels") {
    return (
      <div className="relative w-full max-w-md mx-auto rounded-[28px] overflow-hidden border-2 border-sky-400/50 bg-gradient-to-b from-sky-900 via-blue-950 to-zinc-950 shadow-[0_20px_60px_-15px_rgba(249,115,22,0.45)] text-white">
        {/* Collector Peg Hook Cutout (Blister Pack Authentic Detail) */}
        <div className="pt-3 pb-1 flex flex-col items-center bg-gradient-to-r from-sky-600 via-blue-600 to-sky-500 border-b-4 border-orange-500 relative overflow-hidden">
          <div className="w-14 h-3.5 rounded-full bg-zinc-950/90 border border-sky-300/40 shadow-inner mb-2" />

          {/* Diagonal Racing Stripes */}
          <div className="absolute -right-8 top-0 bottom-0 w-24 bg-gradient-to-b from-orange-500 to-red-600 -skew-x-12 opacity-90 pointer-events-none" />

          <div className="relative z-10 flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-orange-500 text-[10px] font-black tracking-widest uppercase text-zinc-950 shadow">
            <Flame className="w-3 h-3 fill-zinc-950" />
            <span>{themeMeta.badgeText}</span>
          </div>

          <h2
            className={`${compact ? "text-xl" : "text-2xl"} relative z-10 mt-1.5 mb-2 font-black italic tracking-wider uppercase text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-amber-300 to-orange-400 drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)] px-4 text-center`}
          >
            PARA {recipient}
          </h2>
        </div>

        <div className={`${compact ? "p-4 space-y-3.5" : "p-5 space-y-4"}`}>
          {/* Molded Plastic Blister Window Frame */}
          <div className="relative mx-auto aspect-square w-full max-w-[260px] rounded-2xl p-2 bg-gradient-to-br from-white/30 via-sky-200/10 to-orange-500/20 border-2 border-white/40 shadow-[inset_0_2px_12px_rgba(255,255,255,0.45),0_12px_25px_rgba(0,0,0,0.6)]">
            <div className="relative w-full h-full rounded-xl overflow-hidden bg-zinc-900 border border-sky-300/30">
              <Image
                src={displayImage}
                alt={`Detalle para ${recipient}`}
                fill
                unoptimized
                className="object-cover"
              />
              {/* Plastic Blister Gloss Reflection */}
              <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/25 pointer-events-none" />
              <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-red-600/95 border border-yellow-300/70 text-[10px] font-black italic tracking-wider uppercase shadow">
                SERIE #01
              </div>
            </div>
          </div>

          {/* Dedication Card */}
          <div className="rounded-2xl bg-zinc-950/75 border border-sky-500/30 p-3.5 text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-500 via-orange-500 to-red-600" />
            <p
              className={`font-serif italic text-zinc-100 leading-relaxed ${compact ? "text-xs" : "text-sm"}`}
            >
              “{dedication}”
            </p>
            <p className="mt-2 text-[11px] font-bold uppercase tracking-widest text-orange-400">
              — Con cariño, {sender}
            </p>
          </div>

          {/* Telemetry Days Counter */}
          <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-orange-600/25 via-red-600/20 to-sky-600/25 border border-orange-500/40 px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-orange-500/20 text-orange-400">
                <Trophy className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-sky-200/80 font-semibold">
                  Kilometraje juntos
                </p>
                <p className="text-xs text-zinc-300">
                  Desde {gift.startDate || "el día uno"}
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xl font-black italic text-amber-300 tabular-nums">
                {daysTogether}
              </span>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-orange-300">
                días juntos
              </span>
            </div>
          </div>

          {/* Music Player (Spotify / YouTube / Simulated) */}
          <MusicPlayerBar
            gift={gift}
            isPlaying={isPlaying}
            onTogglePlay={onTogglePlay}
            songLabel={songLabel}
            accentClass="bg-orange-500 hover:bg-orange-400 text-zinc-950"
            barColorClass="bg-orange-400"
            containerClass="bg-sky-950/80 border-sky-400/30"
          />
        </div>
      </div>
    );
  }

  if (gift.theme === "flores") {
    return (
      <div className="relative w-full max-w-md mx-auto rounded-[28px] overflow-hidden border border-amber-300/40 bg-gradient-to-b from-amber-950 via-zinc-900 to-zinc-950 shadow-[0_20px_60px_-15px_rgba(245,158,11,0.35)] text-zinc-100">
        {/* Warm Sunbeam Ambient Glow */}
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-44 rounded-full bg-amber-400/25 blur-3xl pointer-events-none" />

        <div
          className={`relative z-10 ${compact ? "p-4 space-y-3.5" : "p-5 space-y-4"}`}
        >
          {/* Top Spring Header */}
          <div className="text-center space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/35 text-amber-300 text-[10px] font-semibold tracking-widest uppercase">
              <Flower2 className="w-3.5 h-3.5" />
              <span>{themeMeta.badgeText}</span>
            </div>
            <h2
              className={`font-serif font-bold text-amber-100 ${compact ? "text-xl" : "text-2xl"}`}
            >
              Para ti, {recipient} 🌻
            </h2>
          </div>

          {/* Authentic Polaroid Frame */}
          <div className="relative mx-auto w-full max-w-[265px] pt-2">
            {/* Washi Tape Accent */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -rotate-2 z-20 w-20 h-5 bg-amber-200/70 backdrop-blur-sm border border-amber-300/40 shadow-sm" />

            <div className="bg-[#fcfaf2] p-3 pb-7 rounded-sm shadow-[0_14px_30px_rgba(0,0,0,0.55)] rotate-[0.8deg] transition-transform duration-300 hover:rotate-0">
              <div className="relative aspect-square w-full overflow-hidden bg-amber-100">
                <Image
                  src={displayImage}
                  alt={`Polaroid para ${recipient}`}
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
              <p className="mt-3 text-center font-serif italic text-xs text-amber-950 font-medium">
                {sender} &amp; {recipient} • Siempre brillando ✨
              </p>
            </div>
          </div>

          {/* Elegant Dedication */}
          <div className="rounded-2xl bg-amber-500/10 border border-amber-400/25 p-4 text-center backdrop-blur-sm">
            <p
              className={`font-serif italic text-amber-50/95 leading-relaxed ${compact ? "text-xs" : "text-sm"}`}
            >
              “{dedication}”
            </p>
            <p className="mt-2 text-xs font-medium text-amber-300">
              Con todo mi cariño, {sender}
            </p>
          </div>

          {/* Days Counter */}
          <div className="flex items-center justify-between rounded-2xl bg-zinc-900/90 border border-amber-400/30 px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-xl bg-amber-400/15 text-amber-300">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-amber-200">
                  Floreciendo juntos
                </p>
                <p className="text-[11px] text-zinc-400">
                  Desde {gift.startDate || "nuestro inicio"}
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xl font-bold text-amber-300 tabular-nums">
                {daysTogether}
              </span>
              <span className="block text-[10px] uppercase tracking-wider text-amber-200/80">
                días juntos
              </span>
            </div>
          </div>

          {/* Music Player (Spotify / YouTube / Simulated) */}
          <MusicPlayerBar
            gift={gift}
            isPlaying={isPlaying}
            onTogglePlay={onTogglePlay}
            songLabel={songLabel}
            accentClass="bg-amber-400 hover:bg-amber-300 text-zinc-950"
            barColorClass="bg-amber-300"
            containerClass="bg-zinc-900/90 border-amber-400/25"
          />
        </div>
      </div>
    );
  }

  if (gift.theme === "navidad") {
    const xmas = calculateChristmasCountdown(nowTimestamp);
    const relationLabel = gift.recipientRelation?.trim() || "Persona especial";

    return (
      <div className="relative w-full max-w-md mx-auto rounded-[28px] overflow-hidden border border-amber-400/45 bg-gradient-to-b from-[#0b2b1a] via-[#3a0a12] to-zinc-950 shadow-[0_20px_60px_-15px_rgba(220,38,38,0.45)] text-zinc-100">
        {/* Festive Gold & Crimson Aura */}
        <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-64 h-44 rounded-full bg-amber-400/20 blur-3xl pointer-events-none" />
        <div className="absolute top-3 left-4 text-amber-200/40 pointer-events-none">
          <Snowflake className="w-5 h-5 animate-twinkle" />
        </div>
        <div className="absolute top-4 right-4 text-amber-200/40 pointer-events-none">
          <Snowflake
            className="w-4 h-4 animate-twinkle"
            style={{ animationDelay: "1.2s" }}
          />
        </div>

        <div
          className={`relative z-10 ${compact ? "p-4 space-y-3.5" : "p-5 space-y-4"}`}
        >
          {/* Header */}
          <div className="text-center space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/40 text-amber-200 text-[10px] font-bold tracking-widest uppercase">
              <Gift className="w-3 h-3 text-amber-300" />
              <span>Edición Navidad • {relationLabel}</span>
            </div>
            <h2
              className={`font-serif font-bold text-amber-50 ${compact ? "text-xl" : "text-2xl"}`}
            >
              ¡Feliz Navidad, {recipient}!
            </h2>
          </div>

          {/* Festive Framed Photo */}
          <div className="relative mx-auto aspect-square w-full max-w-[255px] rounded-3xl p-1.5 bg-gradient-to-br from-amber-300/70 via-red-500/50 to-emerald-500/60 shadow-[0_12px_30px_rgba(220,38,38,0.3)]">
            <div className="relative w-full h-full rounded-[20px] overflow-hidden bg-zinc-950">
              <Image
                src={displayImage}
                alt={`Postal navideña de ${sender} para ${recipient}`}
                fill
                unoptimized
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent pointer-events-none" />
              <div className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-red-600/95 border border-amber-300/70 text-[10px] font-bold tracking-wider uppercase text-amber-100 shadow">
                🎄 {xmas.targetYear}
              </div>
              <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] text-amber-100/95 font-medium">
                <span>Un regalo para ti</span>
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              </div>
            </div>
          </div>

          {/* Festive Dedication */}
          <div className="rounded-2xl bg-black/35 border border-amber-300/25 p-4 text-center backdrop-blur-sm">
            <p
              className={`font-serif italic text-amber-50 leading-relaxed ${compact ? "text-xs" : "text-sm"}`}
            >
              “{dedication}”
            </p>
            <p className="mt-2.5 text-xs font-medium text-amber-300">
              Con los mejores deseos, {sender} 🎄
            </p>
          </div>

          {/* Christmas Countdown Pill (Replaces romantic days-together counter!) */}
          <div className="flex items-center justify-between rounded-2xl bg-zinc-950/85 border border-emerald-500/35 px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-xl bg-emerald-500/20 text-emerald-300">
                <Snowflake className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-amber-100">
                  {xmas.isChristmasDay
                    ? "¡Hoy es Navidad!"
                    : xmas.isPostChristmasWeek
                      ? "Rumbo al Año Nuevo"
                      : "Cuenta regresiva navideña"}
                </p>
                <p className="text-[11px] text-zinc-400">{xmas.sublabel}</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xl font-bold text-amber-300 tabular-nums">
                {xmas.isChristmasDay
                  ? "🎄"
                  : xmas.isPostChristmasWeek
                    ? xmas.daysUntilNewYear
                    : xmas.daysUntilChristmas}
              </span>
              <span className="block text-[10px] uppercase tracking-wider text-emerald-300/90">
                {xmas.isChristmasDay ? "feliz día" : "días"}
              </span>
            </div>
          </div>

          {/* Music Player */}
          <MusicPlayerBar
            gift={gift}
            isPlaying={isPlaying}
            onTogglePlay={onTogglePlay}
            songLabel={songLabel}
            accentClass="bg-gradient-to-r from-red-600 to-amber-500 hover:brightness-110 text-white"
            barColorClass="bg-amber-300"
            containerClass="bg-zinc-950/90 border-amber-400/30"
          />
        </div>
      </div>
    );
  }

  // Default / "aniversario" romantic theme
  return (
    <div className="relative w-full max-w-md mx-auto rounded-[28px] overflow-hidden border border-rose-400/35 bg-gradient-to-b from-rose-950 via-zinc-950 to-zinc-950 shadow-[0_20px_60px_-15px_rgba(244,63,94,0.4)] text-zinc-100">
      {/* Romantic Aura */}
      <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-64 h-44 rounded-full bg-rose-500/25 blur-3xl pointer-events-none" />

      <div
        className={`relative z-10 ${compact ? "p-4 space-y-3.5" : "p-5 space-y-4"}`}
      >
        {/* Header */}
        <div className="text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-300 text-[10px] font-semibold tracking-widest uppercase">
            <Heart className="w-3 h-3 fill-rose-400 text-rose-400" />
            <span>{themeMeta.badgeText}</span>
          </div>
          <h2
            className={`font-serif font-bold text-rose-100 ${compact ? "text-xl" : "text-2xl"}`}
          >
            {sender} &amp; {recipient}
          </h2>
        </div>

        {/* Centered Framed Photo */}
        <div className="relative mx-auto aspect-square w-full max-w-[255px] rounded-3xl p-1.5 bg-gradient-to-br from-rose-300/50 via-pink-500/30 to-red-600/50 shadow-[0_12px_30px_rgba(225,29,72,0.3)]">
          <div className="relative w-full h-full rounded-[20px] overflow-hidden bg-zinc-900">
            <Image
              src={displayImage}
              alt={`Recuerdo de ${sender} y ${recipient}`}
              fill
              unoptimized
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-rose-950/60 via-transparent to-transparent pointer-events-none" />
            <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] text-rose-100/90 font-medium">
              <span>Nuestro momento</span>
              <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
            </div>
          </div>
        </div>

        {/* Romantic Serif Dedication */}
        <div className="rounded-2xl bg-rose-500/10 border border-rose-400/25 p-4 text-center backdrop-blur-sm">
          <p
            className={`font-serif italic text-rose-50 leading-relaxed ${compact ? "text-xs" : "text-sm"}`}
          >
            “{dedication}”
          </p>
          <p className="mt-2.5 text-xs font-medium text-rose-300">
            Siempre tuyo/a, {sender} ❤️
          </p>
        </div>

        {/* Days Together Counter */}
        <div className="flex items-center justify-between rounded-2xl bg-zinc-900/90 border border-rose-500/30 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-xl bg-rose-500/15 text-rose-400">
              <CalendarHeart className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-rose-200">
                Tiempo latiendo juntos
              </p>
              <p className="text-[11px] text-zinc-400">
                Desde {gift.startDate || "nuestro comienzo"}
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-xl font-bold text-rose-300 tabular-nums">
              {daysTogether}
            </span>
            <span className="block text-[10px] uppercase tracking-wider text-rose-300/80">
              días juntos
            </span>
          </div>
        </div>

        {/* Music Player (Spotify / YouTube / Simulated) */}
        <MusicPlayerBar
          gift={gift}
          isPlaying={isPlaying}
          onTogglePlay={onTogglePlay}
          songLabel={songLabel}
          accentClass="bg-rose-500 hover:bg-rose-400 text-white"
          barColorClass="bg-rose-400"
          containerClass="bg-zinc-900/90 border-rose-400/25"
        />
      </div>
    </div>
  );
}

interface MusicPlayerBarProps {
  gift: GiftData;
  isPlaying: boolean;
  onTogglePlay: () => void;
  songLabel: string;
  accentClass: string;
  barColorClass: string;
  containerClass: string;
}

function MusicPlayerBar({
  gift,
  isPlaying,
  onTogglePlay,
  songLabel,
  accentClass,
  barColorClass,
  containerClass,
}: MusicPlayerBarProps) {
  const [resolvedSong, setResolvedSong] = useState<ResolvedSongAudio | null>(
    () => getCachedResolvedSongAudio(gift.musicUrl),
  );

  const parsed = parseMusicUrl(gift.musicUrl);
  const startSec = Math.max(0, Math.floor(gift.musicStartSeconds ?? 0));
  const clipDuration = gift.musicClipDuration ?? 30;

  // Debounce startSec so dragging the slider in Step 4 seeks cleanly once settled
  const [settledStartSec, setSettledStartSec] = useState(startSec);
  useEffect(() => {
    const timer = setTimeout(() => {
      setSettledStartSec(startSec);
    }, 250);
    return () => clearTimeout(timer);
  }, [startSec]);

  // Automatically resolve YouTube / Spotify URLs to direct HTML5 <audio> (.m4a) stream
  // so songs play reliably on any mobile phone without YouTube "Video no disponible" blocks
  useEffect(() => {
    let isMounted = true;
    if (parsed.provider === "none" || !parsed.id) {
      setResolvedSong(null);
      return;
    }
    resolveSongMetadataAndAudio(gift.musicUrl, songLabel).then((res) => {
      if (isMounted) {
        setResolvedSong(res);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [gift.musicUrl, parsed.provider, parsed.id, songLabel]);

  const effectiveSongTitle =
    resolvedSong?.displayTitle && songLabel === THEMES[gift.theme].defaultSong
      ? resolvedSong.displayTitle
      : songLabel;

  const rangeLabel =
    clipDuration > 0
      ? `${formatSecondsToMmSs(startSec)} – ${formatSecondsToMmSs(startSec + clipDuration)}`
      : `Desde ${formatSecondsToMmSs(startSec)}`;

  // 1) If we resolved a direct HTML5 <audio> stream (works for YouTube & Spotify songs on all phones!)
  if (parsed.provider !== "none" && resolvedSong?.previewAudioUrl) {
    return (
      <div className={`rounded-2xl border p-2.5 space-y-2 ${containerClass}`}>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pausar música" : "Reproducir música"}
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform active:scale-95 shadow cursor-pointer ${accentClass}`}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-100 truncate">
              <Music className="w-3 h-3 shrink-0 opacity-80" />
              <span className="truncate">
                {isPlaying
                  ? effectiveSongTitle
                  : `En pausa • ${effectiveSongTitle}`}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-300">
                <Clock className="w-2.5 h-2.5" />
                {rangeLabel} • Fade In/Out
              </span>
            </div>
          </div>

          {/* Equalizer animation */}
          <div
            className="flex items-end gap-0.5 h-4 px-1 shrink-0"
            aria-hidden="true"
          >
            <span
              className={`w-1 h-full rounded-full origin-bottom ${barColorClass} ${
                isPlaying ? "animate-eq-1" : "scale-y-25"
              }`}
            />
            <span
              className={`w-1 h-full rounded-full origin-bottom ${barColorClass} ${
                isPlaying ? "animate-eq-2" : "scale-y-50"
              }`}
            />
            <span
              className={`w-1 h-full rounded-full origin-bottom ${barColorClass} ${
                isPlaying ? "animate-eq-3" : "scale-y-35"
              }`}
            />
            <span
              className={`w-1 h-full rounded-full origin-bottom ${barColorClass} ${
                isPlaying ? "animate-eq-4" : "scale-y-25"
              }`}
            />
          </div>
        </div>

        {isPlaying && (
          <DirectAudioFadePlayer
            key={`${resolvedSong.previewAudioUrl}-${settledStartSec}-${clipDuration}`}
            audioUrl={resolvedSong.previewAudioUrl}
            startSec={settledStartSec}
            clipDuration={clipDuration}
          />
        )}
      </div>
    );
  }

  // 2) Official Spotify IFrame API Player fallback
  if (parsed.provider === "spotify" && parsed.id) {
    const kind = parsed.spotifyKind || "track";

    return (
      <div className={`rounded-2xl border p-2.5 space-y-2 ${containerClass}`}>
        <div className="flex items-center justify-between gap-2 px-1 text-[11px]">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={
                isPlaying
                  ? "Detener reproductor Spotify"
                  : "Reproducir fragmento Spotify"
              }
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform active:scale-95 shadow cursor-pointer ${
                isPlaying
                  ? "bg-emerald-500 text-zinc-950"
                  : "bg-zinc-800 hover:bg-zinc-700 text-emerald-400"
              }`}
            >
              {isPlaying ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
              )}
            </button>
            <div className="min-w-0">
              <p className="font-semibold text-emerald-400 truncate">
                Spotify • {effectiveSongTitle}
              </p>
              <p className="text-[10px] text-zinc-400">
                {isPlaying
                  ? `Sonando desde ${formatSecondsToMmSs(settledStartSec)}`
                  : `Listo en ${formatSecondsToMmSs(startSec)} • Toca Play`}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono text-emerald-300 shrink-0">
            <Clock className="w-2.5 h-2.5" />
            {rangeLabel}
          </span>
        </div>

        {isPlaying && (
          <SpotifyControllerEmbed
            key={`${parsed.id}-${settledStartSec}-${clipDuration}`}
            spotifyKind={kind}
            spotifyId={parsed.id}
            startSec={settledStartSec}
            clipDuration={clipDuration}
          />
        )}
      </div>
    );
  }

  // 3) YouTube Custom Story-Clip Player fallback (no "Ver video" button, with Fade-In/Out!)
  if (parsed.provider === "youtube" && parsed.id) {
    return (
      <div className={`rounded-2xl border p-2.5 space-y-2 ${containerClass}`}>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pausar música" : "Reproducir música"}
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform active:scale-95 shadow cursor-pointer ${accentClass}`}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-100 truncate">
              <Music className="w-3 h-3 shrink-0 opacity-80" />
              <span className="truncate">
                {isPlaying
                  ? effectiveSongTitle
                  : `En pausa • ${effectiveSongTitle}`}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-300">
                <Clock className="w-2.5 h-2.5" />
                {rangeLabel} • Fade In/Out
              </span>
            </div>
          </div>

          {/* Equalizer animation */}
          <div
            className="flex items-end gap-0.5 h-4 px-1 shrink-0"
            aria-hidden="true"
          >
            <span
              className={`w-1 h-full rounded-full origin-bottom ${barColorClass} ${
                isPlaying ? "animate-eq-1" : "scale-y-25"
              }`}
            />
            <span
              className={`w-1 h-full rounded-full origin-bottom ${barColorClass} ${
                isPlaying ? "animate-eq-2" : "scale-y-50"
              }`}
            />
            <span
              className={`w-1 h-full rounded-full origin-bottom ${barColorClass} ${
                isPlaying ? "animate-eq-3" : "scale-y-35"
              }`}
            />
            <span
              className={`w-1 h-full rounded-full origin-bottom ${barColorClass} ${
                isPlaying ? "animate-eq-4" : "scale-y-25"
              }`}
            />
          </div>
        </div>

        {/* Only mounted while isPlaying === true */}
        {isPlaying && (
          <YouTubeClipEmbed
            key={`${parsed.id}-${settledStartSec}-${clipDuration}`}
            videoId={parsed.id}
            startSec={settledStartSec}
            clipDuration={clipDuration}
            songLabel={effectiveSongTitle}
          />
        )}
      </div>
    );
  }

  // 3) Default Simulated Music Player
  return (
    <div
      className={`rounded-2xl border p-2.5 flex items-center gap-3 ${containerClass}`}
    >
      <button
        type="button"
        onClick={onTogglePlay}
        aria-label={isPlaying ? "Pausar música" : "Reproducir música"}
        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform active:scale-95 shadow cursor-pointer ${accentClass}`}
      >
        {isPlaying ? (
          <Pause className="w-4 h-4 fill-current" />
        ) : (
          <Play className="w-4 h-4 fill-current ml-0.5" />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-100 truncate">
          <Music className="w-3 h-3 shrink-0 opacity-80" />
          <span className="truncate">
            {isPlaying ? "Reproduciendo canción especial" : "Canción en pausa"}
          </span>
        </div>
        <p className="text-[10px] text-zinc-400 truncate mt-0.5">{songLabel}</p>
      </div>

      {/* Equalizer animation */}
      <div
        className="flex items-end gap-0.5 h-4 px-1 shrink-0"
        aria-hidden="true"
      >
        <span
          className={`w-1 h-full rounded-full origin-bottom ${barColorClass} ${
            isPlaying ? "animate-eq-1" : "scale-y-25"
          }`}
        />
        <span
          className={`w-1 h-full rounded-full origin-bottom ${barColorClass} ${
            isPlaying ? "animate-eq-2" : "scale-y-50"
          }`}
        />
        <span
          className={`w-1 h-full rounded-full origin-bottom ${barColorClass} ${
            isPlaying ? "animate-eq-3" : "scale-y-35"
          }`}
        />
        <span
          className={`w-1 h-full rounded-full origin-bottom ${barColorClass} ${
            isPlaying ? "animate-eq-4" : "scale-y-25"
          }`}
        />
        <Volume2 className="w-3.5 h-3.5 text-zinc-400 ml-1" />
      </div>
    </div>
  );
}

/**
 * Native HTML5 <audio> player with smooth Volume Fade-In (0 -> 100% over 2.5s)
 * and Volume Fade-Out (100% -> 0 over the last 2.5s before looping).
 */
function DirectAudioFadePlayer({
  audioUrl,
  startSec,
  clipDuration,
}: {
  audioUrl: string;
  startSec: number;
  clipDuration: number;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const FADE_SEC = 2.6;
    const MAX_VOL = 0.92;
    let effectiveStart = 0;
    let effectiveWindow = clipDuration > 0 ? clipDuration : 29;

    const initAndPlay = () => {
      const dur =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? audio.duration
          : 30;
      // If startSec is within the stream duration (with at least 6s left), use startSec;
      // otherwise map into the available chorus stream so it always plays a full clip.
      effectiveStart =
        startSec < dur - 7
          ? startSec
          : clipDuration > 0 && clipDuration < dur - 2
            ? Math.max(0, Math.min(dur - clipDuration, startSec % 12))
            : 0;
      effectiveWindow =
        clipDuration > 0
          ? Math.min(clipDuration, dur - effectiveStart)
          : dur - effectiveStart;

      audio.currentTime = effectiveStart;
      audio.volume = 0.01;
      audio.play().catch(() => {});
    };

    if (audio.readyState >= 1) {
      initAndPlay();
    } else {
      // Unlock audio element immediately within the user gesture ("Toca para abrir")
      // so mobile browsers (iOS Safari / Chrome Mobile) allow playback once metadata loads
      audio.volume = 0.01;
      audio.play().catch(() => {});
      audio.addEventListener("loadedmetadata", initAndPlay, { once: true });
    }

    const fadeTimer = setInterval(() => {
      if (!audio || audio.paused) return;
      const elapsed = Math.max(0, audio.currentTime - effectiveStart);
      const remaining = Math.max(0, effectiveWindow - elapsed);

      if (remaining <= 0.12 || audio.ended) {
        // Loop back to effectiveStart and reset volume to 0 for next Fade-In
        audio.currentTime = effectiveStart;
        audio.volume = 0.01;
        audio.play().catch(() => {});
        return;
      }

      let targetVol = MAX_VOL;
      if (elapsed < FADE_SEC) {
        // Smooth Fade-In (0 -> MAX_VOL)
        targetVol = Math.max(0.01, (elapsed / FADE_SEC) * MAX_VOL);
      } else if (remaining < FADE_SEC) {
        // Smooth Fade-Out (MAX_VOL -> 0)
        targetVol = Math.max(0.01, (remaining / FADE_SEC) * MAX_VOL);
      }

      audio.volume = Math.min(1, Math.max(0, targetVol));
    }, 80);

    return () => {
      clearInterval(fadeTimer);
      audio.pause();
    };
  }, [startSec, clipDuration]);

  return (
    <audio
      ref={audioRef}
      src={audioUrl}
      preload="auto"
      playsInline
      className="hidden"
    >
      <track kind="captions" />
    </audio>
  );
}

/**
 * YouTube Clip Embed fallback (audio-only) with Volume Fade-In (0 -> 100) and Fade-Out (100 -> 0)
 */
function YouTubeClipEmbed({
  videoId,
  startSec,
  clipDuration,
  songLabel,
}: {
  videoId: string;
  startSec: number;
  clipDuration: number;
  songLabel: string;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const cycleStartRef = useRef<number>(Date.now());

  const sendYtCommand = (func: string, args: unknown[] = []) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        JSON.stringify({
          event: "command",
          func,
          args,
        }),
        "*",
      );
    } catch {
      // Ignore postMessage errors
    }
  };

  const seekToStart = () => {
    cycleStartRef.current = Date.now();
    sendYtCommand("setVolume", [0]);
    sendYtCommand("seekTo", [startSec, true]);
    sendYtCommand("playVideo", []);
  };

  useEffect(() => {
    const windowDuration = clipDuration > 0 ? clipDuration : 30;
    const FADE_SEC = 2.6;

    const fadeInterval = setInterval(() => {
      const elapsedSec = (Date.now() - cycleStartRef.current) / 1000;
      const remainingSec = windowDuration - elapsedSec;

      if (clipDuration > 0 && remainingSec <= 0) {
        seekToStart();
        return;
      }

      let vol = 100;
      if (elapsedSec < FADE_SEC) {
        vol = Math.round((elapsedSec / FADE_SEC) * 100);
      } else if (clipDuration > 0 && remainingSec < FADE_SEC) {
        vol = Math.max(0, Math.round((remainingSec / FADE_SEC) * 100));
      }
      sendYtCommand("setVolume", [Math.min(100, Math.max(0, vol))]);
    }, 200);

    return () => clearInterval(fadeInterval);
  });

  const ytParams = new URLSearchParams({
    autoplay: "1",
    start: String(startSec),
    enablejsapi: "1",
    playsinline: "1",
    rel: "0",
    modestbranding: "1",
  });
  const ytEmbedUrl = `https://www.youtube.com/embed/${videoId}?${ytParams.toString()}`;

  return (
    <div className="w-px h-px overflow-hidden opacity-0 pointer-events-none absolute">
      <iframe
        ref={iframeRef}
        key={`${videoId}-${startSec}-${reloadCount}`}
        src={ytEmbedUrl}
        title={`Audio de ${songLabel}`}
        width="200"
        height="200"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        onLoad={() => {
          cycleStartRef.current = Date.now();
          sendYtCommand("setVolume", [0]);
          if (startSec > 0) {
            setTimeout(() => {
              seekToStart();
            }, 300);
          }
        }}
        onError={() => setReloadCount((c) => c + 1)}
        className="border-0 w-[200px] h-[200px]"
      />
    </div>
  );
}

interface SpotifyEmbedController {
  play: () => void;
  pause: () => void;
  seek: (seconds: number) => void;
  destroy: () => void;
  addListener: (
    event: string,
    cb: (e: {
      data?: { position?: number; duration?: number; isPaused?: boolean };
    }) => void,
  ) => void;
}

interface SpotifyIframeApi {
  createController: (
    element: HTMLElement,
    options: { uri: string; width: string; height: number },
    callback: (controller: SpotifyEmbedController) => void,
  ) => void;
}

declare global {
  interface Window {
    SpotifyIframeApi?: SpotifyIframeApi;
    onSpotifyIframeApiReady?: (api: SpotifyIframeApi) => void;
  }
}

/**
 * Uses Spotify's official IFrame API (EmbedController) to seek to `startSec`,
 * enforce the selected fragment window, and destroy cleanly on unmount.
 */
function SpotifyControllerEmbed({
  spotifyKind,
  spotifyId,
  startSec,
  clipDuration,
}: {
  spotifyKind: "track" | "album" | "playlist";
  spotifyId: string;
  startSec: number;
  clipDuration: number;
}) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let controllerInstance: SpotifyEmbedController | null = null;
    let isCancelled = false;
    let hasInitialSeeked = false;

    const initController = (api: SpotifyIframeApi) => {
      if (isCancelled || !mountRef.current) return;
      api.createController(
        mountRef.current,
        {
          uri: `spotify:${spotifyKind}:${spotifyId}`,
          width: "100%",
          height: 80,
        },
        (controller) => {
          if (isCancelled) {
            try {
              controller.destroy();
            } catch {
              // Ignore
            }
            return;
          }
          controllerInstance = controller;

          controller.addListener("ready", () => {
            if (startSec > 0) {
              controller.seek(startSec);
            }
            controller.play();
          });

          controller.addListener("playback_update", (e) => {
            const posMs = e.data?.position ?? 0;
            const durMs = e.data?.duration ?? 0;
            const posSec = posMs / 1000;
            const durSec = durMs / 1000;

            if (durSec <= 0) return;

            // If Spotify is in 30-second unauthenticated preview mode (durSec <= 32),
            // clamp target start within [0, durSec - 8] so it never overflows and resets to 0!
            const effectiveStart =
              durSec <= 32
                ? Math.min(startSec, Math.max(0, Math.floor(durSec - 10)))
                : startSec;

            if (
              !hasInitialSeeked &&
              effectiveStart > 0 &&
              posSec < effectiveStart - 0.8
            ) {
              hasInitialSeeked = true;
              controller.seek(effectiveStart);
              return;
            }

            if (
              clipDuration > 0 &&
              durSec > effectiveStart + 4 &&
              posSec >= effectiveStart + clipDuration
            ) {
              controller.seek(effectiveStart);
            }
          });
        },
      );
    };

    if (typeof window !== "undefined") {
      if (window.SpotifyIframeApi) {
        initController(window.SpotifyIframeApi);
      } else {
        const prevReady = window.onSpotifyIframeApiReady;
        window.onSpotifyIframeApiReady = (api: SpotifyIframeApi) => {
          window.SpotifyIframeApi = api;
          if (prevReady) prevReady(api);
          initController(api);
        };

        const existingScript = document.getElementById("spotify-iframe-api-js");
        if (!existingScript) {
          const script = document.createElement("script");
          script.id = "spotify-iframe-api-js";
          script.src = "https://open.spotify.com/embed/iframe-api/v1";
          script.async = true;
          document.body.appendChild(script);
        }
      }
    }

    return () => {
      isCancelled = true;
      if (controllerInstance) {
        try {
          controllerInstance.destroy();
        } catch {
          // Ignore destroy errors
        }
      }
    };
  }, [spotifyKind, spotifyId, startSec, clipDuration]);

  return (
    <div className="rounded-xl overflow-hidden bg-zinc-950 h-[80px] w-full">
      <div ref={mountRef} className="w-full h-[80px]" />
    </div>
  );
}
