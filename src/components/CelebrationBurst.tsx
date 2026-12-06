"use client";

import { useEffect, useRef } from "react";
import type { ThemeId } from "@/types/gift";

interface CelebrationBurstProps {
  /** Increment this counter (> 0) to trigger a new physics particle celebration */
  triggerKey: number;
  theme: ThemeId;
  /** "burst" explodes upward like a fountain; "shower" rains confetti across the screen */
  mode?: "burst" | "shower";
  /** Use absolute positioning inside a card/mockup instead of fixed viewport overlay */
  contained?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  size: number;
  rotation: number;
  vRot: number;
  alpha: number;
  decay: number;
  kind: "confetti" | "emoji";
  color: string;
  emoji: string;
}

const THEME_PALETTES: Record<ThemeId, { colors: string[]; emojis: string[] }> =
  {
    hotwheels: {
      colors: ["#fb923c", "#facc15", "#38bdf8", "#ef4444", "#ffffff"],
      emojis: ["🏎️", "🔥", "⚡", "🏆", "✨", "💛"],
    },
    flores: {
      colors: ["#fde047", "#f59e0b", "#fbbf24", "#fef08a", "#ffffff"],
      emojis: ["🌻", "✨", "💛", "🌼", "☀️", "💖"],
    },
    aniversario: {
      colors: ["#fb7185", "#f43f5e", "#fda4af", "#fbbf24", "#ffffff"],
      emojis: ["❤️", "💖", "✨", "🌹", "💕", "💫"],
    },
    navidad: {
      colors: ["#ef4444", "#22c55e", "#facc15", "#fde68a", "#ffffff"],
      emojis: ["🎄", "❄️", "🎁", "✨", "⭐", "🎅"],
    },
  };

export default function CelebrationBurst({
  triggerKey,
  theme,
  mode = "burst",
  contained = false,
}: CelebrationBurstProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (triggerKey <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const parent = canvas.parentElement;
    const width = contained ? parent?.clientWidth || 360 : window.innerWidth;
    const height = contained ? parent?.clientHeight || 320 : window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const palette = THEME_PALETTES[theme];
    const particles: Particle[] = [];
    const total = mode === "shower" ? 56 : 44;

    for (let i = 0; i < total; i++) {
      const isEmoji = i % 3 === 0;
      const color = palette.colors[i % palette.colors.length];
      const emoji = palette.emojis[i % palette.emojis.length];

      if (mode === "shower") {
        particles.push({
          x: Math.random() * width,
          y: -15 - Math.random() * height * 0.25,
          vx: (Math.random() - 0.5) * 3.2,
          vy: 2.2 + Math.random() * 4.2,
          gravity: 0.065,
          drag: 0.992,
          size: isEmoji ? 17 + Math.random() * 8 : 6 + Math.random() * 5,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.16,
          alpha: 1,
          decay: 0.0055 + Math.random() * 0.004,
          kind: isEmoji ? "emoji" : "confetti",
          color,
          emoji,
        });
      } else {
        // Fountain burst from center/lower-center
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.15;
        const speed = 5.2 + Math.random() * 7.8;
        particles.push({
          x: width * 0.5 + (Math.random() - 0.5) * 36,
          y: height * 0.62 + (Math.random() - 0.5) * 20,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.5,
          gravity: 0.2,
          drag: 0.975,
          size: isEmoji ? 18 + Math.random() * 8 : 6 + Math.random() * 5,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
          alpha: 1,
          decay: 0.009 + Math.random() * 0.006,
          kind: isEmoji ? "emoji" : "confetti",
          color,
          emoji,
        });
      }
    }

    let rafId = 0;

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      let alive = 0;

      for (const p of particles) {
        if (p.alpha <= 0.01) continue;
        alive += 1;

        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vRot;
        p.alpha = Math.max(0, p.alpha - p.decay);

        ctx.save();
        ctx.globalAlpha = Math.min(1, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        if (p.kind === "emoji") {
          ctx.font = `${Math.round(p.size)}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(p.emoji, 0, 0);
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
        }

        ctx.restore();
      }

      if (alive > 0) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [triggerKey, theme, mode, contained]);

  if (triggerKey <= 0) return null;

  return (
    <canvas
      ref={canvasRef}
      className={`${
        contained ? "absolute" : "fixed"
      } inset-0 w-full h-full pointer-events-none z-50`}
    />
  );
}
