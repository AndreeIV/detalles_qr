import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabaseServer";
import {
  type PaymentStatus,
  resolvePaymentStatusFromRow,
  THEMES,
  type ThemeId,
} from "@/types/gift";

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() || "";
}

function isAuthorized(request: Request): boolean {
  const expected = getAdminPassword();
  const provided = request.headers.get("x-admin-password")?.trim() || "";
  return expected.length > 0 && provided.length > 0 && provided === expected;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      { error: "Contraseña incorrecta" },
      { status: 401 },
    );
  }

  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase no está configurado en .env.local" },
      { status: 500 },
    );
  }

  const { data, error } = await supabase
    .from("gifts")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    return NextResponse.json(
      { error: `Error al consultar pedidos: ${error.message}` },
      { status: 500 },
    );
  }

  const orders = (data || []).map((row) => {
    const theme =
      ((row.theme as ThemeId) || "flores") in THEMES
        ? (row.theme as ThemeId)
        : "flores";
    const paymentStatus = resolvePaymentStatusFromRow(row);
    return {
      slug: String(row.slug),
      theme,
      senderName: String(row.sender_name || ""),
      recipientName: String(row.recipient_name || ""),
      buyerPhone: String(row.buyer_phone || ""),
      locationName: String(row.location_name || "Lima, Perú"),
      startDate: String(row.start_date || ""),
      isPaid: paymentStatus === "approved",
      paymentStatus,
      paymentReceiptUrl: (row.payment_receipt_url as string | null) ?? null,
      paymentAmount: String(row.payment_amount || THEMES[theme].pricePen),
      instagramHandle: String(row.instagram_handle || ""),
      createdAt: String(row.created_at || ""),
    };
  });

  return NextResponse.json({ orders });
}

export async function PATCH(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase no está configurado" },
      { status: 500 },
    );
  }

  let body: { slug?: string; status?: PaymentStatus };
  try {
    body = (await request.json()) as { slug?: string; status?: PaymentStatus };
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const slug = body.slug?.trim();
  const status = body.status;

  if (
    !slug ||
    (status !== "approved" && status !== "rejected" && status !== "pending")
  ) {
    return NextResponse.json(
      { error: "Parámetros inválidos (slug y status requeridos)" },
      { status: 400 },
    );
  }

  const isPaid = status === "approved";

  // Try updating both payment_status and is_paid
  const { error } = await supabase
    .from("gifts")
    .update({
      is_paid: isPaid,
      payment_status: status,
    })
    .eq("slug", slug);

  if (error) {
    // Fallback if SQL migration for payment_status hasn't been executed yet
    const { error: fallbackErr } = await supabase
      .from("gifts")
      .update({ is_paid: isPaid })
      .eq("slug", slug);

    if (fallbackErr) {
      return NextResponse.json(
        { error: `No se pudo actualizar el pedido: ${fallbackErr.message}` },
        { status: 500 },
      );
    }
  }

  return NextResponse.json({ ok: true, slug, status, isPaid });
}

export async function DELETE(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase no está configurado" },
      { status: 500 },
    );
  }

  let body: { slug?: string };
  try {
    body = (await request.json()) as { slug?: string };
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const slug = body.slug?.trim();
  if (!slug) {
    return NextResponse.json({ error: "Slug requerido" }, { status: 400 });
  }

  const { error } = await supabase.from("gifts").delete().eq("slug", slug);
  if (error) {
    return NextResponse.json(
      { error: `No se pudo eliminar: ${error.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, slug });
}
