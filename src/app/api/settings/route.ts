import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabaseServer";

export async function GET() {
  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      { navidadEnabled: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const { data, error } = await supabase
      .from("app_settings")
      .select("value_bool")
      .eq("key", "navidad_enabled")
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json(
        { navidadEnabled: true },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json(
      { navidadEnabled: Boolean(data.value_bool) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { navidadEnabled: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
}
