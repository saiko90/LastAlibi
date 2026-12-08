"use client";

import { useEffect, useRef } from "react";
import { sound } from "@/lib/sound";

/** A hanging interrogation lamp with a warm light cone. */
export function Lamp({ className = "" }: { className?: string }) {
  // crackle in sync with the CSS .flicker cycle (6 s: dips at 42% and 78-80%)
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const cycle = () => {
      timers.push(setTimeout(() => sound().flicker(0.45), 2520));
      timers.push(setTimeout(() => sound().flicker(0.6), 4680));
    };
    cycle();
    const iv = setInterval(cycle, 6000);
    return () => {
      clearInterval(iv);
      timers.forEach(clearTimeout);
    };
  }, []);
  return (
    <div className={`pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 ${className}`}>
      <div className="swing flex flex-col items-center">
        <div className="h-[9vh] w-px bg-gradient-to-b from-black via-zinc-700 to-zinc-500" />
        <svg width="150" height="62" viewBox="0 0 150 62" className="-mt-px drop-shadow-[0_6px_20px_rgba(0,0,0,0.8)]">
          <defs>
            <linearGradient id="shade" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#2b2f33" />
              <stop offset="1" stopColor="#0d0f11" />
            </linearGradient>
            <radialGradient id="bulb" cx="0.5" cy="0.2" r="0.8">
              <stop offset="0" stopColor="#fffbe8" />
              <stop offset="0.5" stopColor="#ffd88f" />
              <stop offset="1" stopColor="#ff9a2a" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="68" y="0" width="14" height="10" rx="2" fill="#1a1d20" />
          <path d="M40 10 H110 L148 54 Q75 64 2 54 Z" fill="url(#shade)" stroke="#3b4046" strokeWidth="1" />
          <ellipse cx="75" cy="55" rx="70" ry="6" fill="#090a0b" />
          <ellipse className="flicker" cx="75" cy="56" rx="26" ry="8" fill="url(#bulb)" />
        </svg>
        <div
          className="flicker -mt-3 h-[70vh] w-[90vw] max-w-[1100px]"
          style={{
            background:
              "conic-gradient(from 180deg at 50% 0%, transparent 152deg, rgba(255,207,122,0.13) 168deg, rgba(255,214,140,0.2) 180deg, rgba(255,207,122,0.13) 192deg, transparent 208deg)",
            filter: "blur(6px)",
            maskImage: "linear-gradient(to bottom, black 0%, black 55%, transparent 100%)",
            WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 55%, transparent 100%)",
          }}
        />
      </div>
    </div>
  );
}

/** Dust motes drifting through the lamp light. */
export function Dust({ density = 70 }: { density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const motes = Array.from({ length: density }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.6 + 0.3,
      vx: (Math.random() - 0.5) * 0.00012,
      vy: -Math.random() * 0.00016 - 0.00003,
      a: Math.random() * 0.5 + 0.15,
      p: Math.random() * Math.PI * 2,
    }));

    const tick = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.x += m.vx + Math.sin(t / 3000 + m.p) * 0.00006;
        m.y += m.vy;
        if (m.y < -0.02) {
          m.y = 1.02;
          m.x = Math.random();
        }
        // brighter near the light cone in the center
        const centerBoost = 1 - Math.min(1, Math.abs(m.x - 0.5) * 2.4);
        const alpha = m.a * (0.25 + centerBoost * 0.9) * (0.6 + 0.4 * Math.sin(t / 900 + m.p));
        ctx.beginPath();
        ctx.fillStyle = `rgba(255, 220, 160, ${alpha})`;
        ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [density]);

  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" />;
}

/** Faint rain streaks on a window in the dark. */
export function Rain() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.12]">
      {Array.from({ length: 60 }).map((_, i) => (
        <span
          key={i}
          className="absolute top-[-20%] block w-px bg-gradient-to-b from-transparent via-sky-100 to-transparent"
          style={{
            left: `${(i * 37) % 100}%`,
            height: `${10 + ((i * 13) % 18)}vh`,
            animation: `rainfall ${0.7 + ((i * 7) % 10) / 10}s linear ${(i % 10) / 10}s infinite`,
          }}
        />
      ))}
      <style>{`@keyframes rainfall { to { transform: translateY(140vh); } }`}</style>
    </div>
  );
}
