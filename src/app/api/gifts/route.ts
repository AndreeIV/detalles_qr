import { NextResponse } from "next/server";
import { dataUrlToBuffer, getServerSupabase } from "@/lib/supabaseServer";
import { INSTAGRAM_PROMO, normalizeInstagramHandle } from "@/lib/yapeConfig";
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
  const cleanInstagramHandle = normalizeInstagramHandle(gift.instagramHandle);
  let igPromoAllowed = false;
  if (cleanInstagramHandle.length >= 2) {
    try {
      const { data: promoSetting, error: promoErr } = await supabase
        .from("app_settings")
        .select("value_bool")
        .eq("key", "instagram_promo_enabled")
        .maybeSingle();
      igPromoAllowed =
        promoErr || !promoSetting ? true : Boolean(promoSetting.value_bool);
    } catch {
      igPromoAllowed = true;
    }
  }
  const appliedInstagramHandle = igPromoAllowed ? cleanInstagramHandle : "";
  const serverAmount = appliedInstagramHandle
    ? INSTAGRAM_PROMO.promoPricePen
    : THEMES[theme].pricePen;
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

  // 1b. Upload up to 2 optional extra gallery photos to Supabase Storage
  const rawGallery = Array.isArray(gift.galleryImages)
    ? gift.galleryImages.slice(0, 2)
    : [];
  const finalGalleryUrls: string[] = [];

  for (let i = 0; i < rawGallery.length; i++) {
    const item = rawGallery[i];
    if (typeof item !== "string" || !item.trim()) continue;
    if (item.startsWith("data:image/")) {
      const parsed = dataUrlToBuffer(item);
      if (parsed) {
        const rand = Math.random().toString(36).slice(2, 6);
        const memPath = `${slug}-mem-${i + 1}-${Date.now()}-${rand}.jpg`;
        const { error: memErr } = await supabase.storage
          .from("gift-photos")
          .upload(memPath, parsed.buffer, {
            contentType: "image/jpeg",
            upsert: false,
          });
        if (!memErr) {
          const { data: pubMem } = supabase.storage
            .from("gift-photos")
            .getPublicUrl(memPath);
          if (pubMem?.publicUrl) {
            finalGalleryUrls.push(pubMem.publicUrl);
          }
        }
      }
    } else if (item.startsWith("http")) {
      finalGalleryUrls.push(item);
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

  const finalSurpriseReasons = Array.isArray(gift.surpriseReasons)
    ? gift.surpriseReasons
        .slice(0, 3)
        .map((item) =>
          typeof item === "string" ? item.trim().slice(0, 160) : "",
        )
    : [];

  const finalRelation =
    typeof gift.recipientRelation === "string"
      ? gift.recipientRelation.trim().slice(0, 40)
      : "";

  const { error } = await supabase.from("gifts").insert({
    ...row,
    gallery_images: finalGalleryUrls,
    surprise_reasons: finalSurpriseReasons,
    recipient_relation: finalRelation,
    instagram_handle: appliedInstagramHandle,
  });

  if (error) {
    // Graceful fallback 1: without instagram_handle
    const { error: noIgErr } = await supabase.from("gifts").insert({
      ...row,
      gallery_images: finalGalleryUrls,
      surprise_reasons: finalSurpriseReasons,
      recipient_relation: finalRelation,
    });
    if (noIgErr) {
      // Graceful fallback 2: without recipient_relation
      const { error: noRelErr } = await supabase.from("gifts").insert({
        ...row,
        gallery_images: finalGalleryUrls,
        surprise_reasons: finalSurpriseReasons,
      });
      if (noRelErr) {
        // Graceful fallback 3: try with gallery_images only
        const { error: galleryOnlyErr } = await supabase.from("gifts").insert({
          ...row,
          gallery_images: finalGalleryUrls,
        });
        if (galleryOnlyErr) {
          // Graceful fallback 4: base columns only
          const { error: fallbackErr } = await supabase
            .from("gifts")
            .insert(row);
          if (fallbackErr) {
            return NextResponse.json(
              {
                error: `No se pudo registrar el pedido: ${fallbackErr.message}`,
              },
              { status: 500 },
            );
          }
        }
      }
    }
  }

  const finalGift: GiftData = {
    slug,
    theme,
    senderName: row.sender_name,
    recipientName: row.recipient_name,
    recipientRelation: finalRelation || undefined,
    message: row.message,
    imageUrl: finalImageUrl,
    galleryImages: finalGalleryUrls,
    surpriseReasons: finalSurpriseReasons,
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
    instagramHandle: appliedInstagramHandle || undefined,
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
