import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabaseServer";
import { INSTAGRAM_PROMO } from "@/lib/yapeConfig";
import {
  resolvePaymentStatusFromRow,
  THEMES,
  type ThemeId,
} from "@/types/gift";

function isAuthorized(request: Request): boolean {
  const expected = process.env.ADMIN_PASSWORD?.trim() || "";
  const provided = request.headers.get("x-admin-password")?.trim() || "";
  return expected.length > 0 && provided.length > 0 && provided === expected;
}

interface AnalyticsRow {
  id: number;
  event_type: string;
  session_id: string;
  path: string;
  theme: string;
  label: string;
  source: string;
  device: string;
  country: string;
  city: string;
  created_at: string;
}

const CLICK_LABELS_ES: Record<string, string> = {
  hero_create: "Botón Hero: Crear Detalle",
  hero_demo: "Botón Hero: Probar Demo",
  nav_create: "Navbar: Crear Detalle",
  nav_demo: "Navbar: Ver Demo",
  map_open: "Mapa de Parejas",
  recover_qr: "Recuperar QR",
  hero_pill: "Promo IG: Píldora en Hero",
  cta_banner: "Promo IG: Crear por S/ 7.00",
  copy_handle: "Promo IG: Copiar @grelly.pe",
  open_instagram: "Promo IG: Abrir Instagram",
  copy_caption: "Promo IG: Copiar frase sugerida",
  step5_reminder: "Promo IG: Recordatorio Paso 5",
  checkout_toggle_on: "Promo IG: Activó 50% en Yape",
  mobile_preview_tab: "Celular: Tab Vista Previa",
  mockup_unlock: "Vista Previa: Toca para abrir",
};

function toLimaDateKey(iso: string): string {
  try {
    const date = new Date(iso);
    // Shift UTC -> Peru (UTC-5) so daily bars align with Lima calendar day
    const limaMs = date.getTime() - 5 * 60 * 60 * 1000;
    return new Date(limaMs).toISOString().slice(0, 10);
  } catch {
    return iso.slice(0, 10);
  }
}

function formatDayShort(dateKey: string): string {
  const months = [
    "Ene",
    "Feb",
    "Mar",
    "Abr",
    "May",
    "Jun",
    "Jul",
    "Ago",
    "Sep",
    "Oct",
    "Nov",
    "Dic",
  ];
  const parts = dateKey.split("-");
  const m = Number.parseInt(parts[1] || "1", 10) - 1;
  const d = Number.parseInt(parts[2] || "1", 10);
  return `${d} ${months[m] || ""}`;
}

export async function GET(request: Request) {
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

  const url = new URL(request.url);
  const rawDays = Number.parseInt(url.searchParams.get("days") || "14", 10);
  const rangeDays = rawDays === 7 || rawDays === 30 ? rawDays : 14;

  const nowMs = Date.now();
  const sinceIso = new Date(
    nowMs - rangeDays * 24 * 60 * 60 * 1000,
  ).toISOString();

  // Query analytics_events and real orders from gifts in parallel
  const [eventsRes, giftsRes] = await Promise.all([
    supabase
      .from("analytics_events")
      .select("*")
      .gte("created_at", sinceIso)
      .order("created_at", { ascending: false })
      .limit(10000),
    supabase
      .from("gifts")
      .select(
        "slug, theme, payment_status, is_paid, payment_amount, instagram_handle, created_at",
      )
      .gte("created_at", sinceIso)
      .order("created_at", { ascending: false })
      .limit(2000),
  ]);

  const tableReady = !eventsRes.error;
  const events: AnalyticsRow[] = tableReady
    ? (eventsRes.data as AnalyticsRow[]) || []
    : [];
  const gifts = giftsRes.error ? [] : giftsRes.data || [];

  // Build zero-filled daily buckets in Peru time (UTC-5)
  const dailyMap = new Map<
    string,
    {
      date: string;
      label: string;
      visits: number;
      previews: number;
      orders: number;
    }
  >();
  for (let i = rangeDays - 1; i >= 0; i--) {
    const key = toLimaDateKey(
      new Date(nowMs - i * 24 * 60 * 60 * 1000).toISOString(),
    );
    dailyMap.set(key, {
      date: key,
      label: formatDayShort(key),
      visits: 0,
      previews: 0,
      orders: 0,
    });
  }

  const visitSessions = new Set<string>();
  const builderSessions = new Set<string>();
  const previewSessions = new Set<string>();
  const checkoutSessions = new Set<string>();

  const sourceCounts = new Map<string, number>();
  const locationCounts = new Map<string, number>();
  const themeClicks = new Map<string, number>();
  const clickLabelCounts = new Map<string, number>();

  let totalPageViews = 0;
  let previewInteractions = 0;
  let realGiftViews = 0;
  let promoClicks = 0;
  let mobileSessionsCount = 0;
  let desktopSessionsCount = 0;
  const countedDeviceSessions = new Set<string>();

  for (const ev of events) {
    const dayKey = toLimaDateKey(ev.created_at);
    const dayBucket = dailyMap.get(dayKey);
    const sid = ev.session_id || `ev_${ev.id}`;

    if (ev.event_type === "page_view") {
      totalPageViews += 1;
      visitSessions.add(sid);
      if (dayBucket) dayBucket.visits += 1;

      const src = ev.source?.trim() || "Directo";
      sourceCounts.set(src, (sourceCounts.get(src) || 0) + 1);

      if (ev.city || ev.country) {
        const loc = ev.city
          ? ev.country
            ? `${ev.city}, ${ev.country}`
            : ev.city
          : ev.country;
        locationCounts.set(loc, (locationCounts.get(loc) || 0) + 1);
      }

      if (!countedDeviceSessions.has(sid)) {
        countedDeviceSessions.add(sid);
        if (ev.device === "desktop") {
          desktopSessionsCount += 1;
        } else {
          mobileSessionsCount += 1;
        }
      }
    }

    if (ev.event_type === "builder_start") {
      builderSessions.add(sid);
    }

    if (
      ev.event_type === "preview_open" ||
      ev.event_type === "demo_view" ||
      ev.event_type === "gift_unlock"
    ) {
      previewInteractions += 1;
      previewSessions.add(sid);
      if (dayBucket) dayBucket.previews += 1;
    }

    if (ev.event_type === "gift_view") {
      realGiftViews += 1;
    }

    if (ev.event_type === "checkout_open") {
      checkoutSessions.add(sid);
    }

    if (ev.event_type === "promo_click") {
      promoClicks += 1;
    }

    if (ev.event_type === "theme_select" && ev.theme) {
      themeClicks.set(ev.theme, (themeClicks.get(ev.theme) || 0) + 1);
    }

    if (
      (ev.event_type === "cta_click" ||
        ev.event_type === "promo_click" ||
        ev.event_type === "preview_open") &&
      ev.label
    ) {
      clickLabelCounts.set(ev.label, (clickLabelCounts.get(ev.label) || 0) + 1);
    }
  }

  // Real orders breakdown from public.gifts
  const themeOrders = new Map<string, number>();
  let ordersCreated = 0;
  let ordersApproved = 0;
  let promoOrders = 0;

  for (const row of gifts) {
    ordersCreated += 1;
    const status = resolvePaymentStatusFromRow(row);
    if (status === "approved") {
      ordersApproved += 1;
    }
    const t = String(row.theme || "flores");
    themeOrders.set(t, (themeOrders.get(t) || 0) + 1);

    const ig = String(row.instagram_handle || "").trim();
    const amt = String(row.payment_amount || "");
    if (ig || amt === INSTAGRAM_PROMO.promoPricePen) {
      promoOrders += 1;
    }

    const dayKey = toLimaDateKey(String(row.created_at || ""));
    const dayBucket = dailyMap.get(dayKey);
    if (dayBucket) dayBucket.orders += 1;
  }

  const uniqueVisitors = visitSessions.size;
  const conversionRate =
    uniqueVisitors > 0
      ? Number(((ordersCreated / uniqueVisitors) * 100).toFixed(1))
      : 0;

  const totalSources = Array.from(sourceCounts.values()).reduce(
    (a, b) => a + b,
    0,
  );
  const sources = Array.from(sourceCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)
    .map(([source, count]) => ({
      source,
      count,
      percent: totalSources > 0 ? Math.round((count / totalSources) * 100) : 0,
    }));

  const totalLocations = Array.from(locationCounts.values()).reduce(
    (a, b) => a + b,
    0,
  );
  const locations = Array.from(locationCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([location, count]) => ({
      location,
      count,
      percent:
        totalLocations > 0 ? Math.round((count / totalLocations) * 100) : 0,
    }));

  const totalDevices = mobileSessionsCount + desktopSessionsCount;
  const devices = {
    mobile: mobileSessionsCount,
    desktop: desktopSessionsCount,
    mobilePercent:
      totalDevices > 0
        ? Math.round((mobileSessionsCount / totalDevices) * 100)
        : 0,
    desktopPercent:
      totalDevices > 0
        ? Math.round((desktopSessionsCount / totalDevices) * 100)
        : 0,
  };

  const themeOrderIds: ThemeId[] = [
    "navidad",
    "hotwheels",
    "flores",
    "aniversario",
  ];
  const themes = themeOrderIds.map((id) => ({
    id,
    name: THEMES[id].name,
    emoji: THEMES[id].emoji,
    clicks: themeClicks.get(id) || 0,
    orders: themeOrders.get(id) || 0,
  }));

  const topClicks = Array.from(clickLabelCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([key, count]) => ({
      key,
      label: CLICK_LABELS_ES[key] || key,
      count,
    }));

  const funnelBase = Math.max(
    uniqueVisitors,
    builderSessions.size,
    ordersCreated,
    1,
  );
  const funnel = [
    {
      id: "visits",
      label: "Visitas únicas al inicio",
      count: uniqueVisitors,
      percent: uniqueVisitors > 0 ? 100 : 0,
    },
    {
      id: "builder",
      label: "Entraron al editor",
      count: builderSessions.size,
      percent:
        uniqueVisitors > 0
          ? Math.min(100, Math.round((builderSessions.size / funnelBase) * 100))
          : 0,
    },
    {
      id: "preview",
      label: "Abrieron vista previa / Demo",
      count: previewSessions.size,
      percent:
        uniqueVisitors > 0
          ? Math.min(100, Math.round((previewSessions.size / funnelBase) * 100))
          : 0,
    },
    {
      id: "checkout",
      label: "Abrieron pago Yape",
      count: checkoutSessions.size,
      percent:
        uniqueVisitors > 0
          ? Math.min(
              100,
              Math.round((checkoutSessions.size / funnelBase) * 100),
            )
          : 0,
    },
    {
      id: "orders",
      label: "Enviaron comprobante",
      count: ordersCreated,
      percent:
        uniqueVisitors > 0
          ? Math.min(100, Math.round((ordersCreated / funnelBase) * 100))
          : 0,
    },
    {
      id: "approved",
      label: "Pagos aprobados",
      count: ordersApproved,
      percent:
        uniqueVisitors > 0
          ? Math.min(100, Math.round((ordersApproved / funnelBase) * 100))
          : 0,
    },
  ];

  const recentEvents = events.slice(0, 20).map((ev) => ({
    id: ev.id,
    eventType: ev.event_type,
    path: ev.path,
    theme: ev.theme,
    label: ev.label ? CLICK_LABELS_ES[ev.label] || ev.label : "",
    source: ev.source || "Directo",
    device: ev.device || "mobile",
    location: ev.city
      ? ev.country
        ? `${ev.city}, ${ev.country}`
        : ev.city
      : ev.country || "",
    createdAt: ev.created_at,
  }));

  return NextResponse.json({
    tableReady,
    rangeDays,
    kpis: {
      totalPageViews,
      uniqueVisitors,
      previewInteractions,
      realGiftViews,
      ordersCreated,
      ordersApproved,
      conversionRate,
      promoClicks,
      promoOrders,
    },
    dailySeries: Array.from(dailyMap.values()),
    funnel,
    sources,
    locations,
    devices,
    themes,
    topClicks,
    recentEvents,
  });
}
