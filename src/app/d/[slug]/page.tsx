"use client";

import {
  ArrowLeft,
  Clock,
  QrCode,
  RefreshCw,
  Sparkles,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import AmbientBackground from "@/components/AmbientBackground";
import GiftExperience from "@/components/GiftExperience";
import {
  createDemoGiftForSlug,
  fetchGiftCloudOrLocal,
  type GiftData,
  getGiftFromStorage,
  isGiftApproved,
  THEMES,
  type ThemeId,
} from "@/types/gift";

function RecipientExperienceContent() {
  const params = useParams<{ slug: string }>();
  const rawSlug = typeof params.slug === "string" ? params.slug : "especial";
  const slug = decodeURIComponent(rawSlug);
  const isDemoRoute = slug.toLowerCase().startsWith("demo");

  const [gift, setGift] = useState<GiftData>(() => createDemoGiftForSlug(slug));
  const [isLoadingGift, setIsLoadingGift] = useState(!isDemoRoute);
  const [isRechecking, setIsRechecking] = useState(false);

  const loadGiftData = useCallback(async () => {
    if (isDemoRoute) {
      setIsLoadingGift(false);
      return;
    }

    const localSaved = getGiftFromStorage(slug);
    if (localSaved) {
      setGift(localSaved);
    }

    const cloudOrLocalGift = await fetchGiftCloudOrLocal(slug);
    if (cloudOrLocalGift) {
      setGift(cloudOrLocalGift);
    } else if (!localSaved) {
      setGift(createDemoGiftForSlug(slug));
    }
    setIsLoadingGift(false);
  }, [slug, isDemoRoute]);

  useEffect(() => {
    let isMounted = true;
    if (isDemoRoute) return;

    setIsLoadingGift(true);
    const localSaved = getGiftFromStorage(slug);
    if (localSaved && isMounted) {
      setGift(localSaved);
    }

    fetchGiftCloudOrLocal(slug).then((cloudOrLocalGift) => {
      if (!isMounted) return;
      if (cloudOrLocalGift) {
        setGift(cloudOrLocalGift);
      } else if (!localSaved) {
        setGift(createDemoGiftForSlug(slug));
      }
      setIsLoadingGift(false);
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
    setGift((prev) => ({
      ...prev,
      theme: nextTheme,
      message: meta.defaultMessage,
      songTitle: meta.defaultSong,
    }));
  };

  const isLockedPending =
    !isDemoRoute && !isLoadingGift && !isGiftApproved(gift);

  return (
    <div className="relative min-h-dvh bg-zinc-950 text-zinc-100 flex flex-col overflow-x-clip">
      <AmbientBackground theme={gift.theme} />

      {/* Subtle Top Bar for SaaS Viral Loop */}
      <div className="fixed top-3 left-3 right-3 z-40 flex items-center justify-between gap-2 pointer-events-none">
        <Link
          href="/"
          className="pointer-events-auto inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-full bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-200 backdrop-blur-md shadow-lg transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          <span>Crear el mío</span>
        </Link>

        {/* ONLY shown on /d/demo-* routes so visitors can preview all 3 styles, hidden on real customer gifts! */}
        {isDemoRoute && (
          <div className="pointer-events-auto inline-flex items-center gap-1 p-1 pl-3 rounded-full bg-zinc-900/90 border border-zinc-800 backdrop-blur-md shadow-lg">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400 mr-0.5">
              Demo:
            </span>
            {(["hotwheels", "flores", "aniversario"] as ThemeId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => handleQuickDemoTheme(id)}
                title={`Probar estilo ${THEMES[id].name}`}
                className={`w-9 h-9 rounded-full text-base flex items-center justify-center transition-all cursor-pointer ${
                  gift.theme === id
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

      {/* Main Recipient Experience (Splash Unlock -> Themed Card) or Pending Payment Lock */}
      <main className="relative z-10 flex-1 flex flex-col">
        {isLoadingGift ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-16 h-16 rounded-3xl bg-zinc-900 border border-zinc-800 flex items-center justify-center animate-pulse mb-4">
              <QrCode className="w-7 h-7 text-amber-400" />
            </div>
            <p className="text-sm font-medium text-zinc-400 animate-pulse">
              Cargando tu detalle especial...
            </p>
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
                  Ir a DetallesQR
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
          <QrCode className="w-3.5 h-3.5" />
          <span>
            Hecho con DetallesQR • Crea un micro-detalle para alguien especial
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
      <div className="w-16 h-16 rounded-3xl bg-zinc-900 border border-zinc-800 flex items-center justify-center animate-pulse mb-4">
        <QrCode className="w-7 h-7 text-amber-400" />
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
