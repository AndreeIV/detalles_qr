"use client";

import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileImage,
  History,
  ImagePlus,
  Loader2,
  MessageCircle,
  Phone,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  Wand2,
  X,
  XCircle,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { InstagramIcon } from "@/components/BrandLogo";
import { trackEvent } from "@/lib/analytics";
import {
  buildWhatsappNotifyUrl,
  INSTAGRAM_PROMO,
  normalizeInstagramHandle,
  YAPE_CONFIG,
} from "@/lib/yapeConfig";
import {
  compressImageFileToDataUrl,
  fetchGiftCloudOrLocal,
  type GiftData,
  getLastCreatedGiftFromStorage,
  isGiftApproved,
  normalizePhoneDigits,
  recoverGiftsByPhoneAndRecipient,
  saveGiftCloudOrLocal,
  THEMES,
} from "@/types/gift";

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  gift: GiftData;
  initialMode?: "pay" | "recover";
  canActivateNewQr?: boolean;
  onStartEditing?: () => void;
  instagramPromoEnabled?: boolean;
  defaultInstagramPromo?: boolean;
}

type LocalHostChoice = "wifi" | "tailscale";

const WIFI_LOCAL_ORIGIN = "http://192.168.100.20:3000";
const TAILSCALE_ORIGIN = "http://100.92.45.3:3000";

export default function PaymentModal({
  isOpen,
  onClose,
  gift,
  initialMode = "pay",
  canActivateNewQr = true,
  onStartEditing,
  instagramPromoEnabled = true,
  defaultInstagramPromo = false,
}: PaymentModalProps) {
  const [modalTab, setModalTab] = useState<"pay" | "recover">(initialMode);
  const [buyerPhone, setBuyerPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [useInstagramPromo, setUseInstagramPromo] = useState(false);
  const [instagramHandleInput, setInstagramHandleInput] = useState("");
  const [instagramError, setInstagramError] = useState("");
  const [copiedIgHandle, setCopiedIgHandle] = useState(false);
  const [receiptDataUrl, setReceiptDataUrl] = useState<string | null>(null);
  const [receiptFileName, setReceiptFileName] = useState<string | null>(null);
  const [receiptError, setReceiptError] = useState("");
  const [yapeQrLoadError, setYapeQrLoadError] = useState(false);

  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [confirmedGift, setConfirmedGift] = useState<GiftData | null>(null);
  const [savedInCloud, setSavedInCloud] = useState(false);
  const [realQrDataUrl, setRealQrDataUrl] = useState<string | null>(null);
  const [isLocalhostEnv, setIsLocalhostEnv] = useState(false);
  const [hostChoice, setHostChoice] = useState<LocalHostChoice>("tailscale");

  // Recovery states
  const [lastLocalGift, setLastLocalGift] = useState<GiftData | null>(null);
  const [recoverPhone, setRecoverPhone] = useState("");
  const [recoverRecipient, setRecoverRecipient] = useState("");
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveredList, setRecoveredList] = useState<GiftData[]>([]);
  const [recoverError, setRecoverError] = useState("");

  const receiptInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setModalTab(initialMode);
      if (initialMode === "pay" && canActivateNewQr) {
        trackEvent({ eventType: "checkout_open", theme: gift.theme });
      }
      if (instagramPromoEnabled && defaultInstagramPromo) {
        setUseInstagramPromo(true);
      } else if (!instagramPromoEnabled) {
        setUseInstagramPromo(false);
      }
      const localCached = getLastCreatedGiftFromStorage();
      setLastLocalGift(localCached);
      setRecoverError("");
      // Sync latest approval status for cached local gift if present (clears it if deleted in /admin)
      if (localCached?.slug) {
        fetchGiftCloudOrLocal(localCached.slug).then((fresh) => {
          setLastLocalGift(fresh);
        });
      }
    }
  }, [
    isOpen,
    initialMode,
    canActivateNewQr,
    gift.theme,
    instagramPromoEnabled,
    defaultInstagramPromo,
  ]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const h = window.location.hostname;
      setIsLocalhostEnv(h === "localhost" || h === "127.0.0.1");
    }
  }, []);

  const confirmedSlug = confirmedGift?.slug || null;
  const confirmedApproved = isGiftApproved(confirmedGift);
  const displayGift = confirmedGift || gift;
  const sharePath = confirmedSlug ? `/d/${confirmedSlug}` : "";

  // Auto-poll Supabase every 5 seconds while waiting for admin approval of Yape receipt
  useEffect(() => {
    if (!isOpen || !confirmedGift?.slug) return;
    if (confirmedGift.paymentStatus !== "pending") return;

    let active = true;
    const checkApproval = async () => {
      const fresh = await fetchGiftCloudOrLocal(confirmedGift.slug);
      if (active && fresh && fresh.paymentStatus !== "pending") {
        setConfirmedGift(fresh);
        setLastLocalGift(fresh);
      }
    };

    const intervalId = window.setInterval(checkApproval, 5000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [isOpen, confirmedGift?.slug, confirmedGift?.paymentStatus]);

  const getScannableFullUrl = () => {
    if (!confirmedSlug || typeof window === "undefined") return "";
    const h = window.location.hostname;
    if (h === "localhost" || h === "127.0.0.1") {
      const base =
        hostChoice === "tailscale" ? TAILSCALE_ORIGIN : WIFI_LOCAL_ORIGIN;
      return `${base}${sharePath}`;
    }
    return `${window.location.origin}${sharePath}`;
  };

  // Generate 100% REAL scannable QR code ONLY when payment is approved
  useEffect(() => {
    if (!confirmedSlug || !confirmedApproved || typeof window === "undefined") {
      setRealQrDataUrl(null);
      return;
    }
    const targetUrl =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1"
        ? `${hostChoice === "tailscale" ? TAILSCALE_ORIGIN : WIFI_LOCAL_ORIGIN}/d/${confirmedSlug}`
        : `${window.location.origin}/d/${confirmedSlug}`;

    QRCode.toDataURL(targetUrl, {
      width: 600,
      margin: 2,
      errorCorrectionLevel: "H",
      color: {
        dark: "#09090b",
        light: "#ffffff",
      },
    })
      .then((url) => setRealQrDataUrl(url))
      .catch(() => setRealQrDataUrl(null));
  }, [confirmedSlug, confirmedApproved, hostChoice]);

  if (!isOpen) return null;

  const themeMeta = THEMES[displayGift.theme];

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(YAPE_CONFIG.phoneRaw);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleReceiptFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReceiptError("");
    setReceiptFileName(file.name);
    try {
      const compressed = await compressImageFileToDataUrl(file, 1100, 0.82);
      setReceiptDataUrl(compressed);
    } catch {
      setReceiptError("No pudimos leer la imagen. Intenta con otra captura.");
    }
  };

  const handleRemoveReceipt = () => {
    setReceiptDataUrl(null);
    setReceiptFileName(null);
    if (receiptInputRef.current) {
      receiptInputRef.current.value = "";
    }
  };

  const buildSlug = () => {
    const cleanPart = (text: string, fallback: string) =>
      (text.trim() || fallback)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 14) || fallback;

    const toSlug = cleanPart(gift.recipientName, "especial");
    const fromSlug = cleanPart(gift.senderName, "detalle");
    const uniqueCode = Math.random().toString(36).substring(2, 6);
    return `${gift.theme}-${fromSlug}-para-${toSlug}-${uniqueCode}`;
  };

  const isPromoActive = instagramPromoEnabled && useInstagramPromo;
  const activeCheckoutPricePen = isPromoActive
    ? INSTAGRAM_PROMO.promoPricePen
    : THEMES[gift.theme].pricePen;

  const handleCopyIgHandle = async () => {
    try {
      await navigator.clipboard.writeText(INSTAGRAM_PROMO.handle);
      setCopiedIgHandle(true);
      setTimeout(() => setCopiedIgHandle(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleConfirmPayment = async () => {
    let hasError = false;
    const cleanIg = isPromoActive
      ? normalizeInstagramHandle(instagramHandleInput)
      : "";
    if (isPromoActive && cleanIg.length < 2) {
      setInstagramError(
        `Ingresa tu @usuario de Instagram con el que mencionaste a ${INSTAGRAM_PROMO.handle}.`,
      );
      hasError = true;
    } else {
      setInstagramError("");
    }

    if (!receiptDataUrl) {
      setReceiptError(
        "Sube la captura de pantalla de tu Yapeo para poder verificar el pago.",
      );
      hasError = true;
    } else {
      setReceiptError("");
    }

    const cleanBuyerDigits = normalizePhoneDigits(buyerPhone);
    if (cleanBuyerDigits.length < 6) {
      setPhoneError(
        "Ingresa tu número de celular (mínimo 6 dígitos) para avisarte y recuperar tu QR.",
      );
      hasError = true;
    } else {
      setPhoneError("");
    }

    if (hasError) return;

    setIsConfirming(true);
    const finalSlug = buildSlug();
    const newGift: GiftData = {
      ...gift,
      slug: finalSlug,
      buyerPhone: cleanBuyerDigits,
      isPaid: false,
      paymentStatus: "pending",
      paymentAmount: activeCheckoutPricePen,
      instagramHandle: cleanIg || undefined,
    };
    const { savedToCloud, finalGift } = await saveGiftCloudOrLocal(
      newGift,
      receiptDataUrl,
    );
    setSavedInCloud(savedToCloud);
    setLastLocalGift(finalGift);
    trackEvent({
      eventType: "order_submitted",
      theme: gift.theme,
      label: cleanIg ? "promo_ig" : "regular",
    });
    setIsConfirming(false);
    setConfirmedGift(finalGift);
  };

  const handleManualStatusCheck = async () => {
    if (!confirmedGift?.slug) return;
    setIsCheckingStatus(true);
    const fresh = await fetchGiftCloudOrLocal(confirmedGift.slug);
    if (fresh) {
      setConfirmedGift(fresh);
      setLastLocalGift(fresh);
    } else {
      // Order was deleted from admin panel
      setConfirmedGift(null);
      setLastLocalGift(null);
      setModalTab("recover");
      setRecoverError("Este pedido fue eliminado y ya no está disponible.");
    }
    setIsCheckingStatus(false);
  };

  const handleOpenLocalCachedGift = async () => {
    if (!lastLocalGift) return;
    setIsRecovering(true);
    const fresh = await fetchGiftCloudOrLocal(lastLocalGift.slug);
    if (!fresh) {
      setLastLocalGift(null);
      setRecoverError("Este detalle fue eliminado y ya no está disponible.");
      setIsRecovering(false);
      return;
    }
    setSavedInCloud(true);
    setLastLocalGift(fresh);
    setConfirmedGift(fresh);
    setIsRecovering(false);
  };

  const handleRecoverSearch = async () => {
    if (
      normalizePhoneDigits(recoverPhone).length < 6 &&
      recoverPhone.trim().length < 2
    ) {
      setRecoverError("Ingresa el número de celular con el que creaste el QR.");
      return;
    }
    if (recoverRecipient.trim().length < 2) {
      setRecoverError("Ingresa el nombre del destinatario (ej. Valentina).");
      return;
    }
    setRecoverError("");
    setIsRecovering(true);
    const found = await recoverGiftsByPhoneAndRecipient(
      recoverPhone,
      recoverRecipient,
    );
    setIsRecovering(false);
    setRecoveredList(found);
    if (found.length === 1) {
      // Open the single found gift directly on the QR download screen!
      setSavedInCloud(true);
      setConfirmedGift(found[0]);
    } else if (found.length === 0) {
      setRecoverError(
        "No encontramos un detalle con ese celular y destinatario. Verifica los datos.",
      );
    }
  };

  const handleCopyLink = async () => {
    if (!confirmedSlug || typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(getScannableFullUrl());
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  /**
   * Downloads just the clean high-res QR code image (600x600 PNG)
   */
  const handleDownloadOnlyQr = () => {
    if (!realQrDataUrl || !confirmedSlug) return;
    const link = document.createElement("a");
    link.download = `QR-${confirmedSlug}.png`;
    link.href = realQrDataUrl;
    link.click();
  };

  /**
   * Generates and downloads a 1080x1350 HD luxury editorial printable gift card with the real QR code
   */
  const handleDownloadPrintableCard = () => {
    if (!realQrDataUrl || !confirmedSlug) return;

    const qrImg = new window.Image();
    qrImg.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const palette =
        displayGift.theme === "hotwheels"
          ? {
              bgTop: "#061326",
              bgMid: "#0b192c",
              bgBot: "#05070b",
              glowA: "rgba(56, 189, 248, 0.22)",
              glowB: "rgba(249, 115, 22, 0.18)",
              gold: "#fb923c",
              goldSoft: "rgba(251, 146, 60, 0.38)",
              cream: "#f8fafc",
              subtitle: "EDICIÓN LIMITADA • COLECCIÓN PRIVADA",
            }
          : displayGift.theme === "flores"
            ? {
                bgTop: "#1f1206",
                bgMid: "#140d06",
                bgBot: "#080604",
                glowA: "rgba(250, 204, 21, 0.22)",
                glowB: "rgba(245, 158, 11, 0.15)",
                gold: "#eab308",
                goldSoft: "rgba(234, 179, 8, 0.38)",
                cream: "#fef9c3",
                subtitle: "PRIMAVERA ETERNA • DETALLE EXCLUSIVO",
              }
            : displayGift.theme === "navidad"
              ? {
                  bgTop: "#092616",
                  bgMid: "#360a12",
                  bgBot: "#0c0507",
                  glowA: "rgba(250, 204, 21, 0.24)",
                  glowB: "rgba(220, 38, 38, 0.2)",
                  gold: "#facc15",
                  goldSoft: "rgba(250, 204, 21, 0.42)",
                  cream: "#fef9c3",
                  subtitle: "EDICIÓN NAVIDAD • REGALO ESPECIAL",
                }
              : {
                  bgTop: "#260713",
                  bgMid: "#16050c",
                  bgBot: "#080406",
                  glowA: "rgba(244, 63, 94, 0.24)",
                  glowB: "rgba(251, 113, 133, 0.14)",
                  gold: "#fda4af",
                  goldSoft: "rgba(253, 164, 175, 0.38)",
                  cream: "#fff1f2",
                  subtitle: "NUESTRA HISTORIA • EDICIÓN ESPECIAL",
                };

      // 1. Deep Velvet Background Gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1350);
      bgGrad.addColorStop(0, palette.bgTop);
      bgGrad.addColorStop(0.5, palette.bgMid);
      bgGrad.addColorStop(1, palette.bgBot);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 1080, 1350);

      // 2. Soft Radial Ambient Spotlights
      const topGlow = ctx.createRadialGradient(540, 240, 20, 540, 240, 520);
      topGlow.addColorStop(0, palette.glowA);
      topGlow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, 1080, 1350);

      const centerGlow = ctx.createRadialGradient(540, 720, 40, 540, 720, 480);
      centerGlow.addColorStop(0, palette.glowB);
      centerGlow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = centerGlow;
      ctx.fillRect(0, 0, 1080, 1350);

      // Subtle Golden Stardust Dots
      const dustCoords = [
        [140, 180, 2.2],
        [930, 195, 2.5],
        [185, 520, 1.8],
        [895, 490, 2.0],
        [150, 940, 2.4],
        [920, 960, 1.9],
        [240, 1160, 1.6],
        [840, 1140, 2.1],
      ];
      ctx.fillStyle = palette.goldSoft;
      for (const [dx, dy, dr] of dustCoords) {
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Double Luxury Editorial Frame + Corner Diamonds
      ctx.strokeStyle = palette.goldSoft;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(46, 46, 988, 1258, 36);
      ctx.stroke();

      ctx.strokeStyle = palette.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(68, 68, 944, 1214, 26);
      ctx.stroke();

      // Corner Ornamental Diamonds
      const drawDiamond = (cx: number, cy: number, size: number) => {
        ctx.fillStyle = palette.gold;
        ctx.beginPath();
        ctx.moveTo(cx, cy - size);
        ctx.lineTo(cx + size, cy);
        ctx.lineTo(cx, cy + size);
        ctx.lineTo(cx - size, cy);
        ctx.closePath();
        ctx.fill();
      };
      drawDiamond(96, 96, 7);
      drawDiamond(984, 96, 7);
      drawDiamond(96, 1254, 7);
      drawDiamond(984, 1254, 7);

      // 4. Editorial Header & Recipient Typography
      ctx.fillStyle = palette.gold;
      ctx.font = "600 21px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`❖   ${palette.subtitle}   ❖`, 540, 145);

      ctx.fillStyle = "#a1a1aa";
      ctx.font = "500 22px Georgia, serif";
      ctx.fillText("U N   D E T A L L E   E S P E C I A L   P A R A", 540, 205);

      const recipient = (
        displayGift.recipientName.trim() || "Persona Especial"
      ).slice(0, 24);
      ctx.fillStyle = palette.cream;
      ctx.font = "italic bold 74px Georgia, serif";
      ctx.fillText(recipient, 540, 290);

      // Ornamental Divider under Name
      ctx.strokeStyle = palette.goldSoft;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(310, 328);
      ctx.lineTo(512, 328);
      ctx.moveTo(568, 328);
      ctx.lineTo(770, 328);
      ctx.stroke();
      drawDiamond(540, 328, 6);

      ctx.fillStyle = "#d4d4d8";
      ctx.font = "italic 29px Georgia, serif";
      ctx.fillText(
        "“Hay momentos que merecen guardarse para siempre”",
        540,
        378,
      );

      // 5. Boutique Double-Matted Pedestal for QR Code
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
      ctx.shadowBlur = 45;
      ctx.shadowOffsetY = 18;
      ctx.fillStyle = "#fcfaf5";
      ctx.beginPath();
      ctx.roundRect(230, 425, 620, 650, 38);
      ctx.fill();
      ctx.restore();

      // Inner Gold Border inside Ivory Pedestal
      ctx.strokeStyle = palette.gold;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(252, 447, 576, 606, 26);
      ctx.stroke();

      // Draw Real Scannable QR Code
      ctx.drawImage(qrImg, 285, 472, 510, 510);

      // Elegant Pill inside Pedestal Bottom
      ctx.fillStyle = "#18181b";
      ctx.beginPath();
      ctx.roundRect(335, 990, 410, 44, 22);
      ctx.fill();

      ctx.fillStyle = palette.gold;
      ctx.font = "bold 19px system-ui, -apple-system, sans-serif";
      ctx.fillText("ESCANÉAME CON TU CÁMARA", 540, 1019);

      // 6. Calligraphic Footer & Sender Signature
      ctx.fillStyle = "#e4e4e7";
      ctx.font = "italic 28px Georgia, serif";
      ctx.fillText(
        "Sube el volumen de tu celular para vivir la experiencia completa 🎵",
        540,
        1135,
      );

      const sender = (
        displayGift.senderName.trim() || "Alguien que te quiere"
      ).slice(0, 28);
      ctx.fillStyle = palette.cream;
      ctx.font = "italic bold 42px Georgia, serif";
      ctx.fillText(
        displayGift.theme === "navidad"
          ? `¡Feliz Navidad! De: ${sender}`
          : `Con todo mi cariño, ${sender}`,
        540,
        1198,
      );

      // Bottom Seal
      ctx.fillStyle = palette.goldSoft;
      ctx.font = "600 18px system-ui, -apple-system, sans-serif";
      ctx.fillText(
        displayGift.theme === "navidad"
          ? `GRELLY  •  EDICIÓN NAVIDAD • ${displayGift.recipientRelation?.toUpperCase() || "FELICES FIESTAS"}`
          : `GRELLY  •  HISTORIA DESDE ${displayGift.startDate || "HOY"}`,
        540,
        1252,
      );

      // Trigger PNG download
      const link = document.createElement("a");
      link.download = `Tarjeta-Grelly-${confirmedSlug}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    qrImg.src = realQrDataUrl;
  };

  const handleResetAndClose = () => {
    setConfirmedGift(null);
    setIsConfirming(false);
    setIsCheckingStatus(false);
    setRealQrDataUrl(null);
    setRecoveredList([]);
    setRecoverError("");
    setReceiptError("");
    setPhoneError("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-zinc-900 border border-zinc-800 shadow-2xl overflow-hidden text-zinc-100 max-h-[92dvh] overflow-y-auto no-scrollbar">
        {/* Close Button */}
        <button
          type="button"
          onClick={handleResetAndClose}
          aria-label="Cerrar modal"
          className="absolute top-3.5 right-3.5 z-10 w-9 h-9 flex items-center justify-center rounded-full bg-zinc-800/90 text-zinc-300 hover:text-white hover:bg-zinc-700 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {!confirmedSlug ? (
          <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
            {/* Top Mode Switcher: New Payment vs Recover Existing QR */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-zinc-950 border border-zinc-800 mr-10">
              <button
                type="button"
                onClick={() => setModalTab("pay")}
                className={`py-2.5 px-2 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  modalTab === "pay"
                    ? "bg-zinc-800 text-white shadow"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <QrCode className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="sm:hidden">Activar QR</span>
                <span className="hidden sm:inline">Activar Nuevo QR</span>
              </button>
              <button
                type="button"
                onClick={() => setModalTab("recover")}
                className={`py-2.5 px-2 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  modalTab === "recover"
                    ? "bg-zinc-800 text-white shadow"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Search className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="sm:hidden">Recuperar QR</span>
                <span className="hidden sm:inline">Recuperar mi QR</span>
              </button>
            </div>

            {modalTab === "pay" ? (
              !canActivateNewQr ? (
                /* Guard when user hasn't started editing a gift yet */
                <div className="py-5 px-3 text-center space-y-4">
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center text-amber-400 shadow-lg shadow-amber-500/10">
                    <Wand2 className="w-7 h-7" />
                  </div>

                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-[11px] font-semibold">
                      <Sparkles className="w-3 h-3" />
                      <span>Paso previo requerido</span>
                    </span>
                    <h2
                      id="payment-modal-title"
                      className="text-xl font-bold text-zinc-50"
                    >
                      Primero personaliza tu detalle
                    </h2>
                    <p className="text-xs text-zinc-400 leading-relaxed max-w-xs mx-auto">
                      Aún no has editado ningún detalle. Elige tu temática,
                      escribe tu dedicatoria, sube tu foto y selecciona tu
                      canción favorita antes de realizar el pago y generar tu
                      código QR.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-zinc-950/90 border border-zinc-800/90 p-3.5 text-left space-y-2 text-xs text-zinc-300">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>
                        1. Elige temática (Hot Wheels, Flores, Aniversario)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>
                        2. Agrega nombres, fecha, foto y fragmento musical
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>3. Activa tu QR real y descarga tu tarjeta HD</span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        handleResetAndClose();
                        onStartEditing?.();
                      }}
                      className="w-full py-3.5 px-5 rounded-2xl font-bold text-sm bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-zinc-950 shadow-lg shadow-orange-500/20 hover:brightness-105 flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Ir a Personalizar mi Detalle</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setModalTab("recover")}
                      className="w-full py-2.5 px-4 rounded-xl font-semibold text-xs text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60 transition-colors cursor-pointer"
                    >
                      ¿Ya compraste uno antes? Volver a Recuperar mi QR →
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Header */}
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#742384]/25 border border-purple-500/40 text-purple-200 text-[11px] font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5 text-purple-300" />
                      <span>Pago Directo con Yape • Verificación Segura</span>
                    </div>
                    <h2
                      id="payment-modal-title"
                      className="text-xl font-bold text-zinc-50"
                    >
                      Paga con Yape y activa tu QR
                    </h2>
                    <p className="text-xs text-zinc-400">
                      Temática{" "}
                      <strong className="text-zinc-200">
                        {themeMeta.emoji} {themeMeta.name}
                      </strong>{" "}
                      • Acceso ilimitado + música + tarjeta HD
                    </p>
                  </div>

                  {/* Optional 50% OFF Instagram Story Promo Toggle Card */}
                  {instagramPromoEnabled && (
                    <div
                      className={`rounded-2xl border p-3.5 space-y-3 transition-all ${
                        isPromoActive
                          ? "bg-gradient-to-br from-fuchsia-950/60 via-zinc-950 to-amber-950/40 border-fuchsia-400/55 shadow-lg shadow-fuchsia-950/30"
                          : "bg-zinc-950/85 border-fuchsia-500/25 hover:border-fuchsia-400/45"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setUseInstagramPromo((prev) => {
                            const next = !prev;
                            if (next) {
                              trackEvent({
                                eventType: "promo_click",
                                theme: gift.theme,
                                label: "checkout_toggle_on",
                              });
                            }
                            return next;
                          });
                          setInstagramError("");
                        }}
                        className="w-full flex items-center justify-between gap-2.5 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                              isPromoActive
                                ? "bg-gradient-to-br from-fuchsia-500 via-rose-500 to-amber-400 text-zinc-950"
                                : "bg-fuchsia-500/15 border border-fuchsia-400/35 text-fuchsia-300"
                            }`}
                          >
                            <InstagramIcon className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white flex flex-wrap items-center gap-1.5">
                              <span>
                                Paga solo {INSTAGRAM_PROMO.promoPricePen}
                              </span>
                              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
                                {INSTAGRAM_PROMO.discountBadge}
                              </span>
                            </p>
                            <p className="text-[11px] text-zinc-400 leading-snug">
                              Subiendo 1 historia mencionando a{" "}
                              <strong className="text-fuchsia-200">
                                {INSTAGRAM_PROMO.handle}
                              </strong>
                            </p>
                          </div>
                        </div>

                        <span
                          className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                            isPromoActive
                              ? "bg-emerald-500 justify-end"
                              : "bg-zinc-800 border border-zinc-700 justify-start"
                          }`}
                        >
                          <span className="w-5 h-5 rounded-full bg-white shadow" />
                        </span>
                      </button>

                      {isPromoActive && (
                        <div className="pt-2.5 border-t border-fuchsia-500/25 space-y-2.5 animate-in fade-in duration-200">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={handleCopyIgHandle}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-fuchsia-400/35 text-[11px] font-semibold text-fuchsia-200 cursor-pointer"
                            >
                              {copiedIgHandle ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-400" />
                                  <span>¡Copiado!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copiar {INSTAGRAM_PROMO.handle}</span>
                                </>
                              )}
                            </button>

                            <a
                              href={INSTAGRAM_PROMO.profileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-fuchsia-500/20 hover:bg-fuchsia-500/30 border border-fuchsia-400/35 text-[11px] font-semibold text-white"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Abrir Instagram</span>
                            </a>
                          </div>

                          <div className="space-y-1">
                            <label
                              htmlFor="instagramHandleInput"
                              className="text-[11px] font-semibold text-fuchsia-200 flex items-center gap-1.5"
                            >
                              <Tag className="w-3 h-3 text-amber-300" />
                              <span>
                                Tu @usuario de Instagram (para validar tu
                                historia)
                              </span>
                            </label>
                            <input
                              id="instagramHandleInput"
                              type="text"
                              maxLength={32}
                              value={instagramHandleInput}
                              onChange={(e) => {
                                setInstagramHandleInput(e.target.value);
                                if (instagramError) setInstagramError("");
                              }}
                              placeholder="Ej. @tu.usuario"
                              className="w-full rounded-xl bg-zinc-900 border border-fuchsia-500/35 px-3 py-2 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-fuchsia-400/50"
                            />
                            {instagramError ? (
                              <p className="text-[11px] text-rose-400 font-medium">
                                ⚠️ {instagramError}
                              </p>
                            ) : (
                              <p className="text-[10px] text-zinc-400 leading-relaxed">
                                Sube captura o foto de Grelly a tu historia
                                etiquetando a{" "}
                                <strong className="text-amber-300">
                                  {INSTAGRAM_PROMO.handle}
                                </strong>{" "}
                                y yapea{" "}
                                <strong className="text-emerald-300">
                                  {INSTAGRAM_PROMO.promoPricePen}
                                </strong>
                                .
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Yape Official Payment Box (Real QR Image + Number + Holder) */}
                  <div className="rounded-2xl p-3.5 sm:p-4 border bg-[#742384]/15 border-[#a855f7]/40 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-200">
                        <span className="w-2 h-2 rounded-full bg-[#00d2b4] shrink-0" />
                        <span>Paso 1: Yapea el monto exacto</span>
                      </span>
                      <div className="flex items-baseline gap-2 whitespace-nowrap shrink-0">
                        {isPromoActive && (
                          <span className="text-xs font-semibold text-zinc-500 line-through">
                            {themeMeta.pricePen}
                          </span>
                        )}
                        <span
                          className={`text-xl sm:text-2xl font-black ${
                            isPromoActive ? "text-emerald-400" : "text-white"
                          }`}
                        >
                          {activeCheckoutPricePen}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-3.5 bg-zinc-950/90 rounded-xl p-3 border border-purple-500/25">
                      <div className="w-32 h-32 rounded-xl bg-[#742384] shrink-0 flex items-center justify-center overflow-hidden shadow-lg shadow-purple-950/50 border border-purple-400/30">
                        {!yapeQrLoadError ? (
                          /* biome-ignore lint/performance/noImgElement: Direct public/yape-qr.webp official Yape QR */
                          <img
                            src={YAPE_CONFIG.qrImagePath}
                            alt="Código QR oficial de Yape"
                            onError={() => setYapeQrLoadError(true)}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-white p-2">
                            <SimulatedQrSvg accent="#742384" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 w-full space-y-1.5 text-center sm:text-left">
                        <p className="text-[10px] uppercase tracking-wider text-purple-300 font-bold">
                          Escanea el QR o yapea al número
                        </p>
                        <div className="flex items-center justify-center sm:justify-between gap-2.5">
                          <span className="font-mono text-base font-bold text-zinc-50 tracking-wide whitespace-nowrap">
                            {YAPE_CONFIG.phoneDisplay}
                          </span>
                          <button
                            type="button"
                            onClick={handleCopyPhone}
                            className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-lg bg-[#742384]/40 hover:bg-[#742384]/60 border border-purple-500/40 text-xs font-semibold text-purple-100 transition-colors cursor-pointer shrink-0"
                          >
                            {copiedPhone ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Copiado</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copiar</span>
                              </>
                            )}
                          </button>
                        </div>
                        <p className="text-[11px] text-zinc-400 truncate">
                          Titular:{" "}
                          <span className="text-zinc-100 font-semibold">
                            {YAPE_CONFIG.holderName}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Step 2: Mandatory Yape Receipt Upload */}
                  <div className="space-y-2 rounded-2xl bg-zinc-950/90 border border-zinc-800 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5 text-purple-400" />
                        <span>Paso 2: Sube la captura de tu Yapeo</span>
                      </span>
                      <span className="text-[10px] font-bold text-amber-300 bg-amber-400/10 border border-amber-400/30 px-2 py-0.5 rounded-full">
                        Obligatorio
                      </span>
                    </div>

                    <input
                      ref={receiptInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleReceiptFileChange}
                      className="hidden"
                    />

                    {receiptDataUrl ? (
                      <div className="flex items-center gap-3 rounded-xl bg-zinc-900 border border-emerald-500/40 p-2.5">
                        <div className="w-12 h-14 rounded-lg overflow-hidden bg-zinc-950 border border-zinc-800 shrink-0">
                          {/* biome-ignore lint/performance/noImgElement: Local compressed dataURL preview */}
                          <img
                            src={receiptDataUrl}
                            alt="Captura de Yape"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Comprobante cargado</span>
                          </p>
                          <p className="text-[11px] text-zinc-400 truncate">
                            {receiptFileName || "captura-yape.jpg"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleRemoveReceipt}
                          className="p-2 rounded-lg bg-zinc-800 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-300 transition-colors cursor-pointer"
                          title="Quitar captura"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => receiptInputRef.current?.click()}
                        className="w-full rounded-xl border-2 border-dashed border-purple-500/35 hover:border-purple-400/70 bg-purple-500/5 hover:bg-purple-500/10 py-4 px-3 flex flex-col items-center justify-center gap-1.5 text-center transition-all cursor-pointer"
                      >
                        <ImagePlus className="w-6 h-6 text-purple-300" />
                        <span className="text-xs font-bold text-zinc-200">
                          Toca aquí para subir tu captura de Yape
                        </span>
                        <span className="text-[10px] text-zinc-500">
                          PNG o JPG donde se vea el monto y la operación
                        </span>
                      </button>
                    )}

                    {receiptError && (
                      <p className="text-[11px] text-rose-400 font-medium">
                        ⚠️ {receiptError}
                      </p>
                    )}
                  </div>

                  {/* Step 3: Buyer Phone Input (Unique Recovery Key + WhatsApp) */}
                  <div className="space-y-1.5 rounded-2xl bg-zinc-950/90 border border-zinc-800 p-3.5">
                    <label
                      htmlFor="buyerPhoneInput"
                      className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-400" />
                      <span>
                        Paso 3: Tu número de celular (Para avisarte y recuperar
                        tu QR)
                      </span>
                    </label>
                    <input
                      id="buyerPhoneInput"
                      type="tel"
                      maxLength={15}
                      value={buyerPhone}
                      onChange={(e) => {
                        setBuyerPhone(e.target.value);
                        if (phoneError) setPhoneError("");
                      }}
                      placeholder="Ej. 987 654 321"
                      className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3.5 py-2.5 text-sm font-mono text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-purple-400/50 transition-all"
                    />
                    {phoneError ? (
                      <p className="text-[11px] text-rose-400 font-medium">
                        ⚠️ {phoneError}
                      </p>
                    ) : (
                      <p className="text-[11px] text-zinc-500">
                        Con tu celular y el nombre de tu pareja podrás descargar
                        tu QR apenas aprobemos tu Yapeo.
                      </p>
                    )}
                  </div>

                  {/* Submit Receipt CTA */}
                  <button
                    type="button"
                    disabled={isConfirming}
                    onClick={handleConfirmPayment}
                    className="w-full min-h-[48px] py-3.5 px-4 rounded-2xl font-bold text-xs sm:text-sm bg-gradient-to-r from-[#742384] via-purple-600 to-fuchsia-600 hover:brightness-110 text-white shadow-lg shadow-purple-900/40 flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    {isConfirming ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>Subiendo comprobante...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        <span className="sm:hidden">
                          Enviar Comprobante • Activar
                        </span>
                        <span className="hidden sm:inline">
                          Enviar Comprobante • Solicitar Activación
                        </span>
                      </>
                    )}
                  </button>
                </>
              )
            ) : (
              /* RECOVERY TAB: Auto-saved local gift + Supabase Phone + Recipient Search */
              <div className="space-y-4">
                <div className="space-y-1">
                  <h2 className="text-xl font-bold text-zinc-50">
                    Recupera tu Código QR
                  </h2>
                  <p className="text-xs text-zinc-400">
                    ¿Saliste por error o cambiaste de celular? Recupera tu
                    enlace y tarjeta imprimible al instante.
                  </p>
                </div>

                {/* Layer 1: Instant Local Device Cache */}
                {lastLocalGift && (
                  <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/35 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 uppercase tracking-wider">
                        <History className="w-3.5 h-3.5" />
                        <span>Guardado en este navegador</span>
                      </span>
                      <span className="text-sm">
                        {THEMES[lastLocalGift.theme].emoji}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">
                          {lastLocalGift.senderName} →{" "}
                          {lastLocalGift.recipientName}
                        </p>
                        <p className="text-[11px] font-mono text-zinc-400 truncate">
                          /d/{lastLocalGift.slug}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleOpenLocalCachedGift}
                        className="shrink-0 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs transition-colors cursor-pointer"
                      >
                        {isGiftApproved(lastLocalGift)
                          ? "Ver mi QR"
                          : "Ver estado"}
                      </button>
                    </div>
                  </div>
                )}

                {/* Layer 2: Cloud Search by Buyer Phone + Recipient Name */}
                <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-4 space-y-3.5">
                  <p className="text-xs font-semibold text-zinc-300">
                    🔍 Buscar en la base de datos (Desde cualquier dispositivo):
                  </p>

                  <div className="space-y-1">
                    <label
                      htmlFor="recoverPhoneInput"
                      className="text-[11px] font-medium text-zinc-400"
                    >
                      1. Número de celular con el que lo creaste
                    </label>
                    <input
                      id="recoverPhoneInput"
                      type="text"
                      value={recoverPhone}
                      onChange={(e) => setRecoverPhone(e.target.value)}
                      placeholder="Ej. 987 654 321"
                      className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3.5 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="recoverRecipientInput"
                      className="text-[11px] font-medium text-zinc-400"
                    >
                      2. Nombre del destinatario (tu pareja)
                    </label>
                    <input
                      id="recoverRecipientInput"
                      type="text"
                      value={recoverRecipient}
                      onChange={(e) => setRecoverRecipient(e.target.value)}
                      placeholder="Ej. Valentina o Paula"
                      className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3.5 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
                    />
                  </div>

                  {recoverError && (
                    <p className="text-[11px] text-rose-400 font-medium">
                      ⚠️ {recoverError}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={isRecovering}
                    onClick={handleRecoverSearch}
                    className="w-full py-3 px-4 rounded-xl font-bold text-xs bg-amber-400 hover:bg-amber-300 text-zinc-950 flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {isRecovering ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Buscando en Supabase...</span>
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4" />
                        <span>Buscar y Recuperar mi QR</span>
                      </>
                    )}
                  </button>

                  {/* If multiple gifts matched for that phone + recipient */}
                  {recoveredList.length > 1 && (
                    <div className="space-y-2 pt-2 border-t border-zinc-800">
                      <p className="text-[11px] text-emerald-400 font-semibold">
                        Encontramos {recoveredList.length} detalles. Elige cuál
                        abrir:
                      </p>
                      {recoveredList.map((item) => (
                        <div
                          key={item.slug}
                          className="rounded-xl bg-zinc-900 border border-zinc-800 p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">
                              {THEMES[item.theme].emoji} {item.senderName} →{" "}
                              {item.recipientName}
                            </p>
                            <p className="text-[10px] font-mono text-zinc-400 truncate">
                              /d/{item.slug}
                            </p>
                            <span
                              className={`inline-block mt-0.5 text-[10px] font-bold ${
                                isGiftApproved(item)
                                  ? "text-emerald-400"
                                  : item.paymentStatus === "rejected"
                                    ? "text-rose-400"
                                    : "text-amber-300"
                              }`}
                            >
                              {isGiftApproved(item)
                                ? "✅ Aprobado • QR listo"
                                : item.paymentStatus === "rejected"
                                  ? "❌ Pago no verificado"
                                  : "⏳ Pendiente de aprobación"}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSavedInCloud(true);
                              setConfirmedGift(item);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 text-zinc-950 font-bold text-[11px] shrink-0 cursor-pointer"
                          >
                            {isGiftApproved(item) ? "Abrir QR" : "Ver estado"}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : !confirmedApproved ? (
          confirmedGift?.paymentStatus === "rejected" ? (
            /* Rejected Payment State */
            <div className="p-6 text-center space-y-4 animate-in zoom-in-95 duration-300">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400">
                <XCircle className="w-8 h-8" />
              </div>

              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/35 text-rose-300 text-[11px] font-bold">
                  Pago no verificado
                </span>
                <h2 className="text-xl font-bold text-white">
                  No pudimos validar tu comprobante
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Tu pedido{" "}
                  <span className="font-mono text-zinc-200">
                    /d/{confirmedSlug}
                  </span>{" "}
                  fue marcado como no verificado. Si ya realizaste el Yapeo,
                  escríbenos por WhatsApp para ayudarte de inmediato.
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                <a
                  href={buildWhatsappNotifyUrl({
                    slug: confirmedSlug,
                    senderName: displayGift.senderName,
                    recipientName: displayGift.recipientName,
                    themeName: themeMeta.name,
                    pricePen: displayGift.paymentAmount || themeMeta.pricePen,
                    buyerPhone: displayGift.buyerPhone || buyerPhone,
                    instagramHandle: displayGift.instagramHandle,
                  })}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3 px-4 rounded-xl font-bold text-xs bg-emerald-500 hover:bg-emerald-400 text-zinc-950 flex items-center justify-center gap-2 shadow-lg transition-all"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Escribir por WhatsApp (Soporte)</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setConfirmedGift(null);
                    setModalTab("pay");
                  }}
                  className="w-full py-2.5 px-4 rounded-xl font-semibold text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors cursor-pointer"
                >
                  Subir comprobante nuevamente
                </button>
              </div>
            </div>
          ) : (
            /* Pending Approval State (Waiting for Admin to approve Yape receipt) */
            <div className="p-6 text-center space-y-4 animate-in zoom-in-95 duration-300">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-300 shadow-lg shadow-amber-500/10">
                <Clock className="w-7 h-7 animate-pulse" />
              </div>

              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[11px] font-bold">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Verificando tu Yapeo...</span>
                </span>
                <h2 className="text-xl font-bold text-white">
                  ¡Comprobante recibido!
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Estamos revisando tu pago de{" "}
                  <strong className="text-zinc-200">
                    {displayGift.paymentAmount || themeMeta.pricePen}
                  </strong>
                  . Apenas lo aprobemos,{" "}
                  <strong className="text-emerald-300">
                    tu Código QR y Tarjeta HD aparecerán automáticamente aquí
                  </strong>
                  .
                </p>
              </div>

              {/* Order Summary Box */}
              <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-3.5 text-left space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-zinc-500">Detalle</span>
                  <span className="font-bold text-zinc-100 truncate">
                    {themeMeta.emoji} {displayGift.senderName} →{" "}
                    {displayGift.recipientName}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-zinc-500">Código</span>
                  <span className="font-mono text-amber-300 truncate">
                    {confirmedSlug}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-zinc-500">Tu celular</span>
                  <span className="font-mono text-zinc-200">
                    {displayGift.buyerPhone || buyerPhone}
                  </span>
                </div>
                {displayGift.instagramHandle && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-zinc-500">Promo IG (-50%)</span>
                    <span className="font-semibold text-fuchsia-300 truncate">
                      {displayGift.instagramHandle}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-zinc-500">Estado</span>
                  <span className="font-bold text-amber-300">
                    ⏳ Pendiente de aprobación
                  </span>
                </div>
              </div>

              {/* Fast WhatsApp Notify + Manual Refresh */}
              <div className="space-y-2.5 pt-1">
                <a
                  href={buildWhatsappNotifyUrl({
                    slug: confirmedSlug,
                    senderName: displayGift.senderName,
                    recipientName: displayGift.recipientName,
                    themeName: themeMeta.name,
                    pricePen: displayGift.paymentAmount || themeMeta.pricePen,
                    buyerPhone: displayGift.buyerPhone || buyerPhone,
                    instagramHandle: displayGift.instagramHandle,
                  })}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3.5 px-4 rounded-2xl font-bold text-xs sm:text-sm bg-emerald-500 hover:bg-emerald-400 text-zinc-950 flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Avisar por WhatsApp (Aprobación rápida)</span>
                </a>

                <button
                  type="button"
                  disabled={isCheckingStatus}
                  onClick={handleManualStatusCheck}
                  className="w-full py-2.5 px-4 rounded-xl font-semibold text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700 flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-amber-400 ${isCheckingStatus ? "animate-spin" : ""}`}
                  />
                  <span>
                    {isCheckingStatus
                      ? "Comprobando estado..."
                      : "Verificar si ya fue aprobado"}
                  </span>
                </button>
              </div>

              <p className="text-[11px] text-zinc-500 leading-relaxed">
                Puedes cerrar esta ventana tranquilo. Luego entra a{" "}
                <strong className="text-zinc-300">Recuperar QR</strong> con tu
                celular y el nombre de tu pareja para descargar tu tarjeta HD.
              </p>
            </div>
          )
        ) : (
          /* Approved Success State with 100% REAL Scannable QR & Printable Card Download */
          <div className="p-6 text-center space-y-4 animate-in zoom-in-95 duration-300">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <h2 className="text-xl font-bold text-white">
                ¡Tu Código QR Real está listo!
              </h2>
              <p className="text-xs text-zinc-400">
                Escanéalo con la cámara de tu celular o descárgalo para{" "}
                <strong className="text-zinc-200">
                  {displayGift.recipientName.trim() || "tu persona favorita"}
                </strong>
              </p>
              {savedInCloud && (
                <p className="text-[11px] font-semibold text-emerald-400 pt-0.5">
                  ☁️ Guardado en Supabase • Disponible en cualquier celular
                </p>
              )}
            </div>

            {/* If testing on localhost, allow switching QR IP between Tailscale & Wi-Fi so phone camera scan works! */}
            {isLocalhostEnv && (
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-950 border border-zinc-800 text-[11px]">
                <span className="text-zinc-400 px-2">Red para escanear:</span>
                <button
                  type="button"
                  onClick={() => setHostChoice("tailscale")}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                    hostChoice === "tailscale"
                      ? "bg-amber-400 text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Tailscale (100.92.45.3)
                </button>
                <button
                  type="button"
                  onClick={() => setHostChoice("wifi")}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                    hostChoice === "wifi"
                      ? "bg-amber-400 text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Wi-Fi (192.168.100.20)
                </button>
              </div>
            )}

            {/* REAL Scannable Gift QR Box */}
            <div className="mx-auto w-48 h-48 rounded-2xl bg-white p-2.5 shadow-xl flex flex-col items-center justify-center">
              {realQrDataUrl ? (
                <div className="relative w-36 h-36">
                  <Image
                    src={realQrDataUrl}
                    alt={`Código QR para ${gift.recipientName}`}
                    fill
                    unoptimized
                    className="object-contain"
                  />
                </div>
              ) : (
                <SimulatedQrSvg accent="#09090b" />
              )}
              <span className="mt-1 text-[9px] font-mono font-bold text-zinc-800 uppercase tracking-widest">
                ESCANÉAME • {themeMeta.name.toUpperCase()}
              </span>
            </div>

            {/* Download Buttons: Printable Card HD + Only QR */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownloadPrintableCard}
                className="py-2.5 px-3.5 rounded-xl font-bold text-xs bg-emerald-500 hover:bg-emerald-400 text-zinc-950 flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
              >
                <FileImage className="w-4 h-4" />
                <span>Descargar Tarjetita QR (HD)</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadOnlyQr}
                className="py-2.5 px-3.5 rounded-xl font-semibold text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-100 flex items-center justify-center gap-1.5 border border-zinc-700 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar Solo QR (PNG)</span>
              </button>
            </div>

            {/* Dynamic Route Slug Box */}
            <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-3 flex items-center justify-between gap-2 text-left">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                  URL codificada en el QR
                </p>
                <p className="text-xs font-mono text-amber-300 truncate">
                  {getScannableFullUrl()}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyLink}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200 transition-colors cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Copiar URL</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <Link
                href={sharePath}
                className="py-3 px-4 rounded-xl font-bold text-xs bg-gradient-to-r from-amber-400 to-orange-500 text-zinc-950 flex items-center justify-center gap-1.5 shadow-lg hover:brightness-105 transition-all"
              >
                <Sparkles className="w-4 h-4" />
                <span>Abrir Vista Destinatario</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="py-3 px-4 rounded-xl font-semibold text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors cursor-pointer"
              >
                Seguir editando
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SimulatedQrSvg({ accent }: { accent: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className="w-full h-full"
      fill={accent}
      role="img"
      aria-label="Código QR"
    >
      <title>Código QR</title>
      {/* Finder Patterns */}
      <path d="M8,8 h26 v26 h-26 z M13,13 v16 h16 v-16 z M17,17 h8 v8 h-8 z" />
      <path d="M66,8 h26 v26 h-26 z M71,13 v16 h16 v-16 z M75,17 h8 v8 h-8 z" />
      <path d="M8,66 h26 v26 h-26 z M13,71 v16 h16 v-16 z M17,75 h8 v8 h-8 z" />
      {/* Data Modules */}
      <rect x="40" y="10" width="6" height="6" />
      <rect x="52" y="10" width="6" height="12" />
      <rect x="40" y="22" width="6" height="12" />
      <rect x="48" y="28" width="10" height="6" />
      <rect x="10" y="42" width="12" height="6" />
      <rect x="28" y="42" width="6" height="14" />
      <rect x="42" y="42" width="16" height="16" rx="2" />
      <rect x="64" y="42" width="6" height="12" />
      <rect x="76" y="40" width="14" height="6" />
      <rect x="82" y="52" width="10" height="10" />
      <rect x="40" y="66" width="8" height="8" />
      <rect x="54" y="64" width="12" height="6" />
      <rect x="72" y="68" width="8" height="14" />
      <rect x="42" y="82" width="16" height="8" />
      <rect x="64" y="84" width="26" height="8" />
      <rect x="84" y="70" width="8" height="8" />
    </svg>
  );
}
