"use client";

import { MessageCircle, QrCode } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { YAPE_CONFIG } from "@/lib/yapeConfig";

// Edita estos datos si deseas personalizar tu nombre o cambiar WhatsApp por un correo (mailto:):
const CREATOR_NAME = YAPE_CONFIG.holderName;
const CONTACT_LABEL = `WhatsApp +51 ${YAPE_CONFIG.phoneDisplay}`;
const CONTACT_HREF = `https://wa.me/${YAPE_CONFIG.whatsappNumber}`;

const LEGAL_LINKS = [
  { href: "/terminos-y-condiciones", label: "Términos y Condiciones" },
  { href: "/politica-de-privacidad", label: "Política de Privacidad" },
  { href: "/activacion-y-reembolsos", label: "Activación y Reembolsos" },
] as const;

export default function SiteFooter() {
  const [currentYear, setCurrentYear] = useState(2026);

  useEffect(() => {
    setCurrentYear(new Date().getFullYear());
  }, []);

  const isExternalContact = CONTACT_HREF.startsWith("http");

  return (
    <footer className="relative z-20 border-t border-zinc-800/80 bg-zinc-950/95 text-zinc-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-16 sm:py-8 space-y-5">
        {/* Top Row: Brand + Legal Links + Clickable Contact */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          {/* Brand */}
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-sm font-bold text-zinc-100 hover:text-amber-300 transition-colors w-fit"
          >
            <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 flex items-center justify-center text-zinc-950 shadow">
              <QrCode className="w-4 h-4 stroke-[2.5]" />
            </span>
            <span>
              Detalles<span className="text-amber-400">QR</span>
            </span>
          </Link>

          {/* Legal Navigation */}
          <nav
            aria-label="Enlaces legales"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium"
          >
            {LEGAL_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-zinc-400 hover:text-amber-300 transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Clickable Contact */}
          <a
            href={CONTACT_HREF}
            target={isExternalContact ? "_blank" : undefined}
            rel={isExternalContact ? "noreferrer" : undefined}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-300 hover:text-amber-300 transition-colors w-fit"
          >
            <MessageCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{CONTACT_LABEL}</span>
          </a>
        </div>

        {/* Bottom Copyright Row */}
        <div className="pt-4 border-t border-zinc-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-zinc-500">
          <p>
            © {currentYear} DetallesQR. Creado por{" "}
            <span className="text-zinc-300 font-medium">{CREATOR_NAME}</span>.
            Todos los derechos reservados.
          </p>
          <p className="text-zinc-600">
            Micro-detalles digitales personalizados con código QR
          </p>
        </div>
      </div>
    </footer>
  );
}
