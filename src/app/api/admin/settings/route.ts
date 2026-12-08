import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabaseServer";

function isAuthorized(request: Request): boolean {
  const expected = process.env.ADMIN_PASSWORD?.trim() || "";
  const provided = request.headers.get("x-admin-password")?.trim() || "";
  return expected.length > 0 && provided.length > 0 && provided === expected;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json({
      navidadEnabled: true,
      instagramPromoEnabled: true,
      tableReady: false,
    });
  }

  const { data, error } = await supabase
    .from("app_settings")
    .select("key, value_bool")
    .in("key", ["navidad_enabled", "instagram_promo_enabled"]);

  if (error) {
    return NextResponse.json({
      navidadEnabled: true,
      instagramPromoEnabled: true,
      tableReady: false,
      hint: "Ejecuta el SQL de app_settings en Supabase para persistir estos interruptores.",
    });
  }

  const map = new Map<string, boolean>();
  for (const row of data || []) {
    map.set(String(row.key), Boolean(row.value_bool));
  }

  return NextResponse.json({
    navidadEnabled: map.has("navidad_enabled")
      ? Boolean(map.get("navidad_enabled"))
      : true,
    instagramPromoEnabled: map.has("instagram_promo_enabled")
      ? Boolean(map.get("instagram_promo_enabled"))
      : true,
    tableReady: true,
  });
}

export async function PATCH(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase no configurado" },
      { status: 500 },
    );
  }

  let body: { navidadEnabled?: boolean; instagramPromoEnabled?: boolean };
  try {
    body = (await request.json()) as {
      navidadEnabled?: boolean;
      instagramPromoEnabled?: boolean;
    };
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const rowsToUpsert: Array<{
    key: string;
    value_bool: boolean;
    updated_at: string;
  }> = [];
  const nowIso = new Date().toISOString();

  if (typeof body.navidadEnabled === "boolean") {
    rowsToUpsert.push({
      key: "navidad_enabled",
      value_bool: body.navidadEnabled,
      updated_at: nowIso,
    });
  }

  if (typeof body.instagramPromoEnabled === "boolean") {
    rowsToUpsert.push({
      key: "instagram_promo_enabled",
      value_bool: body.instagramPromoEnabled,
      updated_at: nowIso,
    });
  }

  if (rowsToUpsert.length === 0) {
    return NextResponse.json(
      { error: "No se indicó ninguna configuración a actualizar" },
      { status: 400 },
    );
  }

  const { error } = await supabase
    .from("app_settings")
    .upsert(rowsToUpsert, { onConflict: "key" });

  if (error) {
    return NextResponse.json(
      {
        error:
          "Primero ejecuta el SQL de la tabla app_settings en Supabase SQL Editor.",
        details: error.message,
      },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    navidadEnabled: body.navidadEnabled,
    instagramPromoEnabled: body.instagramPromoEnabled,
  });
}
