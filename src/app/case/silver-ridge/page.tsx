"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Dust, Lamp } from "@/components/atmosphere";
import { EvidenceArt } from "@/components/evidence-art";
import { Silhouette } from "@/components/portraits";
import { Typewriter } from "@/components/typewriter";
import { silverRidge as c } from "@/lib/cases/silver-ridge";
import { getTestFlags, hasConsent } from "@/lib/game-store";
import { useSoundScene } from "@/components/sound-toggle";
import { sound } from "@/lib/sound";

export default function Briefing() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useSoundScene("briefing");
  useEffect(() => {
    if (!hasConsent()) router.replace("/");
    getTestFlags();
    sound().paper();
    const t = setTimeout(() => sound().stamp(), 1500);
    return () => clearTimeout(t);
  }, [router]);

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_30%,#3b2a1a_0%,#1a120b_55%,#070504_100%)]" />
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "repeating-linear-gradient(95deg, rgba(0,0,0,0.25) 0 2px, transparent 2px 14px), repeating-linear-gradient(92deg, rgba(255,255,255,0.03) 0 1px, transparent 1px 33px)",
        }}
      />
      <Lamp className="opacity-80" />
      <Dust density={40} />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.9)_100%)]" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-24 pt-[14vh]">
        <Link href="/" className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-500 hover:text-lamp">
          ← Precinct
        </Link>

        {/* Open folder */}
        <motion.div
          initial={{ rotateX: 60, y: 120, opacity: 0 }}
          animate={{ rotateX: 0, y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 60, damping: 14 }}
          style={{ transformPerspective: 1400 }}
          className="mt-6 grid gap-0 shadow-[0_60px_120px_rgba(0,0,0,0.9)] md:grid-cols-2"
        >
          {/* Left page */}
          <div className="folder relative p-6 sm:p-8">
            <p className="font-mono text-xs tracking-widest opacity-70">
              CASE #{c.number} · {c.location.toUpperCase()}
            </p>
            <h1 className="mt-1 font-display text-5xl leading-none tracking-wide sm:text-6xl">{c.title}</h1>

            <div className="mt-6 grid grid-cols-2 gap-5">
              {[
                { label: "VICTIM", who: c.victim, v: "old" as const, rot: -3, tag: "DECEASED" },
                { label: "SUSPECT", who: c.suspect, v: "woman" as const, rot: 2.5, tag: "IN CUSTODY" },
              ].map((p, i) => (
                <motion.div
                  key={p.label}
                  initial={{ opacity: 0, y: -30, rotate: p.rot * 3 }}
                  animate={{ opacity: 1, y: 0, rotate: p.rot }}
                  transition={{ delay: 0.6 + i * 0.25, type: "spring", stiffness: 120 }}
                  className="bg-white p-2 pb-3 shadow-[0_12px_24px_rgba(0,0,0,0.5)]"
                >
                  <div className="relative">
                    <Silhouette variant={p.v} className="w-full" />
                    <span className="absolute bottom-1 left-1 bg-black/70 px-1 font-mono text-[9px] text-white">{p.tag}</span>
                  </div>
                  <p className="mt-2 font-mono text-[10px] text-zinc-500">{p.label}</p>
                  <p className="font-display text-2xl leading-none text-zinc-900">
                    {p.who.name}, {p.who.age}
                  </p>
                  <p className="mt-1 font-type text-[11px] leading-tight text-zinc-700">{p.who.detail}</p>
                </motion.div>
              ))}
            </div>

            <motion.span
              initial={{ scale: 3, opacity: 0, rotate: -30 }}
              animate={{ scale: 1, opacity: 0.85, rotate: -14 }}
              transition={{ delay: 1.4, type: "spring", stiffness: 300, damping: 15 }}
              className="absolute bottom-6 right-6 border-[3px] border-blood px-3 py-1 font-display text-2xl tracking-widest text-blood"
            >
              HOMICIDE?
            </motion.span>
          </div>

          {/* Right page */}
          <div className="paper relative p-6 sm:p-8">
            <div className="absolute left-0 top-0 h-full w-3 bg-gradient-to-r from-black/25 to-transparent" />
            <p className="font-mono text-xs tracking-widest text-black/50">BRIEFING · READ BEFORE ENTRY</p>
            <ul className="mt-4 space-y-3 font-type text-[15px] leading-snug">
              {c.facts.map((f, i) => (
                <li key={f} className="flex gap-3">
                  <span className="font-mono text-xs text-blood">{String(i + 1).padStart(2, "0")}</span>
                  <Typewriter sfx text={f} delay={900 + i * 900} speed={16} onDone={i === c.facts.length - 1 ? () => setReady(true) : undefined} />
                </li>
              ))}
            </ul>

            <div className="mt-6 border-t border-dashed border-black/30 pt-4">
              <p className="font-mono text-xs tracking-widest text-black/50">YOUR EVIDENCE · {c.evidence.length} ITEMS</p>
              <div className="mt-3 grid grid-cols-5 items-end gap-2">
                {c.evidence.map((ev, i) => (
                  <motion.div
                    key={ev.id}
                    initial={{ opacity: 0, y: 20, rotate: 0 }}
                    animate={{ opacity: 1, y: 0, rotate: (i % 2 ? 1 : -1) * (2 + i) }}
                    transition={{ delay: 1.2 + i * 0.12 }}
                    whileHover={{ y: -8, rotate: 0, scale: 1.08 }}
                    title={ev.title}
                  >
                    <EvidenceArt ev={ev} />
                    <p className="mt-1 text-center font-mono text-[9px] text-black/60">{ev.code}</p>
                  </motion.div>
                ))}
              </div>
            </div>

            <p className="mt-6 font-type text-[13px] leading-snug text-black/70">
              Speak out loud, in English. She can see and hear you. Slide evidence across the table to corner her.
              You have <b>8 minutes</b> before her lawyer arrives.
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: ready ? 1 : 0.35, y: 0 }}
          className="mt-10 flex flex-col items-center gap-3"
        >
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              sound().stamp();
              router.push(`/case/${c.id}/interrogation`);
            }}
            className={`relative bg-blood px-10 py-4 font-display text-3xl tracking-[0.2em] text-white shadow-[0_0_60px_rgba(215,54,42,0.45)] ${ready ? "alarm" : ""}`}
          >
            BRING IN THE SUSPECT
          </motion.button>
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-zinc-500">Camera + microphone required</p>
        </motion.div>
      </div>
    </main>
  );
}
