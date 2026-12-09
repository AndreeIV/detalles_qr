"use client";

export type AnalyticsEventType =
  | "page_view"
  | "builder_start"
  | "builder_step"
  | "theme_select"
  | "preview_open"
  | "demo_view"
  | "gift_view"
  | "gift_unlock"
  | "promo_click"
  | "checkout_open"
  | "order_submitted"
  | "cta_click";

export interface TrackEventInput {
  eventType: AnalyticsEventType;
  path?: string;
  theme?: string;
  label?: string;
}

const SESSION_ID_KEY = "grelly_analytics_sid";
const SESSION_SOURCE_KEY = "grelly_analytics_source";

function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.sessionStorage.getItem(SESSION_ID_KEY);
    if (existing) return existing;
    const generated = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    window.sessionStorage.setItem(SESSION_ID_KEY, generated);
    return generated;
  } catch {
    return `s_${Date.now().toString(36)}`;
  }
}

function classifySourceName(raw: string): string {
  const s = raw.toLowerCase();
  if (s.includes("instagram") || s.includes("ig")) return "Instagram";
  if (s.includes("tiktok") || s.includes("tt")) return "TikTok";
  if (s.includes("whatsapp") || s.includes("wa.me")) return "WhatsApp";
  if (s.includes("facebook") || s.includes("fb") || s.includes("messenger")) {
    return "Facebook";
  }
  if (s.includes("youtube") || s.includes("youtu.be")) return "YouTube";
  if (s.includes("google")) return "Google";
  if (s.includes("twitter") || s.includes("x.com") || s.includes("t.co")) {
    return "X / Twitter";
  }
  return raw.trim().slice(0, 32) || "Directo";
}

function detectTrafficSource(): string {
  if (typeof window === "undefined") return "Directo";

  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource =
      params.get("utm_source") || params.get("ref") || params.get("src");
    if (utmSource?.trim()) {
      const normalized = classifySourceName(utmSource.trim());
      window.sessionStorage.setItem(SESSION_SOURCE_KEY, normalized);
      return normalized;
    }
    if (params.has("igshid")) {
      window.sessionStorage.setItem(SESSION_SOURCE_KEY, "Instagram");
      return "Instagram";
    }
    if (params.has("fbclid")) {
      window.sessionStorage.setItem(SESSION_SOURCE_KEY, "Facebook");
      return "Facebook";
    }
    if (params.has("ttclid")) {
      window.sessionStorage.setItem(SESSION_SOURCE_KEY, "TikTok");
      return "TikTok";
    }

    const cached = window.sessionStorage.getItem(SESSION_SOURCE_KEY);
    if (cached) return cached;

    const ref = document.referrer?.trim();
    if (ref) {
      try {
        const refUrl = new URL(ref);
        if (refUrl.hostname !== window.location.hostname) {
          const normalized = classifySourceName(refUrl.hostname);
          window.sessionStorage.setItem(SESSION_SOURCE_KEY, normalized);
          return normalized;
        }
      } catch {
        // Ignore invalid referrer URL
      }
    }

    window.sessionStorage.setItem(SESSION_SOURCE_KEY, "Directo");
    return "Directo";
  } catch {
    return "Directo";
  }
}

function detectDeviceType(): "mobile" | "desktop" {
  if (typeof window === "undefined") return "mobile";
  if (window.innerWidth < 768) return "mobile";
  const ua = navigator.userAgent || "";
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return "mobile";
  return "desktop";
}

/**
 * Sends a lightweight, non-blocking analytics event to /api/analytics/track.
 * Never throws or interrupts user interaction.
 */
export function trackEvent(input: TrackEventInput): void {
  if (typeof window === "undefined") return;
  // Never track admin dashboard browsing
  if (window.location.pathname.startsWith("/admin")) return;

  const payload = JSON.stringify({
    eventType: input.eventType,
    sessionId: getOrCreateSessionId(),
    path: (input.path || window.location.pathname || "/").slice(0, 120),
    theme: (input.theme || "").slice(0, 32),
    label: (input.label || "").slice(0, 64),
    source: detectTrafficSource(),
    device: detectDeviceType(),
  });

  try {
    if (typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" });
      const sent = navigator.sendBeacon("/api/analytics/track", blob);
      if (sent) return;
    }

    void fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Analytics must never break UX
  }
}
