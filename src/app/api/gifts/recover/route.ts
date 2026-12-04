import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabaseServer";
import {
  type GiftData,
  normalizePhoneDigits,
  resolvePaymentStatusFromRow,
  THEMES,
  type ThemeId,
} from "@/types/gift";

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export async function POST(request: Request) {
  let body: { buyerPhone?: string; recipientName?: string };
  try {
    body = (await request.json()) as {
      buyerPhone?: string;
      recipientName?: string;
    };
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const rawPhone = String(body.buyerPhone || "");
  const cleanPhone = normalizePhoneDigits(rawPhone);
  const targetRecipient = normalizeText(String(body.recipientName || ""));

  if (
    (cleanPhone.length < 6 && rawPhone.trim().length < 2) ||
    targetRecipient.length < 2
  ) {
    return NextResponse.json(
      { error: "Ingresa tu número de celular y el nombre del destinatario." },
      { status: 400 },
    );
  }

  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json({ gifts: [] });
  }

  const { data, error } = await supabase
    .from("gifts")
    .select(
      "slug, theme, sender_name, recipient_name, start_date, location_name, buyer_phone, is_paid, payment_status, payment_amount, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (error || !data) {
    return NextResponse.json({ gifts: [] });
  }

  const matches: GiftData[] = [];

  for (const row of data) {
    const rowPhone = normalizePhoneDigits(String(row.buyer_phone || ""));
    const rowRecipient = normalizeText(String(row.recipient_name || ""));
    const rowSender = normalizeText(String(row.sender_name || ""));

    const phoneMatches =
      cleanPhone.length >= 6 &&
      rowPhone.length >= 6 &&
      (rowPhone.includes(cleanPhone) || cleanPhone.includes(rowPhone));

    const recipientMatches =
      rowRecipient.includes(targetRecipient) ||
      targetRecipient.includes(rowRecipient);

    const legacyMatchWithoutPhone =
      rowPhone.length === 0 &&
      recipientMatches &&
      normalizeText(rawPhone).length >= 2 &&
      rowSender.includes(normalizeText(rawPhone));

    if ((phoneMatches && recipientMatches) || legacyMatchWithoutPhone) {
      const theme: ThemeId =
        row.theme && String(row.theme) in THEMES
          ? (row.theme as ThemeId)
          : "flores";
      const paymentStatus = resolvePaymentStatusFromRow(row);

      matches.push({
        slug: String(row.slug),
        theme,
        senderName: String(row.sender_name || "Mateo"),
        recipientName: String(row.recipient_name || "Valentina"),
        message: "",
        imageUrl: null,
        startDate: String(row.start_date || "2024-09-21"),
        locationName: String(row.location_name || "Lima, Perú"),
        buyerPhone: rowPhone,
        isPaid: paymentStatus === "approved",
        paymentStatus,
        paymentAmount: String(row.payment_amount || THEMES[theme].pricePen),
        createdAt: String(row.created_at || ""),
      });
    }
  }

  return NextResponse.json(
    { gifts: matches },
    { headers: { "Cache-Control": "no-store" } },
  );
}
