import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabaseServer";
import {
  type PublicCoupleEntry,
  resolveCoordinatesForLocation,
  resolvePaymentStatusFromRow,
  THEMES,
  type ThemeId,
} from "@/types/gift";

export async function GET() {
  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json({ couples: [] });
  }

  const { data, error } = await supabase
    .from("gifts")
    .select(
      "slug, theme, sender_name, recipient_name, start_date, location_name, created_at, is_paid, payment_status",
    )
    .order("created_at", { ascending: false })
    .limit(60);

  if (error || !data) {
    return NextResponse.json({ couples: [] });
  }

  const couples: PublicCoupleEntry[] = [];

  data.forEach((row, idx) => {
    if (resolvePaymentStatusFromRow(row) !== "approved") {
      return;
    }
    // Exclude seasonal non-couple Christmas gifts from the romantic Couples Map
    if (row.theme === "navidad") {
      return;
    }

    const slug = String(row.slug || `db-${idx}`);
    const theme: ThemeId =
      row.theme && String(row.theme) in THEMES
        ? (row.theme as ThemeId)
        : "aniversario";
    const savedCity =
      typeof row.location_name === "string" && row.location_name.trim()
        ? row.location_name.trim()
        : "Lima, Perú";
    const coords = resolveCoordinatesForLocation(savedCity, slug);

    couples.push({
      id: slug,
      theme,
      senderName: String(row.sender_name || "Remitente"),
      recipientName: String(row.recipient_name || "Destinatario"),
      startDate: String(row.start_date || "2024-02-14"),
      createdAt: String(row.created_at || new Date().toISOString()),
      city: savedCity,
      mapX: coords.x,
      mapY: coords.y,
      isLiveFromDb: true,
    });
  });

  return NextResponse.json(
    { couples },
    { headers: { "Cache-Control": "no-store" } },
  );
}
