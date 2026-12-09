import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabaseServer";

const ALLOWED_EVENTS = new Set([
  "page_view",
  "builder_start",
  "builder_step",
  "theme_select",
  "preview_open",
  "demo_view",
  "gift_view",
  "gift_unlock",
  "promo_click",
  "checkout_open",
  "order_submitted",
  "cta_click",
]);

const BOT_UA_REGEX =
  /bot|crawler|spider|slurp|bingpreview|facebookexternalhit|whatsapp|headlesschrome|lighthouse|pagespeed/i;

function safeDecodeHeader(val: string | null): string {
  if (!val) return "";
  try {
    return decodeURIComponent(val).trim().slice(0, 64);
  } catch {
    return val.trim().slice(0, 64);
  }
}

export async function POST(request: Request) {
  const ua = request.headers.get("user-agent") || "";
  if (BOT_UA_REGEX.test(ua)) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  let body: {
    eventType?: string;
    sessionId?: string;
    path?: string;
    theme?: string;
    label?: string;
    source?: string;
    device?: string;
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const eventType = String(body.eventType || "").trim();
  if (!ALLOWED_EVENTS.has(eventType)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const country = safeDecodeHeader(request.headers.get("x-vercel-ip-country"));
  const city = safeDecodeHeader(request.headers.get("x-vercel-ip-city"));
  const device = body.device === "desktop" ? "desktop" : "mobile";

  try {
    await supabase.from("analytics_events").insert({
      event_type: eventType,
      session_id: String(body.sessionId || "").slice(0, 64),
      path: String(body.path || "/").slice(0, 120),
      theme: String(body.theme || "").slice(0, 32),
      label: String(body.label || "").slice(0, 64),
      source: String(body.source || "Directo").slice(0, 40) || "Directo",
      device,
      country,
      city,
    });
  } catch {
    // Silently ignore if analytics_events table hasn't been created yet
  }

  return NextResponse.json({ ok: true });
}
