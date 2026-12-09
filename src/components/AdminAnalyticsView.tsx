"use client";

import {
  Activity,
  BarChart3,
  Check,
  Copy,
  Eye,
  Filter,
  Globe2,
  Link2,
  Loader2,
  MapPin,
  Monitor,
  MousePointerClick,
  QrCode,
  RefreshCw,
  ShoppingBag,
  Smartphone,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { InstagramIcon } from "@/components/BrandLogo";
import type { ThemeId } from "@/types/gift";

interface DailyPoint {
  date: string;
  label: string;
  visits: number;
  previews: number;
  orders: number;
}

interface FunnelStage {
  id: string;
  label: string;
  count: number;
  percent: number;
}

interface RankedCount {
  source?: string;
  location?: string;
  count: number;
  percent: number;
}

interface ThemeMetric {
  id: ThemeId;
  name: string;
  emoji: string;
  clicks: number;
  orders: number;
}

interface ClickMetric {
  key: string;
  label: string;
  count: number;
}

interface RecentEventItem {
  id: number;
  eventType: string;
  path: string;
  theme: string;
  label: string;
  source: string;
  device: string;
  location: string;
  createdAt: string;
}

interface AnalyticsResponse {
  tableReady: boolean;
  rangeDays: number;
  kpis: {
    totalPageViews: number;
    uniqueVisitors: number;
    previewInteractions: number;
    realGiftViews: number;
    ordersCreated: number;
    ordersApproved: number;
    conversionRate: number;
    promoClicks: number;
    promoOrders: number;
  };
  dailySeries: DailyPoint[];
  funnel: FunnelStage[];
  sources: RankedCount[];
  locations: RankedCount[];
  devices: {
    mobile: number;
    desktop: number;
    mobilePercent: number;
    desktopPercent: number;
  };
  themes: ThemeMetric[];
  topClicks: ClickMetric[];
  recentEvents: RecentEventItem[];
}

interface AdminAnalyticsViewProps {
  adminPassword: string;
}

const EVENT_TYPE_BADGES: Record<string, { label: string; color: string }> = {
  page_view: {
    label: "Visita",
    color: "bg-sky-500/15 text-sky-300 border-sky-400/35",
  },
  builder_start: {
    label: "Inició editor",
    color: "bg-amber-500/15 text-amber-300 border-amber-400/35",
  },
  builder_step: {
    label: "Paso editor",
    color: "bg-zinc-800 text-zinc-300 border-zinc-700",
  },
  theme_select: {
    label: "Eligió tema",
    color: "bg-orange-500/15 text-orange-300 border-orange-400/35",
  },
  preview_open: {
    label: "Vista previa",
    color: "bg-purple-500/15 text-purple-300 border-purple-400/35",
  },
  demo_view: {
    label: "Abrió Demo",
    color: "bg-indigo-500/15 text-indigo-300 border-indigo-400/35",
  },
  gift_view: {
    label: "Escaneo QR",
    color: "bg-emerald-500/15 text-emerald-300 border-emerald-400/35",
  },
  gift_unlock: {
    label: "Abrió regalo",
    color: "bg-rose-500/15 text-rose-300 border-rose-400/35",
  },
  promo_click: {
    label: "Promo IG 50%",
    color: "bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/40",
  },
  checkout_open: {
    label: "Abrió Yape",
    color: "bg-purple-600/25 text-purple-200 border-purple-400/45",
  },
  order_submitted: {
    label: "Envió Yapeo",
    color: "bg-emerald-500/25 text-emerald-200 border-emerald-400/50",
  },
  cta_click: {
    label: "Clic botón",
    color: "bg-amber-500/15 text-amber-200 border-amber-400/35",
  },
};

function getSourceBarStyle(source: string): string {
  const s = source.toLowerCase();
  if (s.includes("instagram")) {
    return "from-fuchsia-500 via-rose-500 to-amber-400";
  }
  if (s.includes("tiktok")) return "from-cyan-400 to-pink-500";
  if (s.includes("whatsapp")) return "from-emerald-400 to-teal-500";
  if (s.includes("google")) return "from-sky-400 to-blue-500";
  if (s.includes("facebook")) return "from-blue-500 to-indigo-500";
  return "from-amber-400 to-orange-500";
}

function formatEventTime(iso: string): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return d.toLocaleString("es-PE", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function AdminAnalyticsView({
  adminPassword,
}: AdminAnalyticsViewProps) {
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(14);
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDayIdx, setSelectedDayIdx] = useState<number | null>(null);
  const [copiedUtm, setCopiedUtm] = useState<string | null>(null);

  const loadAnalytics = useCallback(
    async (days: 7 | 14 | 30) => {
      setIsLoading(true);
      setError("");
      try {
        const res = await fetch(`/api/admin/analytics?days=${days}`, {
          headers: { "x-admin-password": adminPassword },
          cache: "no-store",
        });
        const json = (await res.json()) as AnalyticsResponse & {
          error?: string;
        };
        if (!res.ok) {
          setError(json.error || "No se pudieron cargar las analíticas.");
          return;
        }
        setData(json);
        setSelectedDayIdx(
          json.dailySeries.length > 0 ? json.dailySeries.length - 1 : null,
        );
      } catch {
        setError("Error de conexión al consultar analíticas.");
      } finally {
        setIsLoading(false);
      }
    },
    [adminPassword],
  );

  useEffect(() => {
    void loadAnalytics(rangeDays);
  }, [loadAnalytics, rangeDays]);

  const handleCopyUtmLink = async (channel: string) => {
    if (typeof window === "undefined") return;
    const link = `${window.location.origin}/?utm_source=${channel}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedUtm(channel);
      setTimeout(() => setCopiedUtm(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (isLoading && !data) {
    return (
      <div className="rounded-3xl bg-zinc-900/70 border border-zinc-800 p-12 flex flex-col items-center justify-center gap-3 text-center">
        <Loader2 className="w-7 h-7 text-amber-400 animate-spin" />
        <p className="text-sm font-semibold text-zinc-300">
          Calculando métricas y gráficos de Grelly...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-rose-500/10 border border-rose-500/35 p-5 text-center space-y-3">
        <p className="text-sm font-bold text-rose-300">⚠️ {error}</p>
        <button
          type="button"
          onClick={() => loadAnalytics(rangeDays)}
          className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white cursor-pointer"
        >
          Reintentar
        </button>
      </div>
    );
  }

  if (!data) return null;

  const series = data.dailySeries;
  const maxDailyValue = Math.max(
    1,
    ...series.map((d) => Math.max(d.visits, d.previews, d.orders)),
  );
  const activeDay =
    selectedDayIdx !== null && series[selectedDayIdx]
      ? series[selectedDayIdx]
      : series[series.length - 1];

  const maxThemeMetric = Math.max(
    1,
    ...data.themes.map((t) => Math.max(t.clicks, t.orders)),
  );
  const maxClickCount = Math.max(1, ...data.topClicks.map((c) => c.count));

  // Donut ring math for Mobile vs Desktop
  const donutRadius = 36;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const mobileStroke = (data.devices.mobilePercent / 100) * donutCircumference;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Toolbar: Range Selector + Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-amber-400" />
            <span>Analíticas de Grelly</span>
          </h2>
          <p className="text-xs text-zinc-400">
            Visualizaciones, origen del tráfico, clics, vistas previas y embudo
            de ventas en tiempo real.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center p-1 rounded-xl bg-zinc-900 border border-zinc-800">
            {([7, 14, 30] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setRangeDays(d)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  rangeDays === d
                    ? "bg-amber-400 text-zinc-950 shadow"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {d} días
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => loadAnalytics(rangeDays)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-amber-400 ${isLoading ? "animate-spin" : ""}`}
            />
            <span className="hidden sm:inline">Actualizar</span>
          </button>
        </div>
      </div>

      {/* Warning if analytics_events table hasn't been created in Supabase yet */}
      {!data.tableReady && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-400/40 p-4 space-y-1.5">
          <p className="text-xs font-bold text-amber-300">
            ⚠️ Falta crear la tabla{" "}
            <code className="font-mono">analytics_events</code> en Supabase
          </p>
          <p className="text-xs text-amber-100/80 leading-relaxed">
            Por ahora solo se muestran los pedidos reales desde{" "}
            <code className="font-mono">gifts</code>. Ejecuta el SQL de{" "}
            <code className="font-mono">analytics_events</code> en Supabase SQL
            Editor para empezar a registrar visitas, orígenes y clics al
            instante.
          </p>
        </div>
      )}

      {/* 5 Main KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="rounded-2xl bg-sky-500/10 border border-sky-500/30 p-4">
          <p className="text-[11px] font-semibold text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            <span>Visitas únicas</span>
          </p>
          <p className="text-2xl font-black text-white mt-1 tabular-nums">
            {data.kpis.uniqueVisitors}
          </p>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            {data.kpis.totalPageViews} vistas totales
          </p>
        </div>

        <div className="rounded-2xl bg-purple-500/10 border border-purple-500/30 p-4">
          <p className="text-[11px] font-semibold text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" />
            <span>Vistas previas</span>
          </p>
          <p className="text-2xl font-black text-white mt-1 tabular-nums">
            {data.kpis.previewInteractions}
          </p>
          <p className="text-[11px] text-zinc-400 mt-0.5">Demos y aperturas</p>
        </div>

        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-4">
          <p className="text-[11px] font-semibold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
            <QrCode className="w-3.5 h-3.5" />
            <span>Escaneos QR</span>
          </p>
          <p className="text-2xl font-black text-white mt-1 tabular-nums">
            {data.kpis.realGiftViews}
          </p>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            Links /d/... abiertos
          </p>
        </div>

        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4">
          <p className="text-[11px] font-semibold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Detalles creados</span>
          </p>
          <p className="text-2xl font-black text-white mt-1 tabular-nums">
            {data.kpis.ordersCreated}
          </p>
          <p className="text-[11px] text-emerald-300 mt-0.5">
            {data.kpis.ordersApproved} aprobados • {data.kpis.conversionRate}%
            conv.
          </p>
        </div>

        <div className="col-span-2 lg:col-span-1 rounded-2xl bg-fuchsia-500/10 border border-fuchsia-500/30 p-4">
          <p className="text-[11px] font-semibold text-fuchsia-300 uppercase tracking-wider flex items-center gap-1.5">
            <InstagramIcon className="w-3.5 h-3.5 text-pink-300" />
            <span>Promo 50% IG</span>
          </p>
          <p className="text-2xl font-black text-white mt-1 tabular-nums">
            {data.kpis.promoClicks}
          </p>
          <p className="text-[11px] text-fuchsia-200/80 mt-0.5">
            clics • {data.kpis.promoOrders} pedidos S/ 7
          </p>
        </div>
      </div>

      {/* Main Chart Row: Daily Activity Bar Chart + Conversion Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Daily Activity Bar Chart (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl bg-zinc-900/85 border border-zinc-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-sky-400" />
                <span>Evolución diaria (Últimos {rangeDays} días)</span>
              </h3>
              <p className="text-[11px] text-zinc-400">
                Toca o pasa el cursor por cada día para ver el detalle exacto
              </p>
            </div>

            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1 text-sky-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-400" />
                Visitas
              </span>
              <span className="inline-flex items-center gap-1 text-purple-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-purple-400" />
                Previews
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" />
                Pedidos
              </span>
            </div>
          </div>

          {/* Active Day Tooltip Summary */}
          {activeDay && (
            <div className="rounded-xl bg-zinc-950/90 border border-zinc-800 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-zinc-100">{activeDay.label}</span>
              <div className="flex items-center gap-3 tabular-nums">
                <span className="text-sky-300 font-semibold">
                  {activeDay.visits} visitas
                </span>
                <span className="text-purple-300 font-semibold">
                  {activeDay.previews} previews
                </span>
                <span className="text-emerald-300 font-semibold">
                  {activeDay.orders} pedidos
                </span>
              </div>
            </div>
          )}

          {/* Grouped Vertical Bar Chart */}
          <div className="pt-2">
            <div className="h-48 flex items-end gap-1 sm:gap-1.5 border-b border-zinc-800/90 pb-2 px-1">
              {series.map((day, idx) => {
                const isSelected = selectedDayIdx === idx;
                const visitH = Math.max(
                  day.visits > 0 ? 8 : 2,
                  Math.round((day.visits / maxDailyValue) * 100),
                );
                const prevH = Math.max(
                  day.previews > 0 ? 8 : 2,
                  Math.round((day.previews / maxDailyValue) * 100),
                );
                const ordH = Math.max(
                  day.orders > 0 ? 10 : 2,
                  Math.round((day.orders / maxDailyValue) * 100),
                );

                return (
                  <button
                    key={day.date}
                    type="button"
                    onMouseEnter={() => setSelectedDayIdx(idx)}
                    onClick={() => setSelectedDayIdx(idx)}
                    title={`${day.label}: ${day.visits} visitas, ${day.previews} previews, ${day.orders} pedidos`}
                    className={`flex-1 h-full flex items-end justify-center gap-[2px] rounded-t-lg px-0.5 transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-zinc-800/80 ring-1 ring-amber-400/40"
                        : "hover:bg-zinc-800/40"
                    }`}
                  >
                    <span
                      className="w-full max-w-[10px] rounded-t bg-gradient-to-t from-sky-600 to-sky-400 transition-all duration-300"
                      style={{ height: `${visitH}%` }}
                    />
                    <span
                      className="w-full max-w-[10px] rounded-t bg-gradient-to-t from-purple-600 to-purple-400 transition-all duration-300"
                      style={{ height: `${prevH}%` }}
                    />
                    <span
                      className="w-full max-w-[10px] rounded-t bg-gradient-to-t from-emerald-600 to-emerald-400 transition-all duration-300"
                      style={{ height: `${ordH}%` }}
                    />
                  </button>
                );
              })}
            </div>

            {/* X-Axis Labels (show every 1st/2nd/5th depending on range) */}
            <div className="flex items-center justify-between pt-2 text-[10px] text-zinc-500 font-mono">
              <span>{series[0]?.label}</span>
              <span>{series[Math.floor(series.length / 2)]?.label}</span>
              <span>{series[series.length - 1]?.label}</span>
            </div>
          </div>
        </div>

        {/* Conversion Funnel (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl bg-zinc-900/85 border border-zinc-800 p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Filter className="w-4 h-4 text-amber-400" />
              <span>Embudo de Conversión</span>
            </h3>
            <p className="text-[11px] text-zinc-400">
              Descubre en qué paso avanzan o abandonan tus visitantes
            </p>
          </div>

          <div className="space-y-3">
            {data.funnel.map((stage, idx) => {
              const barColors = [
                "from-sky-500 to-cyan-400",
                "from-amber-500 to-yellow-400",
                "from-purple-500 to-fuchsia-400",
                "from-fuchsia-500 to-pink-400",
                "from-orange-500 to-amber-400",
                "from-emerald-500 to-teal-400",
              ];
              return (
                <div key={stage.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-300 font-medium truncate pr-2">
                      {idx + 1}. {stage.label}
                    </span>
                    <span className="font-mono font-bold text-white shrink-0 tabular-nums">
                      {stage.count}{" "}
                      <span className="text-[10px] text-zinc-400 font-normal">
                        ({stage.percent}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-zinc-950 border border-zinc-800/80 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${
                        barColors[idx] || "from-amber-400 to-rose-400"
                      }`}
                      style={{
                        width: `${Math.max(stage.count > 0 ? 5 : 0, stage.percent)}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Traffic Sources + Devices + Top Locations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Traffic Sources (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl bg-zinc-900/85 border border-zinc-800 p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Globe2 className="w-4 h-4 text-fuchsia-400" />
              <span>¿Desde dónde llegan? (Origen)</span>
            </h3>
            <p className="text-[11px] text-zinc-400">
              Detecta automáticamente Instagram, TikTok, WhatsApp, Google o
              acceso directo
            </p>
          </div>

          {data.sources.length === 0 ? (
            <p className="text-xs text-zinc-500 py-6 text-center">
              Aún no hay visitas registradas en este periodo.
            </p>
          ) : (
            <div className="space-y-3">
              {data.sources.map((item) => {
                const name = item.source || "Directo";
                return (
                  <div key={name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-zinc-200">
                        {name}
                      </span>
                      <span className="font-mono text-zinc-300 tabular-nums">
                        {item.count}{" "}
                        <span className="text-zinc-500">({item.percent}%)</span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-zinc-950 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${getSourceBarStyle(name)}`}
                        style={{ width: `${Math.max(6, item.percent)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Trackable Bio Links Generator */}
          <div className="pt-3 border-t border-zinc-800/80 space-y-2">
            <p className="text-[11px] font-semibold text-amber-300 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5" />
              <span>Links rastreables para tu Bio (1 clic):</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "instagram", label: "Instagram Bio" },
                  { id: "tiktok", label: "TikTok Bio" },
                  { id: "whatsapp", label: "WhatsApp" },
                ] as const
              ).map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleCopyUtmLink(ch.id)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-200 transition-colors cursor-pointer"
                >
                  {copiedUtm === ch.id ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-300">¡Link copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-amber-400" />
                      <span>{ch.label}</span>
                    </>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Devices SVG Donut (3 cols) */}
        <div className="lg:col-span-3 rounded-2xl bg-zinc-900/85 border border-zinc-800 p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-emerald-400" />
              <span>Dispositivos</span>
            </h3>
            <p className="text-[11px] text-zinc-400">Celular vs. PC</p>
          </div>

          <div className="flex flex-col items-center justify-center py-2">
            <div className="relative w-28 h-28 flex items-center justify-center">
              <svg
                viewBox="0 0 100 100"
                className="w-28 h-28 -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="50"
                  cy="50"
                  r={donutRadius}
                  fill="none"
                  stroke="#27272a"
                  strokeWidth="12"
                />
                {data.devices.mobile + data.devices.desktop > 0 && (
                  <>
                    <circle
                      cx="50"
                      cy="50"
                      r={donutRadius}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="12"
                      strokeDasharray={`${donutCircumference} ${donutCircumference}`}
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r={donutRadius}
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="12"
                      strokeDasharray={`${mobileStroke} ${donutCircumference}`}
                      strokeLinecap="round"
                    />
                  </>
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-lg font-black text-white tabular-nums">
                  {data.devices.mobilePercent}%
                </span>
                <span className="text-[9px] uppercase tracking-wider text-emerald-300 font-bold">
                  Celular
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-2.5">
              <p className="text-[10px] text-emerald-300 font-semibold flex items-center gap-1">
                <Smartphone className="w-3 h-3" />
                Celular
              </p>
              <p className="text-sm font-black text-white tabular-nums mt-0.5">
                {data.devices.mobile}
              </p>
            </div>
            <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-2.5">
              <p className="text-[10px] text-sky-300 font-semibold flex items-center gap-1">
                <Monitor className="w-3 h-3" />
                PC
              </p>
              <p className="text-sm font-black text-white tabular-nums mt-0.5">
                {data.devices.desktop}
              </p>
            </div>
          </div>
        </div>

        {/* Top Cities / Countries (4 cols) */}
        <div className="lg:col-span-4 rounded-2xl bg-zinc-900/85 border border-zinc-800 p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-rose-400" />
              <span>Ciudades y Países</span>
            </h3>
            <p className="text-[11px] text-zinc-400">
              Detectado automáticamente por Vercel en producción
            </p>
          </div>

          {data.locations.length === 0 ? (
            <div className="rounded-xl bg-zinc-950/70 border border-zinc-800/80 p-4 text-center space-y-1">
              <p className="text-xs font-semibold text-zinc-300">
                Sin ubicaciones aún
              </p>
              <p className="text-[11px] text-zinc-500">
                En producción (Vercel) se llenará automáticamente con ciudad y
                país de cada visita.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.locations.map((loc) => {
                const name = loc.location || "Desconocido";
                return (
                  <div key={name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-200 font-medium truncate pr-2">
                        {name}
                      </span>
                      <span className="font-mono text-zinc-400 tabular-nums shrink-0">
                        {loc.count} ({loc.percent}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400"
                        style={{ width: `${Math.max(8, loc.percent)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Themes Performance + Top Button Clicks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Theme Popularity: Clicks vs Orders */}
        <div className="rounded-2xl bg-zinc-900/85 border border-zinc-800 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Rendimiento por Temática</span>
              </h3>
              <p className="text-[11px] text-zinc-400">
                Interés (clics) vs. Pedidos creados en el periodo
              </p>
            </div>
            <div className="flex items-center gap-2.5 text-[10px]">
              <span className="inline-flex items-center gap-1 text-amber-300">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                Clics
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Pedidos
              </span>
            </div>
          </div>

          <div className="space-y-3.5">
            {data.themes.map((t) => (
              <div key={t.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-100">
                    {t.emoji} {t.name}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                    <strong className="text-amber-300">{t.clicks}</strong> clics
                    • <strong className="text-emerald-300">{t.orders}</strong>{" "}
                    pedidos
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="h-2 rounded-full bg-zinc-950 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-400"
                      style={{
                        width: `${t.clicks > 0 ? Math.max(6, Math.round((t.clicks / maxThemeMetric) * 100)) : 0}%`,
                      }}
                    />
                  </div>
                  <div className="h-2 rounded-full bg-zinc-950 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
                      style={{
                        width: `${t.orders > 0 ? Math.max(6, Math.round((t.orders / maxThemeMetric) * 100)) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Tracked Clicks */}
        <div className="rounded-2xl bg-zinc-900/85 border border-zinc-800 p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <MousePointerClick className="w-4 h-4 text-fuchsia-400" />
              <span>Botones y Acciones más Clickeados</span>
            </h3>
            <p className="text-[11px] text-zinc-400">
              Qué elementos captan más atención dentro de Grelly
            </p>
          </div>

          {data.topClicks.length === 0 ? (
            <p className="text-xs text-zinc-500 py-8 text-center">
              Aún no hay clics registrados en este periodo.
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.topClicks.map((item) => (
                <div key={item.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-200 font-medium truncate pr-2">
                      {item.label}
                    </span>
                    <span className="font-mono font-bold text-fuchsia-300 tabular-nums shrink-0">
                      {item.count}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-950 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 via-rose-500 to-amber-400"
                      style={{
                        width: `${Math.max(8, Math.round((item.count / maxClickCount) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live Recent Activity Feed */}
      <div className="rounded-2xl bg-zinc-900/85 border border-zinc-800 p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>Actividad Reciente</span>
            </h3>
            <p className="text-[11px] text-zinc-400">
              Últimos 20 eventos registrados en tiempo real
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-bold text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            En vivo
          </span>
        </div>

        {data.recentEvents.length === 0 ? (
          <p className="text-xs text-zinc-500 py-6 text-center">
            Cuando alguien visite tu web, pruebe una demo o haga clic en la
            promo, aparecerá aquí al instante.
          </p>
        ) : (
          <div className="divide-y divide-zinc-800/70 max-h-80 overflow-y-auto pr-1">
            {data.recentEvents.map((ev) => {
              const badge = EVENT_TYPE_BADGES[ev.eventType] || {
                label: ev.eventType,
                color: "bg-zinc-800 text-zinc-300 border-zinc-700",
              };
              return (
                <div
                  key={ev.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.color}`}
                    >
                      {badge.label}
                    </span>
                    <span className="text-zinc-200 font-medium truncate">
                      {ev.label || ev.theme || ev.path}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      • {ev.source}
                      {ev.location ? ` • ${ev.location}` : ""}
                      {ev.device === "desktop" ? " • PC" : " • Celular"}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                    {formatEventTime(ev.createdAt)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
