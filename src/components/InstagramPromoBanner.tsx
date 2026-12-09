"use client";

import {
  ArrowRight,
  Camera,
  Check,
  Copy,
  ExternalLink,
  Gift,
  Sparkles,
  Tag,
} from "lucide-react";
import { useState } from "react";
import { InstagramIcon } from "@/components/BrandLogo";
import { trackEvent } from "@/lib/analytics";
import { INSTAGRAM_PROMO } from "@/lib/yapeConfig";

interface InstagramPromoBannerProps {
  onStartWithPromo: () => void;
}

export default function InstagramPromoBanner({
  onStartWithPromo,
}: InstagramPromoBannerProps) {
  const [copiedHandle, setCopiedHandle] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);

  const handleCopyHandle = async () => {
    trackEvent({ eventType: "promo_click", label: "copy_handle" });
    try {
      await navigator.clipboard.writeText(INSTAGRAM_PROMO.handle);
      setCopiedHandle(true);
      setTimeout(() => setCopiedHandle(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  const handleCopyCaption = async () => {
    trackEvent({ eventType: "promo_click", label: "copy_caption" });
    try {
      await navigator.clipboard.writeText(
        INSTAGRAM_PROMO.suggestedStoryCaption,
      );
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2200);
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <section
      id="promo-instagram"
      className="py-12 sm:py-16 border-b border-zinc-900 bg-zinc-950/90"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[28px] sm:rounded-[32px] border border-fuchsia-500/35 bg-gradient-to-br from-fuchsia-950/50 via-zinc-900/95 to-amber-950/40 p-6 sm:p-8 lg:p-10 shadow-[0_25px_70px_-20px_rgba(217,70,239,0.28)]">
          {/* Decorative Instagram-hue Glows */}
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-fuchsia-500/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-amber-500/15 blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Offer Copy & Price Anchor */}
            <div className="lg:col-span-5 space-y-4 text-center lg:text-left">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-fuchsia-500/25 via-rose-500/25 to-amber-500/25 border border-fuchsia-400/40 text-fuchsia-200 text-xs font-bold tracking-wide">
                <InstagramIcon className="w-3.5 h-3.5 text-pink-300 shrink-0" />
                <span>PROMO LANZAMIENTO • 50% OFF</span>
              </div>

              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white leading-tight">
                Llévate tu detalle por solo{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-pink-400 to-fuchsia-400">
                  {INSTAGRAM_PROMO.promoPricePen}
                </span>
              </h2>

              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                Sube una historia a Instagram mostrando{" "}
                <strong className="text-white">Grelly</strong> de fondo,
                menciona a{" "}
                <strong className="text-amber-300">
                  {INSTAGRAM_PROMO.handle}
                </strong>{" "}
                y paga la mitad con Yape en 15 segundos.
              </p>

              {/* Price Anchor Comparison Pill */}
              <div className="inline-flex flex-wrap items-center justify-center lg:justify-start gap-3 rounded-2xl bg-zinc-950/85 border border-zinc-800 px-4 py-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-semibold text-zinc-500 line-through">
                    {INSTAGRAM_PROMO.regularPricePen}
                  </span>
                  <span className="text-2xl sm:text-3xl font-black text-emerald-400 tabular-nums">
                    {INSTAGRAM_PROMO.promoPricePen}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[11px] font-bold">
                  <Tag className="w-3 h-3" />
                  <span>Ahorras {INSTAGRAM_PROMO.savingsPen}</span>
                </span>
              </div>

              {/* Quick Helper Actions */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyHandle}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-xl bg-zinc-950/90 hover:bg-zinc-800 border border-fuchsia-400/35 text-xs font-bold text-fuchsia-200 transition-colors cursor-pointer"
                >
                  {copiedHandle ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>¡{INSTAGRAM_PROMO.handle} copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-pink-300" />
                      <span>Copiar {INSTAGRAM_PROMO.handle}</span>
                    </>
                  )}
                </button>

                <a
                  href={INSTAGRAM_PROMO.profileUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() =>
                    trackEvent({
                      eventType: "promo_click",
                      label: "open_instagram",
                    })
                  }
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600/30 to-amber-500/25 hover:from-fuchsia-600/45 hover:to-amber-500/40 border border-pink-400/40 text-xs font-bold text-white transition-all"
                >
                  <InstagramIcon className="w-3.5 h-3.5 text-pink-300" />
                  <span>Ir a Instagram</span>
                  <ExternalLink className="w-3 h-3 opacity-80" />
                </a>
              </div>
            </div>

            {/* Right 3-Step Visual Guide + CTA */}
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-2xl bg-zinc-950/80 border border-zinc-800/90 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="w-8 h-8 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-300 flex items-center justify-center">
                      <Camera className="w-4 h-4" />
                    </span>
                    <span className="text-[10px] font-mono font-bold text-zinc-500">
                      PASO 01
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white">
                    Foto o captura
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Toma una captura de esta web o una foto mientras
                    personalizas tu detalle.
                  </p>
                </div>

                <div className="rounded-2xl bg-zinc-950/80 border border-fuchsia-500/30 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="w-8 h-8 rounded-xl bg-fuchsia-500/15 border border-fuchsia-400/35 text-fuchsia-300 flex items-center justify-center">
                      <InstagramIcon className="w-4 h-4" />
                    </span>
                    <span className="text-[10px] font-mono font-bold text-fuchsia-400">
                      PASO 02
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white">
                    Menciona {INSTAGRAM_PROMO.handle}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Súbela a tu Historia de Instagram etiquetando a{" "}
                    <strong className="text-fuchsia-200">
                      {INSTAGRAM_PROMO.handle}
                    </strong>{" "}
                    para que nos llegue el aviso.
                  </p>
                </div>

                <div className="rounded-2xl bg-zinc-950/80 border border-emerald-500/30 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 flex items-center justify-center">
                      <Gift className="w-4 h-4" />
                    </span>
                    <span className="text-[10px] font-mono font-bold text-emerald-400">
                      PASO 03
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white">
                    Yapea solo {INSTAGRAM_PROMO.promoPricePen}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Al activar tu QR, marca{" "}
                    <strong className="text-emerald-300">50% OFF IG</strong>,
                    escribe tu @usuario y listo.
                  </p>
                </div>
              </div>

              {/* Ready-to-paste caption + Direct CTA */}
              <div className="rounded-2xl bg-zinc-950/85 border border-zinc-800 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-400" />
                    <span>Idea lista para tu historia</span>
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyCaption}
                    className="group inline-flex items-center gap-1.5 text-left text-xs text-zinc-200 hover:text-amber-200 transition-colors cursor-pointer"
                    title="Copiar texto sugerido"
                  >
                    <span className="italic truncate max-w-[260px] sm:max-w-xs">
                      “{INSTAGRAM_PROMO.suggestedStoryCaption}”
                    </span>
                    {copiedCaption ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-zinc-500 group-hover:text-amber-300 shrink-0" />
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    trackEvent({
                      eventType: "promo_click",
                      label: "cta_banner",
                    });
                    onStartWithPromo();
                  }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-gradient-to-r from-fuchsia-500 via-rose-500 to-amber-400 text-zinc-950 shadow-lg shadow-fuchsia-500/20 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <span>
                    Crear mi detalle por {INSTAGRAM_PROMO.promoPricePen}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
