import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabaseServer";

export async function GET() {
  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      { navidadEnabled: true, instagramPromoEnabled: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const { data, error } = await supabase
      .from("app_settings")
      .select("key, value_bool")
      .in("key", ["navidad_enabled", "instagram_promo_enabled"]);

    if (error || !data) {
      return NextResponse.json(
        { navidadEnabled: true, instagramPromoEnabled: true },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    const map = new Map<string, boolean>();
    for (const row of data) {
      map.set(String(row.key), Boolean(row.value_bool));
    }

    return NextResponse.json(
      {
        navidadEnabled: map.has("navidad_enabled")
          ? Boolean(map.get("navidad_enabled"))
          : true,
        instagramPromoEnabled: map.has("instagram_promo_enabled")
          ? Boolean(map.get("instagram_promo_enabled"))
          : true,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { navidadEnabled: true, instagramPromoEnabled: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
}
