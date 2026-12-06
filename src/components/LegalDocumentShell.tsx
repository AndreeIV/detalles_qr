import {
  ArrowLeft,
  Calendar,
  FileText,
  MessageCircle,
  QrCode,
} from "lucide-react";
import Link from "next/link";
import { YAPE_CONFIG } from "@/lib/yapeConfig";

export interface LegalSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

interface LegalDocumentShellProps {
  title: string;
  subtitle: string;
  lastUpdated: string;
  sections: LegalSection[];
}

export default function LegalDocumentShell({
  title,
  subtitle,
  lastUpdated,
  sections,
}: LegalDocumentShellProps) {
  const supportHref = `https://wa.me/${YAPE_CONFIG.whatsappNumber}?text=${encodeURIComponent(
    `Hola, tengo una consulta sobre "${title}" en DetallesQR.`,
  )}`;

  return (
    <div className="flex-1 bg-zinc-950 text-zinc-100">
      {/* Top Compact Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-xl">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-zinc-300 hover:text-amber-300 transition-colors min-h-[38px] px-3 py-1.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Volver al inicio</span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-bold text-white"
          >
            <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 flex items-center justify-center text-zinc-950">
              <QrCode className="w-4 h-4 stroke-[2.5]" />
            </span>
            <span>
              Detalles<span className="text-amber-400">QR</span>
            </span>
          </Link>
        </div>
      </header>

      {/* Main Readable Container */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        {/* Title & Metadata Header */}
        <div className="space-y-3 border-b border-zinc-800/80 pb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-semibold">
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span>Documento Legal • Perú</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
            {title}
          </h1>

          <p className="text-sm text-zinc-400 leading-relaxed">{subtitle}</p>

          <p className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-500 pt-1">
            <Calendar className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
            <span>Última actualización: {lastUpdated}</span>
          </p>
        </div>

        {/* Legal Sections */}
        <div className="space-y-4">
          {sections.map((section) => (
            <section
              key={section.heading}
              className="rounded-2xl bg-zinc-900/70 border border-zinc-800/90 p-5 sm:p-6 space-y-3"
            >
              <h2 className="text-base sm:text-lg font-bold text-zinc-100">
                {section.heading}
              </h2>

              <div className="space-y-2.5 text-sm text-zinc-300 leading-relaxed">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph.slice(0, 48)}>{paragraph}</p>
                ))}
              </div>

              {section.bullets && section.bullets.length > 0 && (
                <ul className="space-y-2 pt-1 text-sm text-zinc-400 leading-relaxed list-disc pl-5 marker:text-amber-400/80">
                  {section.bullets.map((bullet) => (
                    <li key={bullet.slice(0, 48)}>{bullet}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        {/* Direct Support Box */}
        <div className="rounded-2xl bg-amber-400/5 border border-amber-400/25 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-bold text-zinc-100">
              ¿Tienes alguna duda o solicitud?
            </p>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Escríbenos directamente por WhatsApp para atención de pedidos,
              correcciones o ejercicio de derechos sobre tus datos.
            </p>
          </div>
          <a
            href={supportHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-bold transition-colors shrink-0"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>WhatsApp +51 {YAPE_CONFIG.phoneDisplay}</span>
          </a>
        </div>

        {/* Bottom Back Link */}
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-amber-300 hover:text-amber-200 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Volver al inicio de DetallesQR</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
