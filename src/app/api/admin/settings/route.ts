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
    return NextResponse.json({ navidadEnabled: true, tableReady: false });
  }

  const { data, error } = await supabase
    .from("app_settings")
    .select("value_bool")
    .eq("key", "navidad_enabled")
    .maybeSingle();

  if (error) {
    return NextResponse.json({
      navidadEnabled: true,
      tableReady: false,
      hint: "Ejecuta el SQL de app_settings en Supabase para persistir este interruptor.",
    });
  }

  return NextResponse.json({
    navidadEnabled: data ? Boolean(data.value_bool) : true,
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

  let body: { navidadEnabled?: boolean };
  try {
    body = (await request.json()) as { navidadEnabled?: boolean };
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const nextValue = Boolean(body.navidadEnabled);
  const { error } = await supabase.from("app_settings").upsert(
    {
      key: "navidad_enabled",
      value_bool: nextValue,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );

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

  return NextResponse.json({ ok: true, navidadEnabled: nextValue });
}
