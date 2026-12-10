"use client";

import { useEffect, useRef } from "react";

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Polvo mágico: partículas cian que flotan hacia arriba por todo el fondo */
export function MagicDust() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || reducedMotion()) return;
    const ctx = canvas.getContext("2d")!;
    let w = 0, h = 0, raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    type P = { x: number; y: number; r: number; vy: number; vx: number; a: number; tw: number; hue: number };
    let ps: P[] = [];

    const spawn = (y?: number): P => ({
      x: Math.random() * w,
      y: y ?? Math.random() * h,
      r: Math.random() * 1.6 + 0.4,
      vy: -(Math.random() * 0.35 + 0.08),
      vx: (Math.random() - 0.5) * 0.15,
      a: Math.random() * 0.6 + 0.2,
      tw: Math.random() * Math.PI * 2,
      hue: 195 + Math.random() * 30,
    });

    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(70, (w * h) / 12000));
      ps = Array.from({ length: count }, () => spawn());
    };

    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of ps) {
        p.y += p.vy; p.x += p.vx; p.tw += 0.04;
        if (p.y < -10) Object.assign(p, spawn(h + 10));
        const alpha = p.a * (0.55 + 0.45 * Math.sin(p.tw));
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        g.addColorStop(0, `hsla(${p.hue}, 100%, 75%, ${alpha})`);
        g.addColorStop(1, `hsla(${p.hue}, 100%, 60%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 5, 0, Math.PI * 2); ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };

    const onVis = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(tick); };
    resize(); raf = requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVis);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); document.removeEventListener("visibilitychange", onVis); };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-0" />;
}

/** Lanza una ráfaga de chispas desde un punto de la pantalla */
export function sparkBurst(x: number, y: number, count = 14, spread = 70) {
  if (reducedMotion()) return;
  const layer = document.createElement("div");
  layer.className = "spark-layer";
  for (let i = 0; i < count; i++) {
    const s = document.createElement("span");
    const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const dist = spread * (0.5 + Math.random() * 0.8);
    s.className = "spark";
    s.style.left = `${x}px`;
    s.style.top = `${y}px`;
    s.style.setProperty("--dx", `${Math.cos(ang) * dist}px`);
    s.style.setProperty("--dy", `${Math.sin(ang) * dist}px`);
    s.style.setProperty("--s", `${0.5 + Math.random()}`);
    s.style.animationDelay = `${Math.random() * 60}ms`;
    layer.appendChild(s);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 900);
}

/** Destello de chispas al tocar cualquier botón principal (.btn-magic) */
export function SparkOnTap() {
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const el = (e.target as HTMLElement).closest(".btn-magic, .card-select");
      if (!el || (el as HTMLButtonElement).disabled) return;
      sparkBurst(e.clientX, e.clientY, el.classList.contains("btn-magic") ? 14 : 8, el.classList.contains("btn-magic") ? 70 : 40);
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, []);
  return null;
}

/** Explosión grande de chispas al montar (confirmación de cita) */
export function SpellCast() {
  useEffect(() => {
    const x = window.innerWidth / 2, y = window.innerHeight * 0.28;
    sparkBurst(x, y, 28, 160);
    const t = setTimeout(() => sparkBurst(x, y, 18, 110), 250);
    return () => clearTimeout(t);
  }, []);
  return null;
}
