import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabaseServer";
import {
  type GiftData,
  resolvePaymentStatusFromRow,
  THEMES,
  type ThemeId,
} from "@/types/gift";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug: rawSlug } = await params;
  const slug = decodeURIComponent(rawSlug || "").trim();

  if (!slug) {
    return NextResponse.json({ error: "Slug requerido" }, { status: 400 });
  }

  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase no configurado" },
      { status: 500 },
    );
  }

  const baseSelect =
    "slug, theme, sender_name, recipient_name, message, image_url, start_date, song_title, music_url, music_start_seconds, music_clip_duration, location_name, is_paid, payment_status, payment_amount, created_at";

  let data: Record<string, unknown> | null = null;
  let queryError: { message: string } | null = null;

  const withAllExtras = await supabase
    .from("gifts")
    .select(
      `${baseSelect}, gallery_images, surprise_reasons, recipient_relation`,
    )
    .eq("slug", slug)
    .maybeSingle();

  if (withAllExtras.error) {
    const withExtras = await supabase
      .from("gifts")
      .select(`${baseSelect}, gallery_images, surprise_reasons`)
      .eq("slug", slug)
      .maybeSingle();

    if (withExtras.error) {
      const withGalleryOnly = await supabase
        .from("gifts")
        .select(`${baseSelect}, gallery_images`)
        .eq("slug", slug)
        .maybeSingle();

      if (withGalleryOnly.error) {
        const withoutGallery = await supabase
          .from("gifts")
          .select(baseSelect)
          .eq("slug", slug)
          .maybeSingle();
        data = (withoutGallery.data as Record<string, unknown> | null) ?? null;
        queryError = withoutGallery.error;
      } else {
        data = (withGalleryOnly.data as Record<string, unknown> | null) ?? null;
      }
    } else {
      data = (withExtras.data as Record<string, unknown> | null) ?? null;
    }
  } else {
    data = (withAllExtras.data as Record<string, unknown> | null) ?? null;
  }

  if (queryError) {
    return NextResponse.json(
      { error: `Error al consultar detalle: ${queryError.message}` },
      { status: 500 },
    );
  }

  if (!data) {
    return NextResponse.json({ gift: null }, { status: 404 });
  }

  const theme: ThemeId =
    data.theme && String(data.theme) in THEMES
      ? (data.theme as ThemeId)
      : "flores";
  const paymentStatus = resolvePaymentStatusFromRow(data);
  const isApproved = paymentStatus === "approved";

  const galleryImages = Array.isArray(data.gallery_images)
    ? data.gallery_images.filter(
        (item): item is string => typeof item === "string",
      )
    : [];

  const surpriseReasons = Array.isArray(data.surprise_reasons)
    ? data.surprise_reasons.filter(
        (item): item is string => typeof item === "string",
      )
    : [];

  // Privacy & anti-bypass: never return private message/photo/music before payment is approved,
  // and never return buyer_phone or payment_receipt_url on public endpoints.
  const safeGift: GiftData = isApproved
    ? {
        slug: String(data.slug),
        theme,
        senderName: String(data.sender_name || "Mateo"),
        recipientName: String(data.recipient_name || "Valentina"),
        recipientRelation: String(data.recipient_relation || "") || undefined,
        message: String(data.message || ""),
        imageUrl: (data.image_url as string | null) ?? null,
        galleryImages,
        surpriseReasons,
        startDate: String(data.start_date || "2024-09-21"),
        songTitle: String(data.song_title || ""),
        musicUrl: String(data.music_url || ""),
        musicStartSeconds: Number(data.music_start_seconds ?? 0),
        musicClipDuration: Number(data.music_clip_duration ?? 30),
        locationName: String(data.location_name || "Lima, Perú"),
        isPaid: true,
        paymentStatus: "approved",
        paymentAmount: String(data.payment_amount || THEMES[theme].pricePen),
        createdAt: String(data.created_at || ""),
      }
    : {
        slug: String(data.slug),
        theme,
        senderName: String(data.sender_name || ""),
        recipientName: String(data.recipient_name || ""),
        message: "",
        imageUrl: null,
        galleryImages: [],
        surpriseReasons: [],
        startDate: String(data.start_date || ""),
        locationName: String(data.location_name || "Lima, Perú"),
        isPaid: false,
        paymentStatus,
        paymentAmount: String(data.payment_amount || THEMES[theme].pricePen),
        createdAt: String(data.created_at || ""),
      };

  return NextResponse.json(
    { gift: safeGift },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
