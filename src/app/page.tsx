"use client";

import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dust, Lamp, Rain } from "@/components/atmosphere";
import { ConsentGate } from "@/components/consent-gate";
import { getTestFlags, hasConsent, setConsent } from "@/lib/game-store";
import { silverRidge } from "@/lib/cases/silver-ridge";
import { useSoundScene } from "@/components/sound-toggle";
import { sound } from "@/lib/sound";
import { useEffect } from "react";

const TITLE = "LAST ALIBI".split("");

const STEPS = [
  { n: "01", t: "Read the file", d: "Facts, a victim, a suspect. Five pieces of evidence on your side of the table." },
  { n: "02", t: "Face her. Live.", d: "Talk out loud. She sees you, hears you, lies to you — and cracks only under proof." },
  { n: "03", t: "Name the truth", d: "Charge her, or don't. One verdict is right. One sends an innocent woman to prison." },
];

export default function Home() {
  const router = useRouter();
  const [gate, setGate] = useState(false);
  useSoundScene("street");
  useEffect(() => {
    getTestFlags();
  }, []);

  // neon title crackle, in sync with .neon-flicker (5 s: dips at 20%, 24%, 55%)
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const cycle = () => {
      timers.push(setTimeout(() => sound().flicker(1), 1000));
      timers.push(setTimeout(() => sound().flicker(0.7), 1200));
      timers.push(setTimeout(() => sound().flicker(0.9), 2750));
    };
    cycle();
    const iv = setInterval(cycle, 5000);
    return () => {
      clearInterval(iv);
      timers.forEach(clearTimeout);
    };
  }, []);

  const enter = () => {
    if (hasConsent()) router.push(`/case/${silverRidge.id}`);
    else setGate(true);
  };

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="concrete absolute inset-0" />
      <Rain />
      <Lamp />
      <Dust />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,0.85)_100%)]" />

      <section className="relative z-10 flex min-h-screen flex-col items-center justify-center px-6 pt-24 text-center">
        <motion.p
          initial={{ opacity: 0, letterSpacing: "1em" }}
          animate={{ opacity: 0.7, letterSpacing: "0.45em" }}
          transition={{ duration: 1.6, delay: 0.2 }}
          className="font-mono text-[11px] uppercase text-lamp"
        >
          Interrogation Room · B · Live
        </motion.p>

        <h1 className="neon neon-flicker mt-4 flex font-display text-[22vw] leading-[0.85] sm:text-[15vw] lg:text-[11rem]">
          {TITLE.map((c, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, y: 30, filter: "blur(12px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ delay: 0.5 + i * 0.07, duration: 0.6 }}
              className={c === " " ? "w-[0.3em]" : ""}
            >
              {c}
            </motion.span>
          ))}
        </h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.4, duration: 1 }}
          className="mt-4 max-w-xl font-type text-lg text-zinc-300 sm:text-xl"
        >
          You read her face. <span className="text-lamp">She&apos;s reading yours.</span>
        </motion.p>

        {/* Case folder */}
        <motion.button
          onClick={() => {
            sound().paper();
            enter();
          }}
          initial={{ opacity: 0, y: 60, rotate: -6 }}
          animate={{ opacity: 1, y: 0, rotate: -2.5 }}
          transition={{ delay: 1.8, type: "spring", stiffness: 90, damping: 14 }}
          whileHover={{ rotate: 0, scale: 1.04, y: -6 }}
          whileTap={{ scale: 0.98 }}
          className="group folder relative mt-14 w-[min(92vw,460px)] rounded-sm p-6 text-left shadow-[0_40px_80px_-10px_rgba(0,0,0,0.9)]"
        >
          <div className="absolute -top-5 left-0 h-6 w-40 rounded-t-md bg-[#b88d47]" />
          <div className="flex items-start justify-between">
            <div>
              <p className="font-mono text-xs tracking-widest opacity-70">CASE FILE #{silverRidge.number}</p>
              <p className="mt-1 font-display text-4xl leading-none tracking-wide">{silverRidge.title}</p>
              <p className="mt-2 font-type text-sm opacity-80">{silverRidge.location}</p>
            </div>
            <span className="rotate-12 border-[3px] border-blood px-2 py-0.5 font-display text-xl tracking-widest text-blood opacity-85">
              OPEN
            </span>
          </div>
          <p className="mt-5 font-type text-[15px] leading-snug">{silverRidge.tagline}</p>
          <div className="mt-6 flex items-center justify-between border-t border-black/20 pt-4">
            <span className="font-mono text-xs opacity-70">~8 MIN · LIVE AI SUSPECT · ENGLISH</span>
            <span className="font-display text-2xl tracking-widest transition group-hover:translate-x-1">ENTER →</span>
          </div>
        </motion.button>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.6 }}
          className="mt-24 grid w-full max-w-5xl gap-4 pb-20 sm:grid-cols-3"
        >
          {STEPS.map((s, i) => (
            <motion.div
              key={s.n}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.12 }}
              className="border border-white/10 bg-black/40 p-5 text-left backdrop-blur-sm"
            >
              <p className="font-mono text-xs text-amber">{s.n}</p>
              <p className="mt-1 font-display text-3xl tracking-wide">{s.t}</p>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{s.d}</p>
            </motion.div>
          ))}
        </motion.div>

        <p className="pb-8 font-mono text-[10px] uppercase tracking-[0.3em] text-zinc-600">
          18+ · Fiction · The suspect is an AI actor
        </p>
      </section>

      <ConsentGate
        open={gate}
        onClose={() => setGate(false)}
        onAccept={() => {
          setConsent();
          router.push(`/case/${silverRidge.id}`);
        }}
      />
    </main>
  );
}
