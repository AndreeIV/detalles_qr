"use client";

import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Gift,
  Globe2,
  Heart,
  ImagePlus,
  Loader2,
  LockOpen,
  MapPin,
  MessageSquareHeart,
  Music2,
  QrCode,
  Search,
  ShieldCheck,
  Smartphone,
  Snowflake,
  Sparkles,
  Trash2,
  User,
  Wand2,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import AmbientBackground from "@/components/AmbientBackground";
import BrandLogo, { InstagramIcon } from "@/components/BrandLogo";
import CouplesMapView from "@/components/CouplesMapView";
import InstagramPromoBanner from "@/components/InstagramPromoBanner";
import MusicFragmentSelector from "@/components/MusicFragmentSelector";
import PaymentModal from "@/components/PaymentModal";
import PhoneMockup from "@/components/PhoneMockup";
import { ambientAudio } from "@/lib/ambientAudio";
import { trackEvent } from "@/lib/analytics";
import { INSTAGRAM_PROMO } from "@/lib/yapeConfig";
import {
  CHRISTMAS_PRESET_SONGS,
  calculateChristmasCountdown,
  calculateDaysTogether,
  DEFAULT_DEMO_MUSIC_URL,
  DEFAULT_DEMO_SONG_TITLE,
  detectUserCity,
  formatSecondsToMmSs,
  type GiftData,
  getDefaultSurpriseReasons,
  getVisibleThemes,
  MAP_LOCATIONS,
  NAVIDAD_RELATIONS,
  THEMES,
  type ThemeId,
} from "@/types/gift";

/**
 * Compresses a selected local image file to a lightweight JPEG data URL
 * so previewing is instant and saving to localStorage for /d/[slug] works smoothly.
 */
function readAndCompressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Error al leer imagen"));
    reader.onload = () => {
      const result = reader.result as string;
      const img = new window.Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const MAX_SIDE = 900;
        let { width, height } = img;
        if (width > MAX_SIDE || height > MAX_SIDE) {
          if (width > height) {
            height = Math.round((height * MAX_SIDE) / width);
            width = MAX_SIDE;
          } else {
            width = Math.round((width * MAX_SIDE) / height);
            height = MAX_SIDE;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

interface WizardStepMeta {
  id: number;
  shortTitle: string;
  title: string;
  subtitle: string;
}

const WIZARD_STEPS: WizardStepMeta[] = [
  {
    id: 1,
    shortTitle: "Temática",
    title: "¿Qué estilo tendrá tu detalle?",
    subtitle:
      "Elige la temática viral que mejor conecte con tu persona favorita. Tu vista previa cambiará al instante.",
  },
  {
    id: 2,
    shortTitle: "Nombres",
    title: "¿De quién y para quién es?",
    subtitle:
      "Personaliza los protagonistas de esta historia para la pantalla de bloqueo y la firma de la tarjeta.",
  },
  {
    id: 3,
    shortTitle: "Dedicatoria",
    title: "Escribe un mensaje inolvidable",
    subtitle:
      "Dedícale unas palabras desde el corazón o inspírate con nuestras frases sugeridas según la temática.",
  },
  {
    id: 4,
    shortTitle: "Foto y Fecha",
    title: "Sube su mejor foto y fecha especial",
    subtitle:
      "Añade la fotografía central, el día en que empezó su historia para el contador y su canción especial.",
  },
  {
    id: 5,
    shortTitle: "Listo",
    title: "¡Todo listo para generar tu QR!",
    subtitle:
      "Revisa los datos de tu creación junto a la vista previa interactiva y activa tu enlace único.",
  },
];

export default function BuilderDashboardPage() {
  // Controls whether the user is on the Home Landing, Couples Map, or inside the Builder Wizard
  const [viewMode, setViewMode] = useState<"home" | "builder" | "map">("home");
  const [currentStep, setCurrentStep] = useState(1);

  const [theme, setTheme] = useState<ThemeId>("hotwheels");
  const [navidadEnabled, setNavidadEnabled] = useState(false);
  const [instagramPromoEnabled, setInstagramPromoEnabled] = useState(true);
  const [wantsIgPromo, setWantsIgPromo] = useState(false);
  const [recipientRelation, setRecipientRelation] = useState("Familia");
  const [senderName, setSenderName] = useState("Mateo");
  const [recipientName, setRecipientName] = useState("Valentina");
  const [locationName, setLocationName] = useState("Lima, Perú");
  const [hasCustomLocation, setHasCustomLocation] = useState(false);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [message, setMessage] = useState(THEMES.hotwheels.defaultMessage);
  const [hasCustomMessage, setHasCustomMessage] = useState(false);
  const [surpriseReasons, setSurpriseReasons] = useState<
    [string, string, string]
  >(["", "", ""]);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState<string | null>(null);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [startDate, setStartDate] = useState("2024-09-21");
  const [songTitle, setSongTitle] = useState(THEMES.hotwheels.defaultSong);
  const [hasCustomSong, setHasCustomSong] = useState(false);
  const [musicUrl, setMusicUrl] = useState("");
  const [musicStartSeconds, setMusicStartSeconds] = useState(45);
  const [musicClipDuration, setMusicClipDuration] = useState(30);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);

  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [paymentModalMode, setPaymentModalMode] = useState<"pay" | "recover">(
    "pay",
  );
  const [mobileTab, setMobileTab] = useState<"editor" | "preview">("editor");
  const [nowTimestamp, setNowTimestamp] = useState<number | undefined>(
    undefined,
  );

  const openPaymentModal = (mode: "pay" | "recover" = "pay") => {
    setPaymentModalMode(mode);
    setIsPaymentOpen(true);
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const hasUserPickedThemeRef = useRef(false);

  useEffect(() => {
    setNowTimestamp(Date.now());
    trackEvent({ eventType: "page_view", path: "/" });
    // Silently detect city by IP on initial load if the user hasn't edited it
    detectUserCity(false).then((detected) => {
      if (detected) {
        setLocationName((prev) => (prev === "Lima, Perú" ? detected : prev));
      }
    });
    // Check seasonal & promo settings controlled from /admin
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.instagramPromoEnabled === "boolean") {
          setInstagramPromoEnabled(data.instagramPromoEnabled);
        }
        if (data && typeof data.navidadEnabled === "boolean") {
          setNavidadEnabled(data.navidadEnabled);
          if (data.navidadEnabled && !hasUserPickedThemeRef.current) {
            const defaultXmasSong = CHRISTMAS_PRESET_SONGS[0];
            setTheme("navidad");
            setRecipientName((prev) =>
              prev === "Valentina" ? "Familia López" : prev,
            );
            setMessage((prev) =>
              prev === THEMES.hotwheels.defaultMessage
                ? NAVIDAD_RELATIONS[0].defaultMessage
                : prev,
            );
            setMusicUrl((prev) => prev || defaultXmasSong.url);
            setSongTitle((prev) =>
              prev === THEMES.hotwheels.defaultSong
                ? defaultXmasSong.title
                : prev,
            );
            setMusicStartSeconds(defaultXmasSong.startSeconds);
          }
        }
      })
      .catch(() => {
        // Keep seasonal theme hidden if network check fails
      });
  }, []);

  const handleDetectMyLocation = async () => {
    setIsDetectingLocation(true);
    const detected = await detectUserCity(true);
    if (detected) {
      setLocationName(detected);
      setHasCustomLocation(true);
    }
    setIsDetectingLocation(false);
  };

  // Automatically stop preview audio when opening payment modal or leaving the builder
  useEffect(() => {
    if (isPaymentOpen || viewMode !== "builder") {
      setIsPreviewPlaying(false);
    }
  }, [isPaymentOpen, viewMode]);

  // Pause global ambient background music whenever the song fragment preview is playing
  useEffect(() => {
    ambientAudio.setExternalAudioActive(isPreviewPlaying);
    return () => {
      ambientAudio.setExternalAudioActive(false);
    };
  }, [isPreviewPlaying]);

  const handleSelectTheme = (nextTheme: ThemeId) => {
    hasUserPickedThemeRef.current = true;
    trackEvent({ eventType: "theme_select", theme: nextTheme });
    setTheme(nextTheme);
    const isCurrentlyChristmasPreset = CHRISTMAS_PRESET_SONGS.some(
      (song) => song.url === musicUrl,
    );

    if (nextTheme === "navidad") {
      setRecipientName((prev) =>
        prev === "Valentina" ? "Familia López" : prev,
      );
      if (!hasCustomMessage) {
        const matchedRelation = NAVIDAD_RELATIONS.find(
          (r) => r.label === recipientRelation,
        );
        setMessage(
          matchedRelation?.defaultMessage || THEMES.navidad.defaultMessage,
        );
      }
      if (!musicUrl || !hasCustomSong) {
        const defaultXmasSong = CHRISTMAS_PRESET_SONGS[0];
        setMusicUrl(defaultXmasSong.url);
        setSongTitle(defaultXmasSong.title);
        setMusicStartSeconds(defaultXmasSong.startSeconds);
        setHasCustomSong(false);
      }
    } else {
      setRecipientName((prev) =>
        prev === "Familia López" ? "Valentina" : prev,
      );
      if (!hasCustomMessage) {
        setMessage(THEMES[nextTheme].defaultMessage);
      }
      if (isCurrentlyChristmasPreset) {
        setMusicUrl("");
        setMusicStartSeconds(45);
        setSongTitle(THEMES[nextTheme].defaultSong);
        setHasCustomSong(false);
      } else if (!hasCustomSong) {
        setSongTitle(THEMES[nextTheme].defaultSong);
      }
    }
  };

  const handleSelectNavidadRelation = (relationLabel: string) => {
    setRecipientRelation(relationLabel);
    if (!hasCustomMessage) {
      const matched = NAVIDAD_RELATIONS.find((r) => r.label === relationLabel);
      if (matched) {
        setMessage(matched.defaultMessage);
      }
    }
  };

  const handleStartBuilding = (initialTheme?: ThemeId, startAtStep = 1) => {
    if (initialTheme) {
      handleSelectTheme(initialTheme);
    }
    trackEvent({
      eventType: "builder_start",
      theme: initialTheme || theme,
      label: `step_${startAtStep}`,
    });
    ambientAudio.playWhooshSound();
    setCurrentStep(startAtStep);
    setViewMode("builder");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFileName(file.name);
    try {
      const dataUrl = await readAndCompressImage(file);
      setImageUrl(dataUrl);
    } catch {
      // Ignore invalid file read
    }
  };

  const handleRemoveImage = () => {
    setImageUrl(null);
    setImageFileName(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleAddGalleryImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const remainingSlots = Math.max(0, 2 - galleryImages.length);
    const selected = files.slice(0, remainingSlots);
    const compressedList: string[] = [];
    for (const file of selected) {
      try {
        const dataUrl = await readAndCompressImage(file);
        compressedList.push(dataUrl);
      } catch {
        // Skip invalid image
      }
    }
    if (compressedList.length > 0) {
      setGalleryImages((prev) => [...prev, ...compressedList].slice(0, 2));
    }
    if (galleryInputRef.current) {
      galleryInputRef.current.value = "";
    }
  };

  const handleRemoveGalleryImage = (index: number) => {
    setGalleryImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSurpriseReasonChange = (index: 0 | 1 | 2, value: string) => {
    setSurpriseReasons((prev) => {
      const next: [string, string, string] = [...prev];
      next[index] = value;
      return next;
    });
  };

  const handleFillSuggestedReasons = () => {
    setSurpriseReasons(
      getDefaultSurpriseReasons(
        theme,
        recipientName,
        daysTogether,
        theme === "navidad" ? recipientRelation : undefined,
      ),
    );
  };

  const isNavidad = theme === "navidad";
  const visibleThemes = getVisibleThemes(navidadEnabled);
  const christmasCountdown = calculateChristmasCountdown(nowTimestamp);

  const currentGift: GiftData = {
    slug: "vista-previa",
    theme,
    senderName,
    recipientName,
    recipientRelation: isNavidad ? recipientRelation : undefined,
    message,
    imageUrl,
    galleryImages,
    surpriseReasons,
    startDate,
    songTitle,
    musicUrl,
    musicStartSeconds,
    musicClipDuration,
    locationName,
  };

  const daysTogether = calculateDaysTogether(startDate, nowTimestamp);
  const activeThemeMeta = THEMES[theme];
  const stepMeta = WIZARD_STEPS[currentStep - 1];
  const activeStepTitle =
    currentStep === 4 && isNavidad
      ? "Sube tu foto y elige canción navideña"
      : stepMeta.title;
  const activeStepSubtitle =
    currentStep === 4 && isNavidad
      ? "Añade una foto especial, selecciona una canción navideña lista para sonar y deja que la cuenta regresiva al 25 de Diciembre funcione sola."
      : stepMeta.subtitle;
  const totalSteps = WIZARD_STEPS.length;
  const progressPercent = Math.round((currentStep / totalSteps) * 100);

  const goNext = () => {
    setIsPreviewPlaying(false);
    ambientAudio.playWhooshSound();
    setCurrentStep((prev) => {
      const next = Math.min(totalSteps, prev + 1);
      trackEvent({
        eventType: "builder_step",
        theme,
        label: `step_${next}`,
      });
      return next;
    });
  };

  const goPrev = () => {
    setIsPreviewPlaying(false);
    ambientAudio.playWhooshSound();
    setCurrentStep((prev) => Math.max(1, prev - 1));
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-zinc-950 text-zinc-100 overflow-x-clip">
      {/* Animated Ambient Background with Aurora Orbs & Floating Theme Particles */}
      <AmbientBackground theme={theme} />

      {/* Top SaaS Navbar */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("home")}
              className="flex items-center gap-2 sm:gap-3 text-left cursor-pointer group"
            >
              <BrandLogo className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 drop-shadow-[0_6px_16px_rgba(249,115,22,0.3)] group-hover:scale-105 transition-transform" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-base sm:text-lg tracking-tight text-white whitespace-nowrap">
                    Gre<span className="text-amber-400">lly</span>
                  </span>
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-zinc-800 text-zinc-300 border border-zinc-700">
                    Studio
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 hidden sm:block">
                  Micro-detalles digitales virales listos para regalar
                </p>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Recover QR Button (Always accessible in Navbar!) */}
            <button
              type="button"
              onClick={() => {
                trackEvent({ eventType: "cta_click", label: "recover_qr" });
                openPaymentModal("recover");
              }}
              className="inline-flex items-center justify-center gap-1.5 h-9 w-9 sm:w-auto sm:px-3 rounded-xl border bg-zinc-900/90 hover:bg-zinc-800 border-zinc-800 text-zinc-200 text-xs font-semibold transition-all cursor-pointer shrink-0 whitespace-nowrap"
              title="Recuperar un QR ya pagado"
              aria-label="Recuperar QR"
            >
              <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-amber-400 shrink-0" />
              <span className="hidden sm:inline">Recuperar QR</span>
            </button>

            {/* Global Couples Map Button (Always accessible in Navbar!) */}
            <button
              type="button"
              onClick={() =>
                setViewMode((prev) => {
                  const next = prev === "map" ? "home" : "map";
                  if (next === "map") {
                    trackEvent({ eventType: "cta_click", label: "map_open" });
                  }
                  return next;
                })
              }
              className={`inline-flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                viewMode === "map"
                  ? "bg-amber-400/15 border-amber-400/50 text-amber-300 shadow-lg shadow-amber-500/10"
                  : "bg-zinc-900/90 hover:bg-zinc-800 border-zinc-800 text-zinc-200"
              }`}
            >
              <Globe2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="sm:hidden">Mapa</span>
              <span className="hidden sm:inline">Mapa de Parejas</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
            </button>

            {viewMode === "builder" ? (
              <>
                <button
                  type="button"
                  onClick={() => setViewMode("home")}
                  className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-300 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Inicio</span>
                </button>

                <button
                  type="button"
                  onClick={() => openPaymentModal("pay")}
                  className="inline-flex items-center justify-center gap-1.5 sm:gap-2 h-9 px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-zinc-950 shadow-lg shadow-orange-500/20 hover:brightness-105 transition-all cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <QrCode className="w-4 h-4 shrink-0" />
                  <span className="sm:hidden">Pagar</span>
                  <span className="hidden sm:inline">
                    Activar QR ({activeThemeMeta.pricePen})
                  </span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href={
                    navidadEnabled ? "/d/demo-navidad" : "/d/demo-hotwheels"
                  }
                  onClick={() =>
                    trackEvent({ eventType: "cta_click", label: "nav_demo" })
                  }
                  className="hidden md:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-300 transition-colors shrink-0 whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Ver Demo Real</span>
                </Link>

                <button
                  type="button"
                  onClick={() => handleStartBuilding()}
                  className="inline-flex items-center justify-center gap-1.5 sm:gap-2 h-9 px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-zinc-950 shadow-lg shadow-orange-500/20 hover:scale-105 active:scale-95 transition-all cursor-pointer shimmer-btn shrink-0 whitespace-nowrap"
                >
                  <Sparkles
                    className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin shrink-0"
                    style={{ animationDuration: "6s" }}
                  />
                  <span className="sm:hidden">Crear</span>
                  <span className="hidden sm:inline">Crear Detalle</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ========================================================= */}
      {/* VIEW 0: GLOBAL COUPLES MAP (LIVE FROM SUPABASE)           */}
      {/* ========================================================= */}
      {viewMode === "map" ? (
        <CouplesMapView
          onStartBuilding={(initialTheme) => handleStartBuilding(initialTheme)}
        />
      ) : viewMode === "home" ? (
        <main className="relative z-10 flex-1 pb-20 sm:pb-8 animate-in fade-in duration-500">
          {/* HERO SECTION */}
          <section className="relative overflow-hidden py-10 sm:py-16 lg:py-20 border-b border-zinc-900">
            {/* Ambient background glows */}
            <div className="absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
            <div className="absolute top-32 right-1/4 w-96 h-96 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />

            <div className="max-w-7xl mx-auto px-6 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                {/* Left Hero Copy */}
                <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs font-semibold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      El complemento perfecto para tus regalos físicos
                    </span>
                  </div>

                  {instagramPromoEnabled && (
                    <div className="flex justify-center lg:justify-start">
                      <button
                        type="button"
                        onClick={() => {
                          trackEvent({
                            eventType: "promo_click",
                            label: "hero_pill",
                          });
                          document
                            .getElementById("promo-instagram")
                            ?.scrollIntoView({ behavior: "smooth" });
                        }}
                        className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-fuchsia-500/20 via-rose-500/20 to-amber-500/20 hover:from-fuchsia-500/30 hover:to-amber-500/30 border border-fuchsia-400/40 text-xs font-bold text-fuchsia-100 transition-all shadow-lg shadow-fuchsia-950/30 cursor-pointer"
                      >
                        <InstagramIcon className="w-3.5 h-3.5 text-pink-300 shrink-0" />
                        <span>
                          50% OFF: Sube 1 historia mencionando a{" "}
                          <span className="text-amber-300">
                            {INSTAGRAM_PROMO.handle}
                          </span>{" "}
                          y paga solo{" "}
                          <span className="text-emerald-300">
                            {INSTAGRAM_PROMO.promoPricePen}
                          </span>
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      </button>
                    </div>
                  )}

                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.1]">
                    Sorprende con un{" "}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-orange-400 to-rose-500">
                      micro-detalle digital
                    </span>{" "}
                    al escanear un QR
                  </h1>

                  <p className="text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                    Convierte un carrito Hot Wheels, un ramo de Flores Amarillas
                    {navidadEnabled
                      ? ", un regalo de aniversario o un obsequio de Navidad"
                      : " o un regalo de aniversario"}{" "}
                    en una experiencia interactiva con su foto favorita, música
                    especial, dedicatoria y contador en vivo.
                  </p>

                  {/* Primary & Secondary CTAs */}
                  <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        trackEvent({
                          eventType: "cta_click",
                          label: "hero_create",
                        });
                        handleStartBuilding();
                      }}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl font-bold text-base bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-zinc-950 shadow-xl shadow-orange-500/25 hover:scale-105 active:scale-95 transition-all cursor-pointer animate-cta-hop shimmer-btn"
                    >
                      <Gift className="w-5 h-5 stroke-[2.5]" />
                      <span>Crear Detalle Ahora</span>
                      <ArrowRight className="w-5 h-5" />
                    </button>

                    <Link
                      href={
                        navidadEnabled ? "/d/demo-navidad" : "/d/demo-hotwheels"
                      }
                      onClick={() =>
                        trackEvent({
                          eventType: "cta_click",
                          label: "hero_demo",
                        })
                      }
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl font-semibold text-sm bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 transition-colors"
                    >
                      <Smartphone className="w-4 h-4 text-amber-400" />
                      <span>Probar experiencia del destinatario</span>
                    </Link>
                  </div>

                  {/* Quick Trust Badges */}
                  <div className="pt-4 grid grid-cols-3 gap-4 max-w-lg mx-auto lg:mx-0 border-t border-zinc-900 text-left">
                    <div>
                      <p className="text-lg font-black text-white">60 seg</p>
                      <p className="text-xs text-zinc-500">
                        Para personalizarlo
                      </p>
                    </div>
                    <div>
                      <p className="text-lg font-black text-amber-400">
                        {instagramPromoEnabled ? (
                          <span className="inline-flex items-baseline gap-1.5">
                            <span>{INSTAGRAM_PROMO.promoPricePen}</span>
                            <span className="text-[11px] font-semibold text-zinc-500 line-through">
                              {activeThemeMeta.pricePen}
                            </span>
                          </span>
                        ) : (
                          activeThemeMeta.pricePen
                        )}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {instagramPromoEnabled
                          ? "Con Historia IG (o S/ 14.90)"
                          : "Pago único con Yape"}
                      </p>
                    </div>
                    <div>
                      <p className="text-lg font-black text-emerald-400">
                        100% QR
                      </p>
                      <p className="text-xs text-zinc-500">Sin instalar apps</p>
                    </div>
                  </div>
                </div>

                {/* Right Hero Interactive Phone Showcase */}
                <div className="lg:col-span-5 flex flex-col items-center">
                  <div className="mb-3.5 flex flex-wrap items-center justify-center gap-1.5 w-full max-w-sm">
                    {visibleThemes.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectTheme(item.id)}
                        className={`px-2.5 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                          theme === item.id
                            ? "bg-zinc-100 text-zinc-950 border-white shadow"
                            : item.id === "navidad"
                              ? "bg-red-950/60 text-amber-200 border-amber-400/40 hover:border-amber-300"
                              : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200"
                        }`}
                      >
                        {item.emoji}{" "}
                        {item.id === "flores" ? (
                          <>
                            <span className="sm:hidden">Flores</span>
                            <span className="hidden sm:inline">
                              Flores Amarillas
                            </span>
                          </>
                        ) : (
                          item.name
                        )}
                      </button>
                    ))}
                  </div>
                  <PhoneMockup
                    gift={{
                      ...currentGift,
                      songTitle: currentGift.musicUrl
                        ? currentGift.songTitle
                        : theme === "navidad"
                          ? CHRISTMAS_PRESET_SONGS[0].title
                          : DEFAULT_DEMO_SONG_TITLE,
                      musicUrl:
                        currentGift.musicUrl ||
                        (theme === "navidad"
                          ? CHRISTMAS_PRESET_SONGS[0].url
                          : DEFAULT_DEMO_MUSIC_URL),
                      musicStartSeconds: currentGift.musicUrl
                        ? currentGift.musicStartSeconds
                        : theme === "navidad"
                          ? CHRISTMAS_PRESET_SONGS[0].startSeconds
                          : 58,
                    }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 1.5: 50% OFF INSTAGRAM STORY VIRAL PROMO */}
          {instagramPromoEnabled && (
            <InstagramPromoBanner
              onStartWithPromo={() => {
                setWantsIgPromo(true);
                handleStartBuilding();
              }}
            />
          )}

          {/* SECTION 2: WHAT YOU WILL FIND / 3 VIRAL THEMES */}
          <section className="py-16 sm:py-20 border-b border-zinc-900 bg-zinc-950">
            <div className="max-w-7xl mx-auto px-6 sm:px-6 lg:px-8 space-y-10">
              <div className="text-center max-w-2xl mx-auto space-y-2.5">
                <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
                  Catálogo de Experiencias
                </span>
                <h2 className="text-3xl sm:text-4xl font-bold text-white">
                  ¿Qué encontrarás en Grelly?
                </h2>
                <p className="text-sm sm:text-base text-zinc-400">
                  {navidadEnabled
                    ? "Diseños coleccionables pensados para las fechas más especiales, incluyendo nuestra edición de temporada de Navidad para familia, amigos o pareja."
                    : "Tres diseños coleccionables pensados para las fechas más especiales. Elige tu favorito y personalízalo paso a paso."}
                </p>
              </div>

              <div
                className={`grid grid-cols-1 gap-6 ${
                  visibleThemes.length >= 4
                    ? "md:grid-cols-2 lg:grid-cols-4"
                    : "md:grid-cols-3"
                }`}
              >
                {visibleThemes.map((item) => {
                  const cardStyle =
                    item.id === "hotwheels"
                      ? "from-sky-950/50 via-zinc-900 to-zinc-950 border-sky-500/30 hover:border-orange-500/60"
                      : item.id === "flores"
                        ? "from-amber-950/40 via-zinc-900 to-zinc-950 border-amber-500/30 hover:border-amber-400/60"
                        : item.id === "navidad"
                          ? "from-red-950/50 via-emerald-950/35 to-zinc-950 border-amber-400/45 hover:border-amber-300/80"
                          : "from-rose-950/40 via-zinc-900 to-zinc-950 border-rose-500/30 hover:border-rose-400/60";

                  return (
                    <div
                      key={item.id}
                      className={`rounded-3xl bg-gradient-to-b border p-6 flex flex-col justify-between transition-all hover:-translate-y-1 shadow-xl ${cardStyle}`}
                    >
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-4xl">{item.emoji}</span>
                          <div className="flex items-center gap-1.5">
                            {item.isSeasonal && (
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-600/25 border border-amber-300/45 text-amber-200">
                                Temporada
                              </span>
                            )}
                            <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-zinc-950/80 border border-zinc-800 text-zinc-300">
                              {item.pricePen}
                            </span>
                          </div>
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-white">
                            Estilo {item.name}
                          </h3>
                          <p className="text-xs text-zinc-400 mt-1">
                            {item.tagline}
                          </p>
                        </div>
                        <p className="text-xs font-serif italic text-zinc-300 bg-zinc-950/60 border border-zinc-800/80 rounded-2xl p-3.5 leading-relaxed">
                          “{item.defaultMessage}”
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleStartBuilding(item.id, 2)}
                        className="mt-6 w-full py-3 px-4 rounded-xl font-bold text-xs bg-zinc-100 hover:bg-white text-zinc-950 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <span>Crear con temática {item.name}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* SECTION 3: INCLUDED FEATURES & HOW IT WORKS */}
          <section className="py-16 sm:py-20 bg-zinc-900/30">
            <div className="max-w-7xl mx-auto px-6 sm:px-6 lg:px-8 space-y-12">
              <div className="text-center max-w-2xl mx-auto space-y-2">
                <span className="text-xs font-bold uppercase tracking-widest text-rose-400">
                  Experiencia Interactiva Completa
                </span>
                <h2 className="text-3xl font-bold text-white">
                  Todo lo que incluye cada detalle digital
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-5 space-y-2.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-400/15 text-amber-400 flex items-center justify-center">
                    <LockOpen className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-white">
                    Splash de Intriga
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Al escanear el QR aparece una pantalla animada diciendo{" "}
                    <em>“Tienes un detalle especial”</em> antes de revelar la
                    sorpresa.
                  </p>
                </div>

                <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-5 space-y-2.5">
                  <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center">
                    <Clock className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-white">
                    Contador de Días Juntos
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Calcula automáticamente cuántos días llevan compartiendo
                    desde su fecha especial y se actualiza cada día.
                  </p>
                </div>

                <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-5 space-y-2.5">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center">
                    <Music2 className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-white">
                    Reproductor Musical
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Desbloquea un acorde de bienvenida con barras de ecualizador
                    animadas y el título de su canción favorita.
                  </p>
                </div>

                <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-5 space-y-2.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-white">
                    Activación segura con Yape
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Genera tu código QR listo para descargar, imprimir en
                    tarjetas de regalo o compartir por WhatsApp al instante.
                  </p>
                </div>
              </div>

              {/* Bottom Final CTA Banner */}
              <div className="rounded-3xl bg-gradient-to-r from-amber-500/15 via-orange-500/15 to-rose-500/15 border border-amber-400/30 p-8 sm:p-10 text-center space-y-5">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-300">
                  <Heart className="w-4 h-4 fill-rose-500 text-rose-500" />
                  <span>¿Listo para sorprender a tu persona favorita?</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-white max-w-xl mx-auto">
                  Diseña tu tarjeta personalizada ahora y mira cómo queda en
                  tiempo real
                </h3>
                <button
                  type="button"
                  onClick={() => handleStartBuilding()}
                  className="inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl font-bold text-base bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-zinc-950 shadow-xl shadow-orange-500/25 hover:scale-105 transition-all cursor-pointer animate-cta-hop shimmer-btn"
                >
                  <Sparkles className="w-5 h-5" />
                  <span>Crear Detalle</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </section>
        </main>
      ) : (
        /* ========================================================= */
        /* VIEW 2: INTERACTIVE MULTI-STEP BUILDER WIZARD             */
        /* ========================================================= */
        <>
          {/* Mobile Segmented Switcher (Editor vs Celular Preview) */}
          <div className="lg:hidden sticky top-16 z-20 bg-zinc-950/95 backdrop-blur-md border-b border-zinc-900 px-4 py-2.5">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-900 border border-zinc-800 max-w-md mx-auto">
              <button
                type="button"
                onClick={() => setMobileTab("editor")}
                className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  mobileTab === "editor"
                    ? "bg-zinc-100 text-zinc-950 shadow"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                ✏️ Paso {currentStep} de {totalSteps}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileTab("preview");
                  trackEvent({
                    eventType: "preview_open",
                    theme,
                    label: "mobile_preview_tab",
                  });
                }}
                className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  mobileTab === "preview"
                    ? "bg-zinc-100 text-zinc-950 shadow"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Vista Previa Celular</span>
              </button>
            </div>
          </div>

          {/* Main Split Workspace */}
          <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 pt-5 pb-28 lg:py-10 animate-in fade-in duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              {/* LEFT COLUMN: Dynamic Multi-Step Wizard Window */}
              <section
                className={`lg:col-span-7 flex flex-col justify-center ${
                  mobileTab === "preview" ? "hidden lg:flex" : "flex"
                }`}
              >
                {/* Wizard Container Card */}
                <div className="rounded-[28px] sm:rounded-[32px] bg-zinc-900/75 border border-zinc-800/90 shadow-[0_25px_70px_-20px_rgba(0,0,0,0.8)] overflow-hidden backdrop-blur-xl">
                  {/* Top Stepper Bar */}
                  <div className="p-4 sm:px-8 sm:pt-7 sm:pb-5 border-b border-zinc-800/80 bg-zinc-950/50 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs font-semibold">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Paso {currentStep} de {totalSteps}
                          <span className="sm:hidden">
                            {" "}
                            •{" "}
                            {currentStep === 4 && isNavidad
                              ? "Foto y Música"
                              : stepMeta.shortTitle}
                          </span>
                        </span>
                      </div>

                      <span className="text-xs font-mono text-zinc-400 shrink-0">
                        {progressPercent}% completado
                      </span>
                    </div>

                    {/* Interactive Step Pills (Compact circles on mobile, full labels on sm+) */}
                    <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                      {WIZARD_STEPS.map((step) => {
                        const isActive = step.id === currentStep;
                        const isCompleted = step.id < currentStep;
                        return (
                          <button
                            key={step.id}
                            type="button"
                            onClick={() => {
                              setIsPreviewPlaying(false);
                              ambientAudio.playWhooshSound();
                              setCurrentStep(step.id);
                            }}
                            title={`Paso ${step.id}: ${step.shortTitle}`}
                            className={`group flex flex-col items-center sm:items-start justify-center gap-1.5 py-2 px-1.5 sm:p-2 rounded-xl border text-center sm:text-left transition-all cursor-pointer ${
                              isActive
                                ? "bg-zinc-900 border-amber-400/60 shadow-sm"
                                : isCompleted
                                  ? "bg-zinc-900/40 border-emerald-500/30 hover:border-emerald-500/50"
                                  : "bg-zinc-950/40 border-zinc-800/70 hover:border-zinc-700"
                            }`}
                          >
                            <div className="flex items-center justify-center sm:justify-between w-full">
                              <span
                                className={`w-6 h-6 sm:w-5 sm:h-5 rounded-full text-[11px] sm:text-[10px] font-bold flex items-center justify-center transition-colors ${
                                  isActive
                                    ? "bg-amber-400 text-zinc-950"
                                    : isCompleted
                                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                                      : "bg-zinc-800 text-zinc-400"
                                }`}
                              >
                                {isCompleted ? (
                                  <Check className="w-3 h-3 stroke-[3]" />
                                ) : (
                                  step.id
                                )}
                              </span>
                            </div>
                            <span
                              className={`hidden sm:block text-[11px] font-semibold truncate w-full ${
                                isActive
                                  ? "text-zinc-100"
                                  : isCompleted
                                    ? "text-zinc-300"
                                    : "text-zinc-500"
                              }`}
                            >
                              {step.id === 4 && isNavidad
                                ? "Foto y Música"
                                : step.shortTitle}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Smooth Progress Line */}
                    <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 transition-all duration-500 ease-out"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>

                  {/* Dynamic Step Window Content */}
                  <div
                    key={currentStep}
                    className="p-4 sm:p-8 min-h-[370px] flex flex-col justify-between animate-in fade-in slide-in-from-right-4 duration-300"
                  >
                    <div className="space-y-6">
                      {/* Step Title & Subtitle */}
                      <div className="space-y-1.5">
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                          {activeStepTitle}
                        </h1>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          {activeStepSubtitle}
                        </p>
                      </div>

                      {/* STEP 1: Theme Selection */}
                      {currentStep === 1 && (
                        <div
                          className={`grid grid-cols-1 gap-3.5 pt-1 ${
                            visibleThemes.length >= 4
                              ? "sm:grid-cols-2"
                              : "sm:grid-cols-3"
                          }`}
                        >
                          {visibleThemes.map((item) => {
                            const isSelected = theme === item.id;
                            const activeBorder =
                              item.id === "hotwheels"
                                ? "border-orange-500 bg-gradient-to-b from-sky-950/70 to-orange-950/35 shadow-xl shadow-orange-500/15 scale-[1.01]"
                                : item.id === "flores"
                                  ? "border-amber-400 bg-gradient-to-b from-amber-950/60 to-zinc-900 shadow-xl shadow-amber-400/15 scale-[1.01]"
                                  : item.id === "navidad"
                                    ? "border-amber-400 bg-gradient-to-b from-red-950/75 via-emerald-950/45 to-zinc-900 shadow-xl shadow-red-600/20 scale-[1.01]"
                                    : "border-rose-500 bg-gradient-to-b from-rose-950/60 to-zinc-900 shadow-xl shadow-rose-500/15 scale-[1.01]";

                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => handleSelectTheme(item.id)}
                                className={`relative text-left rounded-2xl p-5 border-2 transition-all cursor-pointer ${
                                  isSelected
                                    ? activeBorder
                                    : "border-zinc-800 bg-zinc-950/70 hover:border-zinc-700 hover:bg-zinc-900"
                                }`}
                              >
                                {item.isSeasonal && !isSelected && (
                                  <span className="absolute top-3.5 right-3.5 px-2 py-0.5 rounded-full bg-red-600/25 border border-amber-300/40 text-amber-200 text-[10px] font-bold uppercase tracking-wider">
                                    Temporada
                                  </span>
                                )}
                                {isSelected && (
                                  <span className="absolute top-3.5 right-3.5 w-6 h-6 rounded-full bg-white text-zinc-950 flex items-center justify-center shadow">
                                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  </span>
                                )}
                                <span
                                  className="text-4xl block mb-3"
                                  role="img"
                                  aria-label={item.name}
                                >
                                  {item.emoji}
                                </span>
                                <p className="font-bold text-base text-zinc-100">
                                  {item.name}
                                </p>
                                <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                                  {item.tagline}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* STEP 2: Sender & Recipient Names */}
                      {currentStep === 2 && (
                        <div className="space-y-5 pt-1">
                          {isNavidad && (
                            <div className="rounded-2xl bg-gradient-to-r from-red-950/60 via-emerald-950/40 to-zinc-950 border border-amber-400/35 p-4 space-y-2.5">
                              <p className="text-xs font-semibold uppercase tracking-wider text-amber-200 flex items-center gap-1.5">
                                <Snowflake className="w-3.5 h-3.5 text-amber-300" />
                                <span>
                                  ¿Para quién es este detalle navideño?
                                  (Vínculo)
                                </span>
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {NAVIDAD_RELATIONS.map((rel) => {
                                  const active =
                                    recipientRelation === rel.label;
                                  return (
                                    <button
                                      key={rel.id}
                                      type="button"
                                      onClick={() =>
                                        handleSelectNavidadRelation(rel.label)
                                      }
                                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                                        active
                                          ? "bg-amber-400 text-zinc-950 border-amber-300 shadow"
                                          : "bg-zinc-950/80 text-zinc-300 border-zinc-800 hover:border-amber-400/40 hover:text-amber-100"
                                      }`}
                                    >
                                      <span>{rel.emoji}</span>
                                      <span>{rel.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                              <p className="text-[11px] text-amber-100/70">
                                El mensaje, los deseos sorpresa y la tarjeta se
                                adaptan automáticamente a tu relación.
                              </p>
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2 rounded-2xl bg-zinc-950/70 border border-zinc-800/90 p-4">
                              <label
                                htmlFor="senderName"
                                className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5"
                              >
                                <User className="w-3.5 h-3.5 text-amber-400" />
                                <span>¿Quién envía el detalle? (Tú)</span>
                              </label>
                              <input
                                id="senderName"
                                type="text"
                                maxLength={40}
                                value={senderName}
                                onChange={(e) => setSenderName(e.target.value)}
                                placeholder="Ej. Mateo"
                                className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-4 py-3 text-base font-medium text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400/50 transition-all"
                              />
                              <p className="text-[11px] text-zinc-500">
                                Aparecerá en la firma y en la pantalla de
                                intriga.
                              </p>
                            </div>

                            <div className="space-y-2 rounded-2xl bg-zinc-950/70 border border-zinc-800/90 p-4">
                              <label
                                htmlFor="recipientName"
                                className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5"
                              >
                                <Sparkles className="w-3.5 h-3.5 text-rose-400" />
                                <span>¿Para quién es? (Destinatario)</span>
                              </label>
                              <input
                                id="recipientName"
                                type="text"
                                maxLength={40}
                                value={recipientName}
                                onChange={(e) =>
                                  setRecipientName(e.target.value)
                                }
                                placeholder={
                                  isNavidad
                                    ? "Ej. Familia López / Mamá / Carlos"
                                    : "Ej. Valentina"
                                }
                                className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-4 py-3 text-base font-medium text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400/50 transition-all"
                              />
                              <p className="text-[11px] text-zinc-500">
                                Protagonista del encabezado de la tarjeta.
                              </p>
                            </div>
                          </div>

                          <div className="rounded-2xl bg-zinc-950/70 border border-zinc-800/90 p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <label
                                htmlFor="locationNameInput"
                                className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5"
                              >
                                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                                <span>
                                  {isNavidad
                                    ? "¿Desde qué ciudad o país envías tu saludo navideño?"
                                    : "¿Desde qué ciudad o país se envía? (Para el Mapa de Parejas)"}
                                </span>
                              </label>

                              <button
                                type="button"
                                disabled={isDetectingLocation}
                                onClick={handleDetectMyLocation}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-xs font-semibold text-emerald-300 transition-colors cursor-pointer disabled:opacity-60"
                              >
                                {isDetectingLocation ? (
                                  <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>Detectando...</span>
                                  </>
                                ) : (
                                  <>
                                    <MapPin className="w-3.5 h-3.5" />
                                    <span>Detectar mi ubicación</span>
                                  </>
                                )}
                              </button>
                            </div>

                            <input
                              id="locationNameInput"
                              type="text"
                              list="cities-datalist"
                              maxLength={50}
                              value={locationName}
                              onChange={(e) => {
                                setLocationName(e.target.value);
                                setHasCustomLocation(true);
                              }}
                              placeholder="Ej. Lima, Perú o Arequipa, Perú"
                              className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/50 transition-all"
                            />
                            <datalist id="cities-datalist">
                              {MAP_LOCATIONS.map((loc) => (
                                <option key={loc.city} value={loc.city} />
                              ))}
                            </datalist>

                            {/* Quick Pick City Pills */}
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              <span className="text-[11px] text-zinc-500 mr-1">
                                Rápido:
                              </span>
                              {[
                                "Lima, Perú",
                                "Arequipa, Perú",
                                "Trujillo, Perú",
                                "Cusco, Perú",
                                "Piura, Perú",
                              ].map((cityOption) => (
                                <button
                                  key={cityOption}
                                  type="button"
                                  onClick={() => {
                                    setLocationName(cityOption);
                                    setHasCustomLocation(true);
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                                    locationName === cityOption
                                      ? "bg-amber-400 text-zinc-950 font-bold"
                                      : "bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400"
                                  }`}
                                >
                                  {cityOption.split(",")[0]}
                                </button>
                              ))}
                              {!hasCustomLocation && (
                                <span className="text-[10px] text-emerald-400 ml-auto">
                                  ✓ Detectada automáticamente
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="rounded-2xl bg-amber-500/5 border border-amber-500/20 px-4 py-3 flex items-center justify-between text-xs text-amber-200/90">
                            <span>
                              💡 Mira tu vista previa: ya dice{" "}
                              <strong>
                                {senderName.trim() || "Remitente"} &amp;{" "}
                                {recipientName.trim() || "Destinatario"}
                              </strong>{" "}
                              ({locationName.trim() || "Lima, Perú"})
                            </span>
                          </div>
                        </div>
                      )}

                      {/* STEP 3: Dedication Message */}
                      {currentStep === 3 && (
                        <div className="space-y-4 pt-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label
                              htmlFor="dedicationMessage"
                              className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5"
                            >
                              <MessageSquareHeart className="w-4 h-4 text-rose-400" />
                              <span>
                                {isNavidad
                                  ? `Tu Carta Navideña (${recipientRelation})`
                                  : "Tu Dedicatoria Personalizada"}
                              </span>
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                if (isNavidad) {
                                  const matched = NAVIDAD_RELATIONS.find(
                                    (r) => r.label === recipientRelation,
                                  );
                                  setMessage(
                                    matched?.defaultMessage ||
                                      activeThemeMeta.defaultMessage,
                                  );
                                } else {
                                  setMessage(activeThemeMeta.defaultMessage);
                                }
                                setHasCustomMessage(false);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/30 text-xs font-semibold text-amber-300 transition-colors cursor-pointer"
                            >
                              <Wand2 className="w-3.5 h-3.5" />
                              <span>
                                {isNavidad
                                  ? `Usar mensaje (${recipientRelation})`
                                  : `Usar frase sugerida (${activeThemeMeta.name})`}
                              </span>
                            </button>
                          </div>

                          <textarea
                            id="dedicationMessage"
                            rows={5}
                            maxLength={600}
                            value={message}
                            onChange={(e) => {
                              setMessage(e.target.value);
                              setHasCustomMessage(true);
                            }}
                            placeholder="Escribe aquí unas palabras especiales o una carta corta..."
                            className="w-full rounded-2xl bg-zinc-950 border border-zinc-800 p-4 text-base font-serif italic text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400/50 transition-all resize-none leading-relaxed"
                          />

                          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-zinc-500">
                            <span>
                              Se muestra en la portada y completa en la sección
                              Carta.
                            </span>
                            <span className="tabular-nums font-mono shrink-0">
                              {message.length}/600 caracteres
                            </span>
                          </div>

                          {/* Custom 3 Surprise Reasons for Section 5 (Momento Sorpresa) */}
                          <div className="rounded-2xl bg-zinc-950/80 border border-zinc-800/90 p-4 space-y-3 mt-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="space-y-0.5">
                                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                                  <Gift className="w-3.5 h-3.5 text-amber-400" />
                                  <span>
                                    {isNavidad
                                      ? "3 Deseos de Navidad (Opcional)"
                                      : "3 Motivos del Momento Sorpresa (Opcional)"}
                                  </span>
                                </p>
                                <p className="text-[11px] text-zinc-500">
                                  {isNavidad
                                    ? "Se revelan con lluvia de nieve y estrellas al abrir el regalo sorpresa. Si dejas alguno vacío, usamos deseos bonitos según el vínculo."
                                    : "Se revelan con animación cuando tu pareja toca el botón sorpresa. Si dejas alguno vacío, usamos uno bonito automático."}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={handleFillSuggestedReasons}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/30 text-[11px] font-semibold text-amber-300 transition-colors cursor-pointer shrink-0"
                              >
                                <Sparkles className="w-3 h-3" />
                                <span>
                                  {isNavidad
                                    ? "Sugerir 3 deseos"
                                    : "Sugerir 3 motivos"}
                                </span>
                              </button>
                            </div>

                            <div className="space-y-2.5">
                              {([0, 1, 2] as const).map((idx) => {
                                const suggested = getDefaultSurpriseReasons(
                                  theme,
                                  recipientName,
                                  daysTogether,
                                  isNavidad ? recipientRelation : undefined,
                                )[idx];
                                return (
                                  <div
                                    key={`surprise-input-${idx + 1}`}
                                    className="flex items-center gap-2.5"
                                  >
                                    <span className="w-6 h-6 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-xs font-bold flex items-center justify-center shrink-0">
                                      {idx + 1}
                                    </span>
                                    <input
                                      type="text"
                                      maxLength={150}
                                      value={surpriseReasons[idx]}
                                      onChange={(e) =>
                                        handleSurpriseReasonChange(
                                          idx,
                                          e.target.value,
                                        )
                                      }
                                      placeholder={suggested}
                                      aria-label={
                                        isNavidad
                                          ? `Deseo navideño ${idx + 1}`
                                          : `Motivo sorpresa ${idx + 1}`
                                      }
                                      className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3.5 py-2.5 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/50 transition-all"
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* STEP 4: Local Photo, Start Date & Song */}
                      {currentStep === 4 && (
                        <div className="space-y-5 pt-1">
                          {/* Photo & Date Row */}
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                            {/* Local Image Picker */}
                            <div className="sm:col-span-7 space-y-1.5">
                              <label
                                htmlFor="photoUpload"
                                className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5"
                              >
                                <ImagePlus className="w-3.5 h-3.5 text-sky-400" />
                                <span>Fotografía Principal</span>
                              </label>

                              <input
                                ref={fileInputRef}
                                id="photoUpload"
                                type="file"
                                accept="image/*"
                                onChange={handleImageChange}
                                className="sr-only"
                              />

                              {!imageUrl ? (
                                <button
                                  type="button"
                                  onClick={() => fileInputRef.current?.click()}
                                  className="w-full rounded-2xl border-2 border-dashed border-zinc-800 hover:border-amber-400/50 bg-zinc-950/70 hover:bg-zinc-950 p-4 flex items-center gap-3.5 transition-all group cursor-pointer text-left"
                                >
                                  <div className="w-11 h-11 rounded-xl bg-zinc-900 border border-zinc-800 group-hover:border-amber-400/40 flex items-center justify-center text-zinc-400 group-hover:text-amber-300 shrink-0 transition-colors">
                                    <ImagePlus className="w-5 h-5" />
                                  </div>
                                  <div>
                                    <p className="text-xs sm:text-sm font-semibold text-zinc-200">
                                      Subir foto desde tu celular o PC
                                    </p>
                                    <p className="text-[11px] text-zinc-500 mt-0.5">
                                      JPG, PNG o WEBP • Encuadre automático
                                    </p>
                                  </div>
                                </button>
                              ) : (
                                <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3 flex items-center justify-between gap-3">
                                  <div className="flex items-center gap-3 min-w-0">
                                    <div className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-zinc-700">
                                      <Image
                                        src={imageUrl}
                                        alt="Vista previa miniatura"
                                        fill
                                        unoptimized
                                        className="object-cover"
                                      />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-xs font-semibold text-zinc-100 truncate">
                                        {imageFileName ||
                                          "Foto personalizada cargada"}
                                      </p>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          fileInputRef.current?.click()
                                        }
                                        className="text-[11px] text-amber-400 hover:underline mt-0.5 cursor-pointer"
                                      >
                                        Cambiar fotografía
                                      </button>
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={handleRemoveImage}
                                    aria-label="Quitar fotografía"
                                    className="p-2 rounded-xl bg-zinc-900 hover:bg-red-500/15 text-zinc-400 hover:text-red-400 transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              )}

                              {/* Optional Extra Memory Photos (up to 2 extra = 3 total in Recuerdos) */}
                              <div className="pt-2 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-medium text-zinc-400">
                                    Recuerdos extra (opcional, hasta 2 más)
                                  </span>
                                  <span className="text-[10px] font-mono text-zinc-500">
                                    {(imageUrl ? 1 : 0) + galleryImages.length}
                                    /3 fotos
                                  </span>
                                </div>
                                <input
                                  ref={galleryInputRef}
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  onChange={handleAddGalleryImage}
                                  className="sr-only"
                                />
                                <div className="flex items-center gap-2 flex-wrap">
                                  {galleryImages.map((memUrl, idx) => (
                                    <div
                                      key={`${memUrl.slice(0, 28)}-${idx}`}
                                      className="relative w-14 h-14 rounded-xl overflow-hidden border border-zinc-700 bg-zinc-950 group"
                                    >
                                      <Image
                                        src={memUrl}
                                        alt={`Recuerdo extra ${idx + 1}`}
                                        fill
                                        unoptimized
                                        className="object-cover"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleRemoveGalleryImage(idx)
                                        }
                                        aria-label={`Quitar recuerdo ${idx + 1}`}
                                        className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/75 text-zinc-200 hover:text-rose-300 flex items-center justify-center cursor-pointer"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  ))}
                                  {galleryImages.length < 2 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        galleryInputRef.current?.click()
                                      }
                                      className="h-14 px-3 rounded-xl border border-dashed border-zinc-700 hover:border-amber-400/60 bg-zinc-950/60 hover:bg-zinc-900 text-[11px] font-semibold text-zinc-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                      <ImagePlus className="w-3.5 h-3.5 text-amber-400" />
                                      <span>+ Foto recuerdo</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Start Date (Romantic) OR Automatic Christmas Countdown (Navidad) */}
                            {isNavidad ? (
                              <div className="sm:col-span-5 space-y-1.5">
                                <span className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                                  <Snowflake className="w-3.5 h-3.5 text-amber-300" />
                                  <span>Cuenta Regresiva Navideña</span>
                                </span>
                                <div className="rounded-2xl bg-gradient-to-br from-red-950/60 via-emerald-950/40 to-zinc-950 border border-amber-400/35 p-3.5 space-y-1.5">
                                  <p className="text-sm font-bold text-amber-100">
                                    🎄 {christmasCountdown.headline}
                                  </p>
                                  <p className="text-[11px] text-amber-200/80">
                                    {christmasCountdown.sublabel}
                                  </p>
                                  <p className="text-[11px] text-zinc-400 pt-0.5 leading-relaxed">
                                    Se calcula automáticamente al 25 de
                                    Diciembre y Año Nuevo (no necesitas elegir
                                    fecha de pareja).
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <div className="sm:col-span-5 space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <label
                                    htmlFor="startDate"
                                    className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5"
                                  >
                                    <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>Fecha de inicio</span>
                                  </label>
                                  <span className="text-xs font-bold text-emerald-400 tabular-nums">
                                    {daysTogether} días
                                  </span>
                                </div>
                                <input
                                  id="startDate"
                                  type="date"
                                  value={startDate}
                                  onChange={(e) => setStartDate(e.target.value)}
                                  className="w-full rounded-2xl bg-zinc-950 border border-zinc-800 px-3.5 py-3.5 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400/50 transition-all [color-scheme:dark]"
                                />
                                <p className="text-[11px] text-zinc-500">
                                  Calcula los días juntos automáticamente.
                                </p>
                              </div>
                            )}
                          </div>

                          {/* Instagram-Stories-Style Spotify / YouTube Fragment Selector */}
                          <MusicFragmentSelector
                            theme={theme}
                            songTitle={songTitle}
                            onSongTitleChange={(next) => {
                              setSongTitle(next);
                              setHasCustomSong(true);
                            }}
                            musicUrl={musicUrl}
                            onMusicUrlChange={setMusicUrl}
                            startSeconds={musicStartSeconds}
                            onStartSecondsChange={setMusicStartSeconds}
                            clipDuration={musicClipDuration}
                            onClipDurationChange={setMusicClipDuration}
                            isPreviewPlaying={isPreviewPlaying}
                            onPreviewPlayingChange={setIsPreviewPlaying}
                          />
                        </div>
                      )}

                      {/* STEP 5: Final Summary & Checkout Trigger */}
                      {currentStep === 5 && (
                        <div className="space-y-5 pt-1">
                          <div className="rounded-2xl bg-zinc-950/90 border border-zinc-800 p-5 space-y-3.5">
                            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
                              <div className="flex items-center gap-2.5">
                                <span className="text-2xl">
                                  {activeThemeMeta.emoji}
                                </span>
                                <div>
                                  <p className="text-xs text-zinc-400">
                                    Temática seleccionada
                                  </p>
                                  <p className="text-sm font-bold text-white">
                                    {activeThemeMeta.name}
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setCurrentStep(1)}
                                className="text-xs text-amber-400 hover:underline cursor-pointer"
                              >
                                Cambiar
                              </button>
                            </div>

                            <div className="grid grid-cols-2 gap-3 text-xs">
                              <div className="rounded-xl bg-zinc-900/70 p-3 border border-zinc-800/60">
                                <span className="text-zinc-500 block">
                                  De / Para
                                </span>
                                <span className="font-semibold text-zinc-100 mt-0.5 block truncate">
                                  {senderName || "Mateo"} →{" "}
                                  {recipientName || "Valentina"}
                                </span>
                              </div>
                              <div className="rounded-xl bg-zinc-900/70 p-3 border border-zinc-800/60">
                                <span className="text-zinc-500 block">
                                  {isNavidad
                                    ? "Vínculo / Temporada"
                                    : "Contador activo"}
                                </span>
                                <span className="font-semibold text-emerald-400 mt-0.5 block">
                                  {isNavidad
                                    ? `${recipientRelation} • 🎄 ${christmasCountdown.headline}`
                                    : `${daysTogether} días juntos (${startDate})`}
                                </span>
                              </div>
                            </div>

                            <div className="rounded-xl bg-zinc-900/70 p-3 border border-zinc-800/60 flex items-center justify-between text-xs">
                              <div className="flex items-center gap-2 min-w-0">
                                <Music2 className="w-4 h-4 text-purple-400 shrink-0" />
                                <span className="text-zinc-200 font-medium truncate">
                                  {songTitle || activeThemeMeta.defaultSong}
                                </span>
                              </div>
                              <span className="font-mono text-amber-300 shrink-0 ml-2">
                                Desde {formatSecondsToMmSs(musicStartSeconds)}
                              </span>
                            </div>

                            <div className="flex items-center justify-between pt-1">
                              <div className="flex items-center gap-2 text-xs text-emerald-400">
                                <CheckCircle2 className="w-4 h-4 shrink-0" />
                                <span>
                                  Incluye Splash de apertura + Audio + QR listo
                                  para compartir
                                </span>
                              </div>
                              <span className="text-lg font-black text-white shrink-0">
                                {activeThemeMeta.pricePen}
                              </span>
                            </div>
                          </div>

                          {instagramPromoEnabled && (
                            <button
                              type="button"
                              onClick={() => {
                                trackEvent({
                                  eventType: "promo_click",
                                  theme,
                                  label: "step5_reminder",
                                });
                                setWantsIgPromo(true);
                                openPaymentModal("pay");
                              }}
                              className="w-full rounded-2xl bg-gradient-to-r from-fuchsia-950/60 via-zinc-900 to-amber-950/45 border border-fuchsia-400/40 hover:border-fuchsia-300/70 p-3.5 text-left flex items-center justify-between gap-3 transition-all cursor-pointer"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-fuchsia-500 via-rose-500 to-amber-400 text-zinc-950 flex items-center justify-center shrink-0 shadow">
                                  <InstagramIcon className="w-4 h-4" />
                                </span>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-white">
                                    ¿Quieres pagar solo{" "}
                                    <span className="text-emerald-300">
                                      {INSTAGRAM_PROMO.promoPricePen}
                                    </span>{" "}
                                    (-50%)?
                                  </p>
                                  <p className="text-[11px] text-zinc-300 leading-snug">
                                    Sube una historia mencionando a{" "}
                                    <strong className="text-amber-300">
                                      {INSTAGRAM_PROMO.handle}
                                    </strong>{" "}
                                    y activa el descuento ahora mismo.
                                  </p>
                                </div>
                              </div>
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold shrink-0">
                                Usar 50%
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openPaymentModal("pay")}
                            className="w-full py-4 px-6 rounded-2xl font-bold text-base bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-zinc-950 shadow-xl shadow-orange-500/25 hover:brightness-105 active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 cursor-pointer animate-cta-hop shimmer-btn"
                          >
                            <QrCode className="w-5 h-5 stroke-[2.5]" />
                            <span>
                              Pagar con Yape ({activeThemeMeta.pricePen})
                            </span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Wizard Footer Navigation (Anterior / Siguiente) */}
                    <div className="mt-8 pt-5 border-t border-zinc-800/80 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={goPrev}
                        disabled={currentStep === 1}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl border border-zinc-700/80 bg-zinc-950 hover:bg-zinc-800 text-xs sm:text-sm font-semibold text-zinc-200 disabled:opacity-45 disabled:pointer-events-none transition-all cursor-pointer whitespace-nowrap"
                      >
                        <ArrowLeft className="w-4 h-4 shrink-0" />
                        <span>Anterior</span>
                      </button>

                      {currentStep < totalSteps ? (
                        <button
                          type="button"
                          onClick={goNext}
                          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 sm:px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-zinc-100 hover:bg-white text-zinc-950 shadow-lg transition-all hover:translate-x-0.5 cursor-pointer whitespace-nowrap"
                        >
                          <span className="sm:hidden">Siguiente</span>
                          <span className="hidden sm:inline">
                            Siguiente:{" "}
                            {WIZARD_STEPS[currentStep]?.id === 4 && isNavidad
                              ? "Foto y Música"
                              : WIZARD_STEPS[currentStep]?.shortTitle ||
                                "Continuar"}
                          </span>
                          <ArrowRight className="w-4 h-4 shrink-0" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openPaymentModal("pay")}
                          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 sm:px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-emerald-500 hover:bg-emerald-400 text-zinc-950 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer whitespace-nowrap"
                        >
                          <Sparkles className="w-4 h-4 shrink-0" />
                          <span className="sm:hidden">Generar QR</span>
                          <span className="hidden sm:inline">
                            Confirmar y Generar QR
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              {/* RIGHT COLUMN: Sticky Interactive iPhone Preview (Always visible on desktop!) */}
              <aside
                className={`lg:col-span-5 lg:sticky lg:top-24 ${
                  mobileTab === "editor" ? "hidden lg:block" : "block"
                }`}
              >
                <PhoneMockup
                  gift={currentGift}
                  isPlaying={isPreviewPlaying}
                  onPlayingChange={setIsPreviewPlaying}
                />
              </aside>
            </div>
          </main>
        </>
      )}

      {/* Yape Direct Payment + Receipt Verification Modal */}
      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        gift={currentGift}
        initialMode={paymentModalMode}
        canActivateNewQr={viewMode === "builder"}
        onStartEditing={() => handleStartBuilding()}
        instagramPromoEnabled={instagramPromoEnabled}
        defaultInstagramPromo={wantsIgPromo}
      />
    </div>
  );
}
