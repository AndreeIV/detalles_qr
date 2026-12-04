import { NextResponse } from "next/server";
import { dataUrlToBuffer, getServerSupabase } from "@/lib/supabaseServer";
import {
  type GiftData,
  normalizePhoneDigits,
  THEMES,
  type ThemeId,
} from "@/types/gift";

interface CreateGiftPayload {
  gift?: Partial<GiftData>;
  receiptDataUrl?: string | null;
}

export async function POST(request: Request) {
  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase no está configurado en el servidor" },
      { status: 500 },
    );
  }

  let body: CreateGiftPayload;
  try {
    body = (await request.json()) as CreateGiftPayload;
  } catch {
    return NextResponse.json({ error: "Payload inválido" }, { status: 400 });
  }

  const gift = body.gift;
  if (!gift || !gift.slug || !gift.senderName || !gift.recipientName) {
    return NextResponse.json(
      { error: "Faltan datos obligatorios del detalle" },
      { status: 400 },
    );
  }

  const slug = String(gift.slug)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, 80);

  if (!slug || slug.startsWith("demo")) {
    return NextResponse.json(
      { error: "Código de detalle inválido" },
      { status: 400 },
    );
  }

  const theme: ThemeId =
    gift.theme && gift.theme in THEMES ? (gift.theme as ThemeId) : "flores";
  const cleanPhone = normalizePhoneDigits(gift.buyerPhone);

  if (cleanPhone.length < 6) {
    return NextResponse.json(
      { error: "Número de celular inválido" },
      { status: 400 },
    );
  }

  // Always derive amount and initial payment state strictly on the server
  const serverAmount = THEMES[theme].pricePen;
  let finalImageUrl: string | null =
    typeof gift.imageUrl === "string" ? gift.imageUrl : null;
  let finalReceiptUrl: string | null = null;

  // 1. Upload gift photo to Supabase Storage if provided as data URL
  if (finalImageUrl?.startsWith("data:image/")) {
    const parsed = dataUrlToBuffer(finalImageUrl);
    if (parsed) {
      const rand = Math.random().toString(36).slice(2, 6);
      const filePath = `${slug}-${Date.now()}-${rand}.jpg`;
      const { error: uploadErr } = await supabase.storage
        .from("gift-photos")
        .upload(filePath, parsed.buffer, {
          contentType: "image/jpeg",
          upsert: false,
        });

      if (!uploadErr) {
        const { data: pubData } = supabase.storage
          .from("gift-photos")
          .getPublicUrl(filePath);
        if (pubData?.publicUrl) {
          finalImageUrl = pubData.publicUrl;
        }
      }
    }
  }

  // 2. Upload Yape receipt screenshot to Supabase Storage
  const rawReceipt = body.receiptDataUrl;
  if (typeof rawReceipt === "string" && rawReceipt.startsWith("data:image/")) {
    const parsed = dataUrlToBuffer(rawReceipt);
    if (parsed) {
      const rand = Math.random().toString(36).slice(2, 6);
      const receiptPath = `receipts/${slug}-${Date.now()}-${rand}.jpg`;
      const { error: receiptErr } = await supabase.storage
        .from("gift-photos")
        .upload(receiptPath, parsed.buffer, {
          contentType: "image/jpeg",
          upsert: false,
        });

      if (!receiptErr) {
        const { data: pubReceipt } = supabase.storage
          .from("gift-photos")
          .getPublicUrl(receiptPath);
        if (pubReceipt?.publicUrl) {
          finalReceiptUrl = pubReceipt.publicUrl;
        }
      }
    }

    if (!finalReceiptUrl) {
      finalReceiptUrl = rawReceipt;
    }
  }

  const row = {
    slug,
    theme,
    sender_name: String(gift.senderName).trim().slice(0, 80),
    recipient_name: String(gift.recipientName).trim().slice(0, 80),
    message: String(gift.message || "").slice(0, 1200),
    image_url: finalImageUrl,
    start_date: String(gift.startDate || "2024-09-21").slice(0, 20),
    song_title: String(gift.songTitle || "").slice(0, 160),
    music_url: String(gift.musicUrl || "").slice(0, 400),
    music_start_seconds: Math.max(0, Number(gift.musicStartSeconds ?? 0)),
    music_clip_duration: Math.max(
      5,
      Math.min(120, Number(gift.musicClipDuration ?? 30)),
    ),
    location_name:
      String(gift.locationName || "Lima, Perú")
        .trim()
        .slice(0, 80) || "Lima, Perú",
    buyer_phone: cleanPhone,
    // Strictly enforced pending state — only /admin can approve
    is_paid: false,
    payment_status: "pending",
    payment_receipt_url: finalReceiptUrl,
    payment_amount: serverAmount,
  };

  const { error } = await supabase.from("gifts").insert(row);
  if (error) {
    return NextResponse.json(
      { error: `No se pudo registrar el pedido: ${error.message}` },
      { status: 500 },
    );
  }

  const finalGift: GiftData = {
    slug,
    theme,
    senderName: row.sender_name,
    recipientName: row.recipient_name,
    message: row.message,
    imageUrl: finalImageUrl,
    startDate: row.start_date,
    songTitle: row.song_title,
    musicUrl: row.music_url,
    musicStartSeconds: row.music_start_seconds,
    musicClipDuration: row.music_clip_duration,
    locationName: row.location_name,
    buyerPhone: cleanPhone,
    isPaid: false,
    paymentStatus: "pending",
    paymentReceiptUrl: finalReceiptUrl,
    paymentAmount: serverAmount,
  };

  return NextResponse.json(
    {
      savedToCloud: true,
      receiptUrl: finalReceiptUrl,
      finalGift,
    },
    { status: 201 },
  );
}
