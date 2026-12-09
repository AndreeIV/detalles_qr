"use client";

import { ArrowLeft, Clock, RefreshCw, Sparkles, XCircle } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import AmbientBackground from "@/components/AmbientBackground";
import BrandLogo from "@/components/BrandLogo";
import GiftExperience from "@/components/GiftExperience";
import { trackEvent } from "@/lib/analytics";
import {
  CHRISTMAS_PRESET_SONGS,
  createDemoGiftForSlug,
  DEFAULT_DEMO_MUSIC_URL,
  DEFAULT_DEMO_SONG_TITLE,
  fetchGiftCloudOrLocal,
  type GiftData,
  getVisibleThemes,
  isGiftApproved,
  THEMES,
  type ThemeId,
} from "@/types/gift";

function RecipientExperienceContent() {
  const params = useParams<{ slug: string }>();
  const rawSlug = typeof params.slug === "string" ? params.slug : "especial";
  const slug = decodeURIComponent(rawSlug);
  const isDemoRoute = slug.toLowerCase().startsWith("demo");

  const [gift, setGift] = useState<GiftData | null>(() =>
    isDemoRoute ? createDemoGiftForSlug(slug) : null,
  );
  const [isLoadingGift, setIsLoadingGift] = useState(!isDemoRoute);
  const [isRechecking, setIsRechecking] = useState(false);
  const [navidadEnabled, setNavidadEnabled] = useState(false);

  const loadGiftData = useCallback(async () => {
    if (isDemoRoute) {
      setGift(createDemoGiftForSlug(slug));
      setIsLoadingGift(false);
      return;
    }

    // Always verify against Supabase server first so deleted gifts are never shown from stale localStorage
    const cloudOrLocalGift = await fetchGiftCloudOrLocal(slug);
    setGift(cloudOrLocalGift);
    setIsLoadingGift(false);
  }, [slug, isDemoRoute]);

  useEffect(() => {
    let isMounted = true;
    if (isDemoRoute) {
      const demoGift = createDemoGiftForSlug(slug);
      setGift(demoGift);
      setIsLoadingGift(false);
      trackEvent({
        eventType: "demo_view",
        path: `/d/${slug}`,
        theme: demoGift.theme,
        label: slug,
      });
      fetch("/api/settings", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (isMounted && data && typeof data.navidadEnabled === "boolean") {
            setNavidadEnabled(data.navidadEnabled);
          }
        })
        .catch(() => {
          // Ignore settings fetch error in demo mode
        });
      return () => {
        isMounted = false;
      };
    }

    setIsLoadingGift(true);
    fetchGiftCloudOrLocal(slug).then((cloudOrLocalGift) => {
      if (!isMounted) return;
      setGift(cloudOrLocalGift);
      setIsLoadingGift(false);
      if (cloudOrLocalGift && isGiftApproved(cloudOrLocalGift)) {
        trackEvent({
          eventType: "gift_view",
          path: `/d/${slug}`,
          theme: cloudOrLocalGift.theme,
          label: slug,
        });
      }
    });

    return () => {
      isMounted = false;
    };
  }, [slug, isDemoRoute]);

  const handleRecheckStatus = async () => {
    setIsRechecking(true);
    await loadGiftData();
    setIsRechecking(false);
  };

  const handleQuickDemoTheme = (nextTheme: ThemeId) => {
    const meta = THEMES[nextTheme];
    setGift((prev) => {
      if (!prev) return createDemoGiftForSlug(slug);
      if (nextTheme === "navidad") {
        const defaultXmas = CHRISTMAS_PRESET_SONGS[0];
        return {
          ...prev,
          theme: "navidad",
          recipientName:
            prev.recipientName === "Valentina"
              ? "Familia López"
              : prev.recipientName,
          recipientRelation: prev.recipientRelation || "Familia",
          message: meta.defaultMessage,
          songTitle: defaultXmas.title,
          musicUrl: defaultXmas.url,
          musicStartSeconds: defaultXmas.startSeconds,
        };
      }
      return {
        ...prev,
        theme: nextTheme,
        recipientName:
          prev.recipientName === "Familia López"
            ? "Valentina"
            : prev.recipientName,
        recipientRelation: undefined,
        message: meta.defaultMessage,
        songTitle: DEFAULT_DEMO_SONG_TITLE,
        musicUrl: DEFAULT_DEMO_MUSIC_URL,
        musicStartSeconds: 58,
      };
    });
  };

  const activeTheme: ThemeId = gift?.theme || "aniversario";
  const demoThemeIds: ThemeId[] = getVisibleThemes(
    navidadEnabled || activeTheme === "navidad",
  ).map((t) => t.id);
  const isNotFound = !isDemoRoute && !isLoadingGift && !gift;
  const isLockedPending =
    !isDemoRoute && !isLoadingGift && Boolean(gift) && !isGiftApproved(gift);

  return (
    <div className="relative min-h-dvh bg-zinc-950 text-zinc-100 flex flex-col overflow-x-clip">
      <AmbientBackground theme={activeTheme} />

      {/* Subtle Top Bar for SaaS Viral Loop */}
      <div className="fixed top-3 left-3 right-3 z-40 flex items-center justify-between gap-2 pointer-events-none">
        <Link
          href="/"
          className="pointer-events-auto inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-full bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-200 backdrop-blur-md shadow-lg transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          <span>Crear el mío</span>
        </Link>

        {/* ONLY shown on /d/demo-* routes so visitors can preview active styles, hidden on real customer gifts! */}
        {isDemoRoute && (
          <div className="pointer-events-auto inline-flex items-center gap-1 p-1 pl-3 rounded-full bg-zinc-900/90 border border-zinc-800 backdrop-blur-md shadow-lg">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400 mr-0.5">
              Demo:
            </span>
            {demoThemeIds.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => handleQuickDemoTheme(id)}
                title={`Probar estilo ${THEMES[id].name}`}
                className={`w-9 h-9 rounded-full text-base flex items-center justify-center transition-all cursor-pointer ${
                  activeTheme === id
                    ? "bg-zinc-100 scale-105 shadow"
                    : "opacity-65 hover:opacity-100"
                }`}
              >
                {THEMES[id].emoji}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Recipient Experience (Splash Unlock -> Themed Card), Not Found, or Pending Lock */}
      <main className="relative z-10 flex-1 flex flex-col">
        {isLoadingGift ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <div className="mb-4 animate-pulse">
              <BrandLogo className="w-16 h-16 drop-shadow-[0_10px_24px_rgba(249,115,22,0.3)]" />
            </div>
            <p className="text-sm font-medium text-zinc-400 animate-pulse">
              Cargando tu detalle especial...
            </p>
          </div>
        ) : isNotFound || !gift ? (
          <div className="flex-1 flex items-center justify-center p-6 pt-20">
            <div className="w-full max-w-md rounded-3xl bg-zinc-900/90 border border-zinc-800 p-7 text-center space-y-5 shadow-2xl backdrop-blur-xl">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-400">
                <XCircle className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300 text-[11px] font-bold">
                  Enlace no disponible
                </span>
                <h1 className="text-xl font-bold text-white">
                  Este detalle ya no existe
                </h1>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  El código QR o enlace que abriste fue eliminado o no existe en
                  nuestra base de datos.
                </p>
              </div>
              <Link
                href="/"
                className="block w-full py-3 px-4 rounded-xl font-bold text-xs bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-zinc-950 shadow-lg hover:brightness-105 transition-all"
              >
                Crear un Detalle QR nuevo
              </Link>
            </div>
          </div>
        ) : isLockedPending ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="w-full max-w-md rounded-3xl bg-zinc-900/90 border border-zinc-800 p-7 text-center space-y-5 shadow-2xl backdrop-blur-xl">
              {gift.paymentStatus === "rejected" ? (
                <>
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400">
                    <XCircle className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5">
                    <h1 className="text-xl font-bold text-white">
                      Detalle no disponible
                    </h1>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      El pago de este Detalle QR no pudo ser verificado. Si eres
                      el creador, revisa el estado desde{" "}
                      <strong className="text-zinc-200">Recuperar QR</strong> en
                      la página principal.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-300">
                    <Clock className="w-7 h-7 animate-pulse" />
                  </div>
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-bold">
                      Pendiente de activación
                    </span>
                    <h1 className="text-xl font-bold text-white">
                      Este detalle se está activando
                    </h1>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Estamos verificando el comprobante de Yape para activar
                      este código QR. En cuanto sea aprobado, aparecerá aquí
                      automáticamente.
                    </p>
                  </div>
                </>
              )}

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={isRechecking}
                  onClick={handleRecheckStatus}
                  className="w-full py-3 px-4 rounded-xl font-bold text-xs bg-amber-400 hover:bg-amber-300 text-zinc-950 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${isRechecking ? "animate-spin" : ""}`}
                  />
                  <span>
                    {isRechecking
                      ? "Verificando estado..."
                      : "Verificar si ya fue activado"}
                  </span>
                </button>

                <Link
                  href="/"
                  className="block w-full py-2.5 px-4 rounded-xl font-semibold text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors"
                >
                  Ir a Grelly
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <GiftExperience gift={gift} />
        )}
      </main>

      {/* Subtle SaaS Footer */}
      <footer className="py-4 pl-16 pr-4 sm:px-4 text-center border-t border-zinc-900/80 bg-zinc-950">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-amber-300 transition-colors"
        >
          <BrandLogo variant="mark" className="w-4 h-4 text-amber-400" />
          <span>
            Hecho con Grelly • Crea un micro-detalle para alguien especial
          </span>
          <Sparkles className="w-3 h-3" />
        </Link>
      </footer>
    </div>
  );
}

function LoadingSplashFallback() {
  return (
    <div className="min-h-dvh bg-zinc-950 flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 animate-pulse">
        <BrandLogo className="w-16 h-16 drop-shadow-[0_10px_24px_rgba(249,115,22,0.3)]" />
      </div>
      <p className="text-sm font-medium text-zinc-400 animate-pulse">
        Preparando tu detalle especial...
      </p>
    </div>
  );
}

export default function RecipientDetailPage() {
  return (
    <Suspense fallback={<LoadingSplashFallback />}>
      <RecipientExperienceContent />
    </Suspense>
  );
}
