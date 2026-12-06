"use client";

import {
  CalendarHeart,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Gift,
  Heart,
  MailOpen,
  MapPin,
  RotateCcw,
  Snowflake,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import CelebrationBurst from "@/components/CelebrationBurst";
import {
  calculateChristmasCountdown,
  calculateTimeTogetherBreakdown,
  type GiftData,
  getDefaultSurpriseReasons,
  THEMES,
  type ThemeId,
} from "@/types/gift";

interface GiftStorySectionsProps {
  gift: GiftData;
  nowTimestamp?: number;
  compact?: boolean;
  onReplaySplash: () => void;
}

interface ThemeVisualStyle {
  card: string;
  badge: string;
  accentText: string;
  softPanel: string;
  cta: string;
  divider: string;
  sealBg: string;
  surpriseButtonText: string;
}

const THEME_STORY_STYLES: Record<ThemeId, ThemeVisualStyle> = {
  hotwheels: {
    card: "bg-gradient-to-b from-[#0b1b35]/95 via-[#091224]/95 to-zinc-950/95 border-orange-500/35 shadow-orange-950/30",
    badge: "bg-orange-500/15 border-orange-400/35 text-orange-300",
    accentText: "text-orange-300",
    softPanel: "bg-sky-950/45 border-sky-400/20",
    cta: "from-sky-500 via-blue-600 to-orange-500 text-white shadow-orange-500/25",
    divider: "from-transparent via-orange-400/50 to-transparent",
    sealBg: "bg-gradient-to-br from-orange-500 to-red-600 text-white",
    surpriseButtonText: "Toca para activar el turbo sorpresa",
  },
  flores: {
    card: "bg-gradient-to-b from-[#211505]/95 via-[#160f06]/95 to-zinc-950/95 border-amber-400/35 shadow-amber-950/30",
    badge: "bg-amber-400/15 border-amber-400/35 text-amber-300",
    accentText: "text-amber-300",
    softPanel: "bg-amber-950/35 border-amber-400/20",
    cta: "from-amber-300 via-yellow-400 to-amber-500 text-zinc-950 shadow-amber-500/25",
    divider: "from-transparent via-amber-400/50 to-transparent",
    sealBg: "bg-gradient-to-br from-amber-300 to-orange-500 text-zinc-950",
    surpriseButtonText: "Toca para abrir una sorpresa",
  },
  aniversario: {
    card: "bg-gradient-to-b from-[#280814]/95 via-[#18060d]/95 to-zinc-950/95 border-rose-500/35 shadow-rose-950/30",
    badge: "bg-rose-500/15 border-rose-400/35 text-rose-200",
    accentText: "text-rose-300",
    softPanel: "bg-rose-950/40 border-rose-400/20",
    cta: "from-rose-500 via-pink-600 to-red-600 text-white shadow-rose-500/25",
    divider: "from-transparent via-rose-400/50 to-transparent",
    sealBg: "bg-gradient-to-br from-rose-500 to-red-700 text-white",
    surpriseButtonText: "Toca para descubrir tu sorpresa",
  },
  navidad: {
    card: "bg-gradient-to-b from-[#0a2918]/95 via-[#300a12]/95 to-zinc-950/95 border-amber-400/40 shadow-red-950/35",
    badge: "bg-amber-400/15 border-amber-300/40 text-amber-200",
    accentText: "text-amber-300",
    softPanel: "bg-black/35 border-amber-300/20",
    cta: "from-red-600 via-rose-600 to-amber-500 text-white shadow-red-600/30",
    divider: "from-transparent via-amber-400/60 to-transparent",
    sealBg: "bg-gradient-to-br from-red-600 to-amber-500 text-white",
    surpriseButtonText: "Toca para abrir tus 3 deseos navideños",
  },
};

/**
 * Smoothly animates a number from 0 to target once active (60fps ease-out cubic).
 */
function AnimatedNumber({
  target,
  active,
  formatLocale = false,
}: {
  target: number;
  active: boolean;
  formatLocale?: boolean;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!active || target <= 0) {
      setDisplay(target);
      return;
    }

    let rafId = 0;
    const duration = 900;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - (1 - progress) ** 3;
      setDisplay(Math.round(target * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, active]);

  return <>{formatLocale ? display.toLocaleString("es-PE") : display}</>;
}

/**
 * Lightweight IntersectionObserver reveal wrapper with optional visibility callback.
 */
function RevealBlock({
  children,
  id,
  className = "",
  onVisible,
}: {
  children: ReactNode;
  id?: string;
  className?: string;
  onVisible?: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      onVisible?.();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            onVisible?.();
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -20px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [onVisible]);

  return (
    <section
      id={id}
      ref={ref}
      className={`transition-all duration-700 ease-out ${
        visible
          ? "opacity-100 translate-y-0 scale-100"
          : "opacity-0 translate-y-7 scale-[0.98]"
      } ${className}`}
    >
      {children}
    </section>
  );
}

export default function GiftStorySections({
  gift,
  nowTimestamp,
  compact = false,
  onReplaySplash,
}: GiftStorySectionsProps) {
  const [historyVisible, setHistoryVisible] = useState(false);
  const [isLetterExpanded, setIsLetterExpanded] = useState(false);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [surpriseRevealed, setSurpriseRevealed] = useState(false);
  const [burstCycle, setBurstCycle] = useState(0);
  const [hugCount, setHugCount] = useState(0);

  const themeMeta = THEMES[gift.theme];
  const style = THEME_STORY_STYLES[gift.theme];
  const isNavidad = gift.theme === "navidad";
  const senderDisplay = gift.senderName.trim() || "Alguien que te quiere";
  const recipientDisplay = gift.recipientName.trim() || "ti";
  const relationDisplay = gift.recipientRelation?.trim() || "Persona especial";
  const locationDisplay = gift.locationName?.trim() || "";

  const timeInfo = calculateTimeTogetherBreakdown(gift.startDate, nowTimestamp);
  const xmasInfo = calculateChristmasCountdown(nowTimestamp);

  const rawMessage = gift.message.trim() || themeMeta.defaultMessage;
  const isLongLetter = rawMessage.length > 210;
  const shownLetter =
    isLongLetter && !isLetterExpanded
      ? `${rawMessage.slice(0, 200).trimEnd()}...`
      : rawMessage;

  // Build deduplicated photo gallery (1 to 3 photos, falling back to theme art if none uploaded)
  const uploadedPhotos = [
    gift.imageUrl,
    ...(Array.isArray(gift.galleryImages) ? gift.galleryImages : []),
  ].filter(
    (url, idx, arr): url is string =>
      Boolean(url?.trim()) && arr.indexOf(url) === idx,
  );
  const galleryPhotos =
    uploadedPhotos.length > 0
      ? uploadedPhotos.slice(0, 3)
      : [themeMeta.defaultImageSvg];
  const hasMultiplePhotos = galleryPhotos.length > 1;
  const safePhotoIdx =
    activePhotoIdx >= galleryPhotos.length ? 0 : activePhotoIdx;

  // Merge user-written surprise reasons with theme defaults (slot by slot)
  const defaultReasons = getDefaultSurpriseReasons(
    gift.theme,
    recipientDisplay,
    timeInfo.totalDays,
    gift.recipientRelation,
  );
  const customReasons = Array.isArray(gift.surpriseReasons)
    ? gift.surpriseReasons
    : [];
  const finalReasons = [0, 1, 2].map((idx) => {
    const custom = customReasons[idx]?.trim();
    return custom || defaultReasons[idx];
  });

  const handleTriggerSurprise = () => {
    setSurpriseRevealed(true);
    setBurstCycle((c) => c + 1);
  };

  const handleSendHug = () => {
    setHugCount((c) => c + 1);
    setBurstCycle((c) => c + 1);
  };

  const scrollToStory = () => {
    const target = document.getElementById("historia-section");
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const cardPadding = compact ? "p-4" : "p-5 sm:p-6";

  return (
    <div className={compact ? "space-y-4 mt-4 relative" : "space-y-6 mt-5"}>
      {/* 60fps Canvas Confetti & Floating Emojis Engine (Never freezes!) */}
      <CelebrationBurst
        triggerKey={burstCycle}
        theme={gift.theme}
        mode="burst"
        contained={compact}
      />

      {/* Scroll Hint right under Hero ThemeCard */}
      <div className="flex flex-col items-center justify-center py-1">
        <button
          type="button"
          onClick={scrollToStory}
          className="inline-flex flex-col items-center gap-1 text-[11px] font-medium text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer group"
        >
          <span>
            {isNavidad
              ? "Desliza para abrir tu postal navideña"
              : "Desliza para leer nuestra historia"}
          </span>
          <ChevronDown className="w-4 h-4 animate-bounce text-amber-400/90" />
        </button>
      </div>

      {/* ======================================================= */}
      {/* SECTION 2: NUESTRA HISTORIA / CUENTA REGRESIVA NAVIDAD  */}
      {/* ======================================================= */}
      <RevealBlock
        id="historia-section"
        onVisible={() => setHistoryVisible(true)}
      >
        {isNavidad ? (
          <div
            className={`rounded-3xl border backdrop-blur-xl shadow-2xl space-y-4 ${cardPadding} ${style.card}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold tracking-wider uppercase ${style.badge}`}
              >
                <Snowflake className="w-3 h-3" />
                <span>Espíritu Navideño</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-[10px] font-bold">
                {relationDisplay}
              </span>
            </div>

            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-widest text-amber-200/80">
                Edición Especial de Temporada
              </p>
              <h2
                className={`font-serif font-bold text-white leading-snug ${
                  compact ? "text-lg" : "text-xl sm:text-2xl"
                }`}
              >
                {xmasInfo.headline}
              </h2>
            </div>

            {/* Christmas + New Year Countdown Cards */}
            <div className="grid grid-cols-2 gap-2.5">
              <div
                className={`rounded-2xl border py-3.5 px-3 text-center transition-transform duration-300 hover:scale-[1.03] ${style.softPanel}`}
              >
                <p
                  className={`font-black tabular-nums text-amber-300 leading-none ${
                    compact ? "text-2xl" : "text-3xl"
                  }`}
                >
                  {xmasInfo.isChristmasDay ? (
                    "🎄"
                  ) : (
                    <AnimatedNumber
                      target={xmasInfo.daysUntilChristmas}
                      active={historyVisible}
                    />
                  )}
                </p>
                <p className="text-[10px] uppercase tracking-wider text-zinc-300 font-semibold mt-1.5">
                  {xmasInfo.isChristmasDay
                    ? "¡Es hoy!"
                    : xmasInfo.daysUntilChristmas === 1
                      ? "Día para Navidad"
                      : "Días para Navidad"}
                </p>
              </div>

              <div
                className={`rounded-2xl border py-3.5 px-3 text-center transition-transform duration-300 hover:scale-[1.03] ${style.softPanel}`}
              >
                <p
                  className={`font-black tabular-nums text-emerald-300 leading-none ${
                    compact ? "text-2xl" : "text-3xl"
                  }`}
                >
                  <AnimatedNumber
                    target={xmasInfo.daysUntilNewYear}
                    active={historyVisible}
                  />
                </p>
                <p className="text-[10px] uppercase tracking-wider text-zinc-300 font-semibold mt-1.5">
                  Días para el {xmasInfo.nextYear}
                </p>
              </div>
            </div>

            <div
              className={`rounded-2xl border p-3.5 flex items-center gap-3 ${style.softPanel}`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 animate-heartbeat ${style.sealBg}`}
              >
                <Gift className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white leading-snug">
                  Un detalle hecho especialmente para ti
                </p>
                <p className="text-[11px] text-zinc-300">
                  {xmasInfo.sublabel} • Que la magia de estas fiestas te
                  acompañe siempre.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div
            className={`rounded-3xl border backdrop-blur-xl shadow-2xl space-y-4 ${cardPadding} ${style.card}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold tracking-wider uppercase ${style.badge}`}
              >
                <CalendarHeart className="w-3 h-3" />
                <span>Nuestra Historia</span>
              </span>
              <span
                className="text-lg animate-float-slow inline-block"
                aria-hidden="true"
              >
                {themeMeta.emoji}
              </span>
            </div>

            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-widest text-zinc-400">
                El comienzo de todo
              </p>
              <h2
                className={`font-serif font-bold text-white leading-snug ${
                  compact ? "text-lg" : "text-xl sm:text-2xl"
                }`}
              >
                {timeInfo.formattedStartDate}
              </h2>
            </div>

            {/* Years / Months / Days Animated Count-Up Breakdown */}
            <div className="grid grid-cols-3 gap-2">
              {[
                {
                  value: timeInfo.years,
                  label: timeInfo.years === 1 ? "Año" : "Años",
                },
                {
                  value: timeInfo.months,
                  label: timeInfo.months === 1 ? "Mes" : "Meses",
                },
                {
                  value: timeInfo.days,
                  label: timeInfo.days === 1 ? "Día" : "Días",
                },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className={`rounded-2xl border py-3 px-2 text-center transition-transform duration-300 hover:scale-[1.03] ${style.softPanel}`}
                >
                  <p
                    className={`font-black tabular-nums text-white leading-none ${
                      compact ? "text-xl" : "text-2xl sm:text-3xl"
                    }`}
                  >
                    <AnimatedNumber
                      target={unit.value}
                      active={historyVisible}
                    />
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold mt-1">
                    {unit.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Total Days + Dynamic Next Milestone Countdown */}
            <div
              className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${style.softPanel}`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 animate-heartbeat ${style.sealBg}`}
                >
                  <Trophy className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white leading-snug">
                    {timeInfo.isMilestoneToday
                      ? timeInfo.nextMilestoneLabel
                      : `Faltan ${timeInfo.daysUntilNextMilestone} ${
                          timeInfo.daysUntilNextMilestone === 1 ? "día" : "días"
                        }`}
                  </p>
                  <p className="text-[11px] text-zinc-400 truncate">
                    {timeInfo.isMilestoneToday
                      ? `${timeInfo.totalDays.toLocaleString("es-PE")} días escribiendo esta historia`
                      : timeInfo.nextMilestoneLabel}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span
                  className={`text-sm font-black tabular-nums block leading-none ${style.accentText}`}
                >
                  <AnimatedNumber
                    target={timeInfo.totalDays}
                    active={historyVisible}
                    formatLocale
                  />
                </span>
                <span className="text-[9px] uppercase tracking-wider text-zinc-500 font-semibold">
                  días total
                </span>
              </div>
            </div>
          </div>
        )}
      </RevealBlock>

      {/* ======================================================= */}
      {/* SECTION 3: CARTA / DEDICATORIA                          */}
      {/* ======================================================= */}
      <RevealBlock id="carta-section">
        <div
          className={`relative rounded-3xl border backdrop-blur-xl shadow-2xl overflow-hidden space-y-4 ${cardPadding} ${style.card}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold tracking-wider uppercase ${style.badge}`}
            >
              <MailOpen className="w-3 h-3" />
              <span>{isNavidad ? "Carta Navideña" : "Carta para ti"}</span>
            </span>
            <span
              className={`w-7 h-7 rounded-full flex items-center justify-center shadow animate-heartbeat ${style.sealBg}`}
              aria-hidden="true"
            >
              <Heart className="w-3.5 h-3.5 fill-current" />
            </span>
          </div>

          <div className="space-y-3">
            <p className={`text-sm font-serif italic ${style.accentText}`}>
              Para {recipientDisplay},
            </p>

            <div className="relative pl-3.5 border-l-2 border-white/20">
              <p
                className={`font-serif italic text-zinc-100 leading-relaxed whitespace-pre-line transition-all duration-300 ${
                  compact ? "text-sm" : "text-base sm:text-[17px]"
                }`}
              >
                “{shownLetter}”
              </p>
            </div>

            {isLongLetter && (
              <button
                type="button"
                onClick={() => setIsLetterExpanded((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-all active:scale-95 cursor-pointer ${style.badge}`}
              >
                {isLetterExpanded ? (
                  <>
                    <span>Ver menos</span>
                    <ChevronUp className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    <span>Leer carta completa</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </RevealBlock>

      {/* ======================================================= */}
      {/* SECTION 4: RECUERDOS (Ken Burns + Interactive Gallery)  */}
      {/* ======================================================= */}
      <RevealBlock id="recuerdos-section">
        <div
          className={`rounded-3xl border backdrop-blur-xl shadow-2xl space-y-4 ${cardPadding} ${style.card}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold tracking-wider uppercase ${style.badge}`}
            >
              <Camera className="w-3 h-3" />
              <span>Recuerdos</span>
            </span>
            <span className="text-[11px] font-mono text-zinc-400">
              {hasMultiplePhotos
                ? `${safePhotoIdx + 1} / ${galleryPhotos.length}`
                : "Recuerdo favorito"}
            </span>
          </div>

          {/* Framed Featured Photo with Smooth Ken Burns Motion */}
          <div
            className={`relative rounded-2xl overflow-hidden border ${
              gift.theme === "flores"
                ? "bg-[#fefce8] p-2.5 pb-8 border-amber-200/70 shadow-lg"
                : "bg-zinc-950 border-white/15 shadow-lg"
            }`}
          >
            <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-zinc-900">
              {/* biome-ignore lint/performance/noImgElement: Supports Supabase URLs, local compressed dataURLs, and inline SVG defaults */}
              <img
                key={galleryPhotos[safePhotoIdx]}
                src={galleryPhotos[safePhotoIdx]}
                alt={`Recuerdo ${safePhotoIdx + 1} de ${senderDisplay} y ${recipientDisplay}`}
                className="w-full h-full object-cover animate-ken-burns"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent pointer-events-none" />

              {hasMultiplePhotos && (
                <>
                  <button
                    type="button"
                    aria-label="Foto anterior"
                    onClick={() =>
                      setActivePhotoIdx((prev) =>
                        prev === 0 ? galleryPhotos.length - 1 : prev - 1,
                      )
                    }
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-zinc-950/75 hover:bg-zinc-950 text-white border border-white/20 flex items-center justify-center backdrop-blur-md transition-all active:scale-90 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Foto siguiente"
                    onClick={() =>
                      setActivePhotoIdx(
                        (prev) => (prev + 1) % galleryPhotos.length,
                      )
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-zinc-950/75 hover:bg-zinc-950 text-white border border-white/20 flex items-center justify-center backdrop-blur-md transition-all active:scale-90 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {/* Polaroid / Gallery Caption */}
            <div
              className={`flex items-center justify-between gap-2 ${
                gift.theme === "flores"
                  ? "pt-2.5 px-1 text-amber-950"
                  : "p-3 text-zinc-300"
              }`}
            >
              <p className="text-xs font-serif italic truncate">
                {uploadedPhotos.length > 0
                  ? hasMultiplePhotos
                    ? `Momento #${safePhotoIdx + 1} que guardo en el corazón`
                    : "Un instante que siempre llevaré conmigo"
                  : "Nuestra historia en imágenes"}
              </p>
              {locationDisplay && (
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-medium shrink-0 ${
                    gift.theme === "flores" ? "text-amber-800" : "text-zinc-400"
                  }`}
                >
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="max-w-[110px] truncate">
                    {locationDisplay.split(",")[0]}
                  </span>
                </span>
              )}
            </div>
          </div>

          {/* Thumbnail Selector when 2–3 photos exist */}
          {hasMultiplePhotos && (
            <div className="flex items-center justify-center gap-2 pt-0.5">
              {galleryPhotos.map((photoUrl, idx) => (
                <button
                  key={`${photoUrl.slice(0, 32)}-${idx}`}
                  type="button"
                  onClick={() => setActivePhotoIdx(idx)}
                  aria-label={`Ver recuerdo ${idx + 1}`}
                  className={`relative w-14 h-14 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                    safePhotoIdx === idx
                      ? "border-amber-400 scale-105 shadow-lg"
                      : "border-zinc-700/80 opacity-60 hover:opacity-100"
                  }`}
                >
                  {/* biome-ignore lint/performance/noImgElement: Dynamic user memory thumbnail */}
                  <img
                    src={photoUrl}
                    alt={`Miniatura ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </RevealBlock>

      {/* ======================================================= */}
      {/* SECTION 5: MOMENTO INTERACTIVO / SORPRESA               */}
      {/* ======================================================= */}
      <RevealBlock id="sorpresa-section">
        <div
          className={`relative rounded-3xl border backdrop-blur-xl shadow-2xl overflow-hidden text-center space-y-4 ${cardPadding} ${style.card}`}
        >
          <div className="flex items-center justify-center">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold tracking-wider uppercase ${style.badge}`}
            >
              <Sparkles className="w-3 h-3 animate-twinkle" />
              <span>
                {isNavidad ? "3 Deseos de Navidad" : "Momento Sorpresa"}
              </span>
            </span>
          </div>

          {!surpriseRevealed ? (
            <div className="space-y-3.5 py-1">
              <p className="text-xs text-zinc-300 max-w-xs mx-auto leading-relaxed">
                {isNavidad
                  ? "Preparé 3 deseos y agradecimientos especiales para ti en esta Navidad."
                  : "Guardé 3 motivos especiales por los que eres increíble para mí."}
              </p>
              <button
                type="button"
                onClick={handleTriggerSurprise}
                className={`inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-3 rounded-2xl font-bold text-xs sm:text-sm bg-gradient-to-r shadow-xl hover:brightness-105 active:scale-95 transition-all cursor-pointer animate-cta-hop shimmer-btn ${style.cta}`}
              >
                <Gift className="w-4 h-4 shrink-0" />
                <span>{style.surpriseButtonText}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3 text-left">
              <div className="space-y-2.5">
                {finalReasons.map((reason, idx) => (
                  <div
                    key={`reason-${idx + 1}`}
                    style={{ animationDelay: `${idx * 170}ms` }}
                    className={`rounded-2xl border p-3.5 flex items-start gap-3 animate-reason-reveal ${style.softPanel}`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5 shadow ${style.sealBg}`}
                    >
                      {idx + 1}
                    </span>
                    <p className="text-xs sm:text-sm text-zinc-100 leading-relaxed font-serif italic">
                      {reason}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={handleTriggerSurprise}
                  className={`inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full border text-xs font-semibold transition-all active:scale-95 cursor-pointer ${style.badge}`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Lanzar destellos otra vez ✨</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </RevealBlock>

      {/* ======================================================= */}
      {/* SECTION 6: CIERRE (Signature, Hug Burst & Love Stamp)   */}
      {/* ======================================================= */}
      <RevealBlock id="cierre-section">
        <div
          className={`relative rounded-3xl border backdrop-blur-xl shadow-2xl text-center space-y-4 overflow-hidden ${cardPadding} ${style.card}`}
        >
          {/* Decorative Twinkling Corner Stars */}
          <Sparkles
            className={`w-4 h-4 absolute top-4 left-5 animate-twinkle ${style.accentText}`}
            aria-hidden="true"
          />
          <Sparkles
            className={`w-3.5 h-3.5 absolute top-6 right-6 animate-twinkle ${style.accentText}`}
            style={{ animationDelay: "1.1s" }}
            aria-hidden="true"
          />

          <div
            className={`h-px w-24 mx-auto bg-gradient-to-r ${style.divider}`}
          />

          <div className="space-y-1">
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">
              {isNavidad ? "Con los mejores deseos" : "Con todo mi cariño"}
            </p>
            <p
              className={`font-serif italic font-bold text-white ${
                compact ? "text-2xl" : "text-3xl"
              }`}
            >
              {senderDisplay}
            </p>
          </div>

          {locationDisplay && (
            <div className="flex justify-center">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-medium ${style.softPanel} text-zinc-200`}
              >
                <MapPin
                  className={`w-3.5 h-3.5 shrink-0 ${style.accentText}`}
                />
                <span>{locationDisplay}</span>
              </span>
            </div>
          )}

          {/* Interactive Hug / Love Reaction Button */}
          <div className="pt-1">
            <button
              type="button"
              onClick={handleSendHug}
              className={`inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-full border text-xs font-bold transition-all active:scale-95 cursor-pointer ${style.badge}`}
            >
              <Heart className="w-3.5 h-3.5 fill-current animate-heartbeat" />
              <span>
                {hugCount === 0
                  ? isNavidad
                    ? `Enviar un abrazo navideño a ${senderDisplay}`
                    : `Enviar un abrazo a ${senderDisplay}`
                  : `¡${hugCount} ${hugCount === 1 ? "abrazo enviado" : "abrazos enviados"}! ${isNavidad ? "🎄" : "💖"}`}
              </span>
            </button>
          </div>

          <div className="pt-1 space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
              <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400 animate-heartbeat" />
              <span>
                {isNavidad
                  ? "¡Felices Fiestas! • Hecho con amor"
                  : "Hecho con amor"}
              </span>
            </p>
            <p className="text-[11px] font-mono text-zinc-500">
              {isNavidad
                ? `Edición Navidad ${xmasInfo.targetYear} • DetallesQR`
                : `Historia desde ${timeInfo.formattedStartDate}`}
            </p>
          </div>
        </div>

        {/* Replay Splash Button */}
        <div className="mt-4 flex items-center justify-center">
          <button
            type="button"
            onClick={onReplaySplash}
            className="inline-flex items-center gap-1.5 min-h-[38px] text-xs text-zinc-400 hover:text-zinc-200 transition-colors py-2 px-4 rounded-full hover:bg-zinc-900 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Ver pantalla de apertura</span>
          </button>
        </div>
      </RevealBlock>
    </div>
  );
}
