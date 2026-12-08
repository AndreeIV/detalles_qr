/**
 * Configuración centralizada del cobro por Yape directo.
 *
 * Para usar tu código QR real de Yape:
 * 1. Guarda la imagen de tu QR de Yape en: public/yape-qr.webp
 * 2. (Opcional) Cambia tu nombre de titular o número aquí o en .env.local:
 *    NEXT_PUBLIC_YAPE_PHONE="938 985 009"
 *    NEXT_PUBLIC_YAPE_HOLDER="Tu Nombre o Negocio"
 */

const rawEnvPhone = process.env.NEXT_PUBLIC_YAPE_PHONE?.trim() || "938 985 009";
const rawDigits = rawEnvPhone.replace(/\D/g, "") || "938985009";

export const YAPE_CONFIG = {
  phoneDisplay: rawEnvPhone,
  phoneRaw: rawDigits,
  holderName: process.env.NEXT_PUBLIC_YAPE_HOLDER?.trim() || "Grelly Studio",
  qrImagePath: "/yape-qr.webp",
  whatsappNumber:
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, "") ||
    (rawDigits.startsWith("51") ? rawDigits : `51${rawDigits}`),
} as const;

export const INSTAGRAM_PROMO = {
  handle: "@grelly.pe",
  username: "grelly.pe",
  profileUrl: "https://instagram.com/grelly.pe",
  promoPricePen: "S/ 7.00",
  regularPricePen: "S/ 14.90",
  savingsPen: "S/ 7.90",
  discountBadge: "50% OFF",
  suggestedStoryCaption: "Creando un detalle sorpresa en @grelly.pe ✨🎁",
} as const;

export function normalizeInstagramHandle(raw?: string | null): string {
  const cleaned = String(raw || "")
    .trim()
    .replace(/^@+/, "")
    .replace(/[^a-zA-Z0-9._]/g, "")
    .slice(0, 30);
  return cleaned ? `@${cleaned}` : "";
}

export function buildWhatsappNotifyUrl(params: {
  slug: string;
  senderName: string;
  recipientName: string;
  themeName: string;
  pricePen: string;
  buyerPhone: string;
  instagramHandle?: string;
}): string {
  const lines = [
    "Hola! Acabo de realizar mi pago por Yape para activar mi detalle en Grelly.",
    `• Código: ${params.slug}`,
    `• Temática: ${params.themeName} (${params.pricePen})`,
    `• De / Para: ${params.senderName} → ${params.recipientName}`,
    `• Mi celular: ${params.buyerPhone}`,
  ];
  if (params.instagramHandle) {
    lines.push(
      `• Promo 50% OFF Historia IG: ${params.instagramHandle} (etiquetando a ${INSTAGRAM_PROMO.handle})`,
    );
  }
  lines.push(
    "Ya subí la captura del comprobante en la web. ¿Me ayudas a activarlo por favor?",
  );
  const message = lines.join("\n");

  return `https://wa.me/${YAPE_CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
