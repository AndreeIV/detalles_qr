"use client";

import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  ImageOff,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  Package,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Snowflake,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import AdminAnalyticsView from "@/components/AdminAnalyticsView";
import BrandLogo, { InstagramIcon } from "@/components/BrandLogo";
import { INSTAGRAM_PROMO } from "@/lib/yapeConfig";
import { type PaymentStatus, THEMES, type ThemeId } from "@/types/gift";

interface AdminOrderItem {
  slug: string;
  theme: ThemeId;
  senderName: string;
  recipientName: string;
  buyerPhone: string;
  locationName: string;
  startDate: string;
  isPaid: boolean;
  paymentStatus: PaymentStatus;
  paymentReceiptUrl: string | null;
  paymentAmount: string;
  instagramHandle: string;
  createdAt: string;
}

const SESSION_KEY = "detalles_qr_admin_pwd";

function formatOrderDate(iso: string): string {
  if (!iso) return "Reciente";
  try {
    const d = new Date(iso);
    return d.toLocaleString("es-PE", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function parsePriceAmount(priceStr: string): number {
  const num = Number.parseFloat(priceStr.replace(/[^0-9.]/g, ""));
  return Number.isNaN(num) ? 14.9 : num;
}

export default function AdminDashboardPage() {
  const [passwordInput, setPasswordInput] = useState("");
  const [activePassword, setActivePassword] = useState<string | null>(null);
  const [authError, setAuthError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const [orders, setOrders] = useState<AdminOrderItem[]>([]);
  const [adminSection, setAdminSection] = useState<"orders" | "analytics">(
    "orders",
  );
  const [filter, setFilter] = useState<PaymentStatus | "all">("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [updatingSlug, setUpdatingSlug] = useState<string | null>(null);
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(
    null,
  );
  const [lightboxReceipt, setLightboxReceipt] = useState<{
    url: string;
    label: string;
  } | null>(null);

  const [navidadEnabled, setNavidadEnabled] = useState<boolean>(true);
  const [instagramPromoEnabled, setInstagramPromoEnabled] =
    useState<boolean>(true);
  const [settingsTableReady, setSettingsTableReady] = useState<boolean>(true);
  const [settingsHint, setSettingsHint] = useState<string>("");
  const [isTogglingNavidad, setIsTogglingNavidad] = useState<boolean>(false);
  const [isTogglingIgPromo, setIsTogglingIgPromo] = useState<boolean>(false);
  const [settingsFeedback, setSettingsFeedback] = useState<string>("");

  const fetchSeasonalSettings = useCallback(async (pwd: string) => {
    try {
      const res = await fetch("/api/admin/settings", {
        headers: { "x-admin-password": pwd },
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        navidadEnabled?: boolean;
        instagramPromoEnabled?: boolean;
        tableReady?: boolean;
        hint?: string;
      };
      if (typeof data.navidadEnabled === "boolean") {
        setNavidadEnabled(data.navidadEnabled);
      }
      if (typeof data.instagramPromoEnabled === "boolean") {
        setInstagramPromoEnabled(data.instagramPromoEnabled);
      }
      if (typeof data.tableReady === "boolean") {
        setSettingsTableReady(data.tableReady);
      }
      setSettingsHint(data.hint || "");
    } catch {
      // Ignore transient settings error
    }
  }, []);

  const fetchOrders = useCallback(
    async (pwd: string) => {
      setIsLoading(true);
      setAuthError("");
      try {
        const res = await fetch("/api/admin/orders", {
          headers: { "x-admin-password": pwd },
          cache: "no-store",
        });

        if (res.status === 401) {
          setAuthError("Contraseña incorrecta. Verifica ADMIN_PASSWORD.");
          setActivePassword(null);
          if (typeof window !== "undefined") {
            window.sessionStorage.removeItem(SESSION_KEY);
          }
          return false;
        }

        const data = (await res.json()) as {
          orders?: AdminOrderItem[];
          error?: string;
        };
        if (!res.ok) {
          setAuthError(data.error || "Error al cargar los pedidos.");
          return false;
        }

        setOrders(data.orders || []);
        setActivePassword(pwd);
        if (typeof window !== "undefined") {
          window.sessionStorage.setItem(SESSION_KEY, pwd);
        }
        void fetchSeasonalSettings(pwd);
        return true;
      } catch {
        setAuthError("No se pudo conectar con el servidor.");
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [fetchSeasonalSettings],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedPwd = window.sessionStorage.getItem(SESSION_KEY);
    if (savedPwd) {
      fetchOrders(savedPwd);
    }
  }, [fetchOrders]);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!passwordInput.trim()) return;
    await fetchOrders(passwordInput.trim());
  };

  const handleLogout = () => {
    setActivePassword(null);
    setPasswordInput("");
    setOrders([]);
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(SESSION_KEY);
    }
  };

  const handleToggleNavidad = async () => {
    if (!activePassword || isTogglingNavidad) return;
    setIsTogglingNavidad(true);
    setSettingsFeedback("");
    const nextValue = !navidadEnabled;
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": activePassword,
        },
        body: JSON.stringify({ navidadEnabled: nextValue }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        navidadEnabled?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setSettingsFeedback(
          data.error || "No se pudo guardar el cambio en Supabase.",
        );
        return;
      }
      setNavidadEnabled(Boolean(data.navidadEnabled));
      setSettingsTableReady(true);
      setSettingsHint("");
      setSettingsFeedback(
        nextValue
          ? "🎄 Temática Navidad activada en toda la web."
          : "Temática Navidad ocultada para nuevos pedidos (los QR ya creados siguen funcionando).",
      );
    } catch {
      setSettingsFeedback("Error de conexión al guardar la configuración.");
    } finally {
      setIsTogglingNavidad(false);
    }
  };

  const handleToggleInstagramPromo = async () => {
    if (!activePassword || isTogglingIgPromo) return;
    setIsTogglingIgPromo(true);
    setSettingsFeedback("");
    const nextValue = !instagramPromoEnabled;
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": activePassword,
        },
        body: JSON.stringify({ instagramPromoEnabled: nextValue }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        instagramPromoEnabled?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setSettingsFeedback(
          data.error || "No se pudo guardar el cambio en Supabase.",
        );
        return;
      }
      setInstagramPromoEnabled(Boolean(data.instagramPromoEnabled));
      setSettingsTableReady(true);
      setSettingsHint("");
      setSettingsFeedback(
        nextValue
          ? `📸 Promo 50% OFF Instagram (${INSTAGRAM_PROMO.handle} → ${INSTAGRAM_PROMO.promoPricePen}) activada en toda la web.`
          : "Promo 50% OFF Instagram desactivada (solo precio regular S/ 14.90).",
      );
    } catch {
      setSettingsFeedback("Error de conexión al guardar la configuración.");
    } finally {
      setIsTogglingIgPromo(false);
    }
  };

  const handleUpdateStatus = async (slug: string, status: PaymentStatus) => {
    if (!activePassword) return;
    setUpdatingSlug(slug);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": activePassword,
        },
        body: JSON.stringify({ slug, status }),
      });

      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) =>
            o.slug === slug
              ? { ...o, paymentStatus: status, isPaid: status === "approved" }
              : o,
          ),
        );
      }
    } finally {
      setUpdatingSlug(null);
    }
  };

  const handleDeleteOrder = async (slug: string) => {
    if (!activePassword) return;
    setUpdatingSlug(slug);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": activePassword,
        },
        body: JSON.stringify({ slug }),
      });
      if (res.ok) {
        setOrders((prev) => prev.filter((o) => o.slug !== slug));
        setConfirmDeleteSlug(null);
      }
    } finally {
      setUpdatingSlug(null);
    }
  };

  const buildCustomerApprovedWhatsApp = (order: AdminOrderItem) => {
    const digits = order.buyerPhone.replace(/\D/g, "");
    const fullPhone = digits.startsWith("51") ? digits : `51${digits}`;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const giftLink = `${origin}/d/${order.slug}`;
    const text = [
      `¡Hola! Tu pago por Yape fue aprobado ✅`,
      `Tu Detalle QR para ${order.recipientName} ya está 100% activo.`,
      `• Enlace directo: ${giftLink}`,
      `• También puedes volver a entrar a "Recuperar QR" en la web con tu número y el nombre "${order.recipientName}" para descargar tu Tarjetita QR en HD.`,
    ].join("\n");
    return `https://wa.me/${fullPhone}?text=${encodeURIComponent(text)}`;
  };

  const pendingCount = orders.filter(
    (o) => o.paymentStatus === "pending",
  ).length;
  const approvedOrders = orders.filter((o) => o.paymentStatus === "approved");
  const rejectedCount = orders.filter(
    (o) => o.paymentStatus === "rejected",
  ).length;
  const approvedRevenue = approvedOrders.reduce(
    (sum, o) => sum + parsePriceAmount(o.paymentAmount),
    0,
  );

  const filteredOrders = orders.filter((order) => {
    if (filter !== "all" && order.paymentStatus !== filter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      order.slug.toLowerCase().includes(q) ||
      order.senderName.toLowerCase().includes(q) ||
      order.recipientName.toLowerCase().includes(q) ||
      order.buyerPhone.toLowerCase().includes(q) ||
      order.instagramHandle.toLowerCase().includes(q)
    );
  });

  if (!activePassword) {
    return (
      <div className="min-h-dvh bg-zinc-950 text-zinc-100 flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-3xl bg-zinc-900/90 border border-zinc-800 p-6 shadow-2xl space-y-5">
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 rounded-2xl bg-[#742384]/25 border border-[#a855f7]/40 flex items-center justify-center text-purple-300">
              <Lock className="w-5 h-5" />
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver al inicio</span>
            </Link>
          </div>

          <div className="space-y-1">
            <h1 className="text-xl font-bold text-white">
              Panel Admin • Pagos Yape
            </h1>
            <p className="text-xs text-zinc-400">
              Ingresa tu contraseña de administrador para revisar comprobantes y
              activar los códigos QR.
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <label
                htmlFor="adminPassword"
                className="text-xs font-semibold text-zinc-300"
              >
                Contraseña de administrador
              </label>
              <input
                id="adminPassword"
                type="password"
                autoComplete="current-password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
              />
            </div>

            {authError && (
              <p className="text-xs text-rose-400 font-medium">⚠️ {authError}</p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-[#742384] via-purple-600 to-fuchsia-600 hover:brightness-110 text-white shadow-lg shadow-purple-900/40 flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verificando...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Ingresar al Panel</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="shrink-0 hover:scale-105 transition-transform"
            >
              <BrandLogo className="w-9 h-9 drop-shadow-lg" />
            </Link>
            <div>
              <h1 className="font-bold text-sm sm:text-base text-white flex items-center gap-2">
                <span>Admin Grelly</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#742384]/30 border border-purple-500/40 text-purple-200">
                  Pagos Yape
                </span>
              </h1>
              <p className="text-[11px] text-zinc-400 hidden sm:block">
                Revisa capturas de Yape y activa los códigos QR con 1 clic
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchOrders(activePassword)}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-amber-400 ${isLoading ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Actualizar</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-400 hover:text-rose-300 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Main Section Tabs: Pedidos Yape vs Analíticas */}
        <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 w-full sm:w-fit">
          <button
            type="button"
            onClick={() => setAdminSection("orders")}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              adminSection === "orders"
                ? "bg-zinc-100 text-zinc-950 shadow"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Package className="w-4 h-4 shrink-0" />
            <span>Pedidos Yape</span>
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-zinc-950">
                {pendingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setAdminSection("analytics")}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              adminSection === "analytics"
                ? "bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-zinc-950 shadow"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <BarChart3 className="w-4 h-4 shrink-0" />
            <span>Analíticas y Gráficos</span>
          </button>
        </div>

        {adminSection === "analytics" ? (
          <AdminAnalyticsView adminPassword={activePassword} />
        ) : (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4">
                <p className="text-[11px] font-semibold text-amber-300 uppercase tracking-wider">
                  ⏳ Pendientes
                </p>
                <p className="text-2xl font-black text-white mt-1">
                  {pendingCount}
                </p>
              </div>
              <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-4">
                <p className="text-[11px] font-semibold text-emerald-300 uppercase tracking-wider">
                  ✅ Aprobados
                </p>
                <p className="text-2xl font-black text-white mt-1">
                  {approvedOrders.length}
                </p>
              </div>
              <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-4">
                <p className="text-[11px] font-semibold text-rose-300 uppercase tracking-wider">
                  ❌ Rechazados
                </p>
                <p className="text-2xl font-black text-white mt-1">
                  {rejectedCount}
                </p>
              </div>
              <div className="rounded-2xl bg-[#742384]/20 border border-purple-500/35 p-4">
                <p className="text-[11px] font-semibold text-purple-200 uppercase tracking-wider">
                  💜 Ingresos Aprobados
                </p>
                <p className="text-2xl font-black text-white mt-1">
                  S/ {approvedRevenue.toFixed(2)}
                </p>
              </div>
            </div>

            {/* Store Switches: Navidad + Instagram 50% OFF Promo */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Seasonal Theme Switch: Navidad (ON / OFF) */}
              <div
                className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all ${
                  navidadEnabled
                    ? "bg-gradient-to-r from-red-950/55 via-emerald-950/40 to-zinc-900/90 border-amber-400/40"
                    : "bg-zinc-900/80 border-zinc-800"
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
                      <Snowflake className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>🎄 Temática: Navidad</span>
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                        navidadEnabled
                          ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                          : "bg-zinc-800 border-zinc-700 text-zinc-400"
                      }`}
                    >
                      {navidadEnabled ? "ACTIVA" : "OCULTA"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300/85 leading-relaxed">
                    Aparece primero y por defecto cuando está activa. Al
                    apagarla, los QR navideños ya vendidos siguen abriendo
                    siempre.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/d/demo-navidad"
                    target="_blank"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-950/80 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-amber-300" />
                    <span>Ver Demo 🎄</span>
                  </Link>

                  <button
                    type="button"
                    disabled={isTogglingNavidad}
                    onClick={handleToggleNavidad}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-60 ${
                      navidadEnabled
                        ? "bg-zinc-950 hover:bg-rose-950/70 border border-rose-500/45 text-rose-200"
                        : "bg-gradient-to-r from-emerald-500 to-amber-400 hover:brightness-105 text-zinc-950 shadow-lg shadow-emerald-500/20"
                    }`}
                  >
                    {isTogglingNavidad ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Guardando...</span>
                      </>
                    ) : navidadEnabled ? (
                      <span>Desactivar Navidad</span>
                    ) : (
                      <span>🎄 Activar Navidad</span>
                    )}
                  </button>
                </div>
              </div>

              {/* Instagram 50% OFF Story Promo Switch (ON / OFF) */}
              <div
                className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all ${
                  instagramPromoEnabled
                    ? "bg-gradient-to-r from-fuchsia-950/55 via-zinc-900/90 to-amber-950/35 border-fuchsia-400/45"
                    : "bg-zinc-900/80 border-zinc-800"
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
                      <InstagramIcon className="w-4 h-4 text-pink-300 shrink-0" />
                      <span>
                        📸 Promo 50% OFF ({INSTAGRAM_PROMO.promoPricePen})
                      </span>
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                        instagramPromoEnabled
                          ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                          : "bg-zinc-800 border-zinc-700 text-zinc-400"
                      }`}
                    >
                      {instagramPromoEnabled ? "ACTIVA" : "APAGADA"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300/85 leading-relaxed">
                    Permite pagar{" "}
                    <strong>{INSTAGRAM_PROMO.promoPricePen}</strong> subiendo 1
                    historia mencionando a{" "}
                    <strong className="text-amber-300">
                      {INSTAGRAM_PROMO.handle}
                    </strong>
                    . En cada pedido verás su @usuario para validarlo antes de
                    aprobar.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={INSTAGRAM_PROMO.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-950/80 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 transition-colors"
                  >
                    <InstagramIcon className="w-3.5 h-3.5 text-pink-300" />
                    <span>{INSTAGRAM_PROMO.handle}</span>
                  </a>

                  <button
                    type="button"
                    disabled={isTogglingIgPromo}
                    onClick={handleToggleInstagramPromo}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-60 ${
                      instagramPromoEnabled
                        ? "bg-zinc-950 hover:bg-rose-950/70 border border-rose-500/45 text-rose-200"
                        : "bg-gradient-to-r from-fuchsia-500 via-rose-500 to-amber-400 hover:brightness-105 text-zinc-950 shadow-lg shadow-fuchsia-500/20"
                    }`}
                  >
                    {isTogglingIgPromo ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Guardando...</span>
                      </>
                    ) : instagramPromoEnabled ? (
                      <span>Desactivar 50% OFF</span>
                    ) : (
                      <span>📸 Activar 50% OFF</span>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {(!settingsTableReady || settingsHint || settingsFeedback) && (
              <div className="rounded-xl bg-zinc-900/90 border border-amber-500/30 px-4 py-2.5 space-y-1">
                {settingsFeedback && (
                  <p className="text-xs font-medium text-amber-200">
                    {settingsFeedback}
                  </p>
                )}
                {!settingsTableReady && settingsHint && (
                  <p className="text-[11px] text-amber-300/90">
                    ⚠️ {settingsHint}
                  </p>
                )}
              </div>
            )}

            {/* Filter Bar + Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-zinc-900 border border-zinc-800">
                {(
                  [
                    { id: "pending", label: `Pendientes (${pendingCount})` },
                    {
                      id: "approved",
                      label: `Aprobados (${approvedOrders.length})`,
                    },
                    { id: "rejected", label: `Rechazados (${rejectedCount})` },
                    { id: "all", label: `Todos (${orders.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      filter === tab.id
                        ? "bg-zinc-100 text-zinc-950 shadow"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar celular, nombre o código..."
                  className="w-full rounded-xl bg-zinc-900 border border-zinc-800 pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                />
              </div>
            </div>

            {/* Orders List */}
            {filteredOrders.length === 0 ? (
              <div className="rounded-3xl bg-zinc-900/60 border border-zinc-800/80 p-10 text-center space-y-2">
                <p className="text-sm font-semibold text-zinc-300">
                  No hay pedidos en esta categoría
                </p>
                <p className="text-xs text-zinc-500">
                  Cuando un cliente envíe su comprobante de Yape aparecerá aquí
                  al instante.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredOrders.map((order) => {
                  const themeMeta = THEMES[order.theme] || THEMES.flores;
                  const isBusy = updatingSlug === order.slug;
                  return (
                    <div
                      key={order.slug}
                      className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-4 flex flex-col justify-between gap-4 shadow-lg"
                    >
                      {/* Top Row: Status + Theme + Price */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {order.paymentStatus === "pending" && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 border border-amber-500/40 text-amber-300">
                                <Clock className="w-3 h-3" />
                                PENDIENTE
                              </span>
                            )}
                            {order.paymentStatus === "approved" && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 border border-emerald-500/40 text-emerald-300">
                                <CheckCircle2 className="w-3 h-3" />
                                APROBADO
                              </span>
                            )}
                            {order.paymentStatus === "rejected" && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 border border-rose-500/40 text-rose-300">
                                <XCircle className="w-3 h-3" />
                                RECHAZADO
                              </span>
                            )}
                            <span className="text-[11px] font-semibold text-zinc-300">
                              {themeMeta.emoji} {themeMeta.name}
                            </span>
                            {(order.instagramHandle ||
                              order.paymentAmount ===
                                INSTAGRAM_PROMO.promoPricePen) && (
                              <a
                                href={
                                  order.instagramHandle
                                    ? `https://instagram.com/${order.instagramHandle.replace(/^@/, "")}`
                                    : INSTAGRAM_PROMO.profileUrl
                                }
                                target="_blank"
                                rel="noreferrer"
                                title="Abrir perfil de Instagram para verificar la historia"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-fuchsia-500/20 hover:bg-fuchsia-500/30 border border-fuchsia-400/45 text-fuchsia-200 transition-colors"
                              >
                                <InstagramIcon className="w-3 h-3 text-pink-300" />
                                <span>
                                  -50% IG{" "}
                                  {order.instagramHandle || "(sin @usuario)"}
                                </span>
                              </a>
                            )}
                          </div>

                          <h2 className="text-base font-bold text-white truncate">
                            {order.senderName} → {order.recipientName}
                          </h2>
                          <p className="text-[11px] font-mono text-zinc-400 truncate">
                            /d/{order.slug}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="text-base font-black text-white">
                            {order.paymentAmount}
                          </p>
                          <p className="text-[10px] text-zinc-500">
                            {formatOrderDate(order.createdAt)}
                          </p>
                        </div>
                      </div>

                      {/* Middle Row: Receipt Preview + Buyer Info */}
                      <div className="flex items-stretch gap-3 bg-zinc-950/90 border border-zinc-800/80 rounded-xl p-3">
                        {order.paymentReceiptUrl ? (
                          <button
                            type="button"
                            onClick={() =>
                              setLightboxReceipt({
                                url: order.paymentReceiptUrl || "",
                                label: `${order.senderName} → ${order.recipientName} (${order.buyerPhone || "Sin celular"})`,
                              })
                            }
                            className="relative w-20 h-24 rounded-lg overflow-hidden border border-purple-500/40 shrink-0 group cursor-pointer bg-zinc-900"
                            title="Ampliar comprobante de Yape"
                          >
                            {/* biome-ignore lint/performance/noImgElement: Dynamic Supabase Storage receipt URL */}
                            <img
                              src={order.paymentReceiptUrl}
                              alt="Comprobante Yape"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                            <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                              <Eye className="w-5 h-5 text-white" />
                            </div>
                          </button>
                        ) : (
                          <div className="w-20 h-24 rounded-lg border border-zinc-800 bg-zinc-900/70 shrink-0 flex flex-col items-center justify-center text-zinc-600 p-1 text-center">
                            <ImageOff className="w-4 h-4 mb-1" />
                            <span className="text-[9px] leading-tight">
                              Sin captura
                            </span>
                          </div>
                        )}

                        <div className="min-w-0 flex-1 flex flex-col justify-between text-xs space-y-2">
                          <div className="space-y-1">
                            <p className="text-zinc-400 flex items-center gap-1.5">
                              <Phone className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                              <span className="font-mono font-bold text-zinc-100">
                                {order.buyerPhone || "No registrado"}
                              </span>
                            </p>
                            <p className="text-[11px] text-zinc-500 truncate">
                              Ubicación: {order.locationName}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {order.paymentReceiptUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setLightboxReceipt({
                                    url: order.paymentReceiptUrl || "",
                                    label: `${order.senderName} → ${order.recipientName}`,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/35 text-purple-200 text-[11px] font-semibold cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Ver Yapeo</span>
                              </button>
                            )}

                            {order.buyerPhone && (
                              <a
                                href={buildCustomerApprovedWhatsApp(order)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[11px] font-semibold"
                              >
                                <MessageCircle className="w-3 h-3" />
                                <span>WhatsApp</span>
                              </a>
                            )}

                            <Link
                              href={`/d/${order.slug}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-semibold"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Abrir</span>
                            </Link>
                          </div>
                        </div>
                      </div>

                      {/* Bottom Row: Approve / Reject / Delete */}
                      <div className="flex items-center gap-2 pt-1">
                        {order.paymentStatus !== "approved" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleUpdateStatus(order.slug, "approved")
                            }
                            className="flex-1 py-2.5 px-3 rounded-xl font-bold text-xs bg-emerald-500 hover:bg-emerald-400 text-zinc-950 flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/15 transition-all disabled:opacity-50 cursor-pointer"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>Aprobar y Activar QR</span>
                          </button>
                        )}

                        {order.paymentStatus !== "rejected" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleUpdateStatus(order.slug, "rejected")
                            }
                            className="py-2.5 px-3 rounded-xl font-bold text-xs bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>
                              {order.paymentStatus === "approved"
                                ? "Desactivar"
                                : "Rechazar"}
                            </span>
                          </button>
                        )}

                        {confirmDeleteSlug === order.slug ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteOrder(order.slug)}
                            className="py-2.5 px-3 rounded-xl font-bold text-xs bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                          >
                            ¿Confirmar?
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSlug(order.slug)}
                            title="Eliminar pedido"
                            className="p-2.5 rounded-xl bg-zinc-800/80 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-300 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>

      {/* Receipt Lightbox Modal */}
      {lightboxReceipt && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative max-w-lg w-full rounded-3xl bg-zinc-900 border border-zinc-800 p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-zinc-200 truncate">
                Comprobante Yape • {lightboxReceipt.label}
              </p>
              <button
                type="button"
                onClick={() => setLightboxReceipt(null)}
                className="p-1.5 rounded-full bg-zinc-800 text-zinc-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-auto rounded-2xl bg-zinc-950 flex items-center justify-center p-2">
              {/* biome-ignore lint/performance/noImgElement: Full-resolution receipt inspection */}
              <img
                src={lightboxReceipt.url}
                alt="Comprobante de pago Yape"
                className="max-w-full max-h-[70vh] object-contain rounded-xl"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
