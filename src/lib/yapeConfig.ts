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
  holderName:
    process.env.NEXT_PUBLIC_YAPE_HOLDER?.trim() || "DetallesQR Studio",
  qrImagePath: "/yape-qr.webp",
  whatsappNumber:
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, "") ||
    (rawDigits.startsWith("51") ? rawDigits : `51${rawDigits}`),
} as const;

export function buildWhatsappNotifyUrl(params: {
  slug: string;
  senderName: string;
  recipientName: string;
  themeName: string;
  pricePen: string;
  buyerPhone: string;
}): string {
  const message = [
    "Hola! Acabo de realizar mi pago por Yape para activar mi Detalle QR.",
    `• Código: ${params.slug}`,
    `• Temática: ${params.themeName} (${params.pricePen})`,
    `• De / Para: ${params.senderName} → ${params.recipientName}`,
    `• Mi celular: ${params.buyerPhone}`,
    "Ya subí la captura del comprobante en la web. ¿Me ayudas a activarlo por favor?",
  ].join("\n");

  return `https://wa.me/${YAPE_CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
