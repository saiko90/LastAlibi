"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Dust, Lamp } from "@/components/atmosphere";
import { silverRidge as c, type Verdict } from "@/lib/cases/silver-ridge";
import { loadGame, setLastVerdict, type GameRecord } from "@/lib/game-store";
import { useSoundScene } from "@/components/sound-toggle";
import { sound } from "@/lib/sound";

const TONE: Record<Verdict["tone"], { text: string; border: string; glow: string }> = {
  gold: { text: "text-gold", border: "border-gold", glow: "rgba(212,172,82,0.5)" },
  green: { text: "text-mint", border: "border-mint", glow: "rgba(125,226,196,0.4)" },
  red: { text: "text-blood", border: "border-blood", glow: "rgba(215,54,42,0.55)" },
  gray: { text: "text-zinc-400", border: "border-zinc-400", glow: "rgba(160,160,160,0.3)" },
};

export default function VerdictPage() {
  const [game, setGame] = useState<GameRecord | null>(null);
  const [choice, setChoice] = useState<Verdict | null>(null);
  const [copied, setCopied] = useState(false);
  useSoundScene("verdict");

  useEffect(() => {
    setGame(loadGame(c.id));
  }, []);

  const confessions = game?.confessions.length ?? 0;
  const clueBonus = game && game.clues.length > 0 ? 200 : 0;
  const timeBonus = game?.secondsLeft ?? 0;
  const total = choice ? choice.points + confessions * 100 + clueBonus + timeBonus : 0;

  const share = () => {
    if (!choice) return;
    const squares = c.confessions.map((cf) => (game?.confessions.includes(cf.code) ? "🟥" : "⬛")).join("");
    const text = `LAST ALIBI · Case #${c.number}\n${choice.stamp} ${choice.tone === "gold" ? "🏆" : choice.tone === "red" ? "⚖️❌" : "🔍"}\nLies cracked ${squares}\nScore ${total}\nCan you crack him?`;
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="concrete absolute inset-0" />
      <Lamp />
      <Dust density={40} />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,0.9)_100%)]" />

      <div className="relative z-10 mx-auto max-w-4xl px-5 pb-24 pt-[16vh]">
        <p className="font-mono text-xs uppercase tracking-[0.35em] text-lamp">Case #{c.number} · Decision</p>
        <h1 className="mt-2 font-display text-6xl leading-none tracking-wide text-white sm:text-7xl">
          {choice ? "The verdict" : "What do you charge her with?"}
        </h1>

        {game && (
          <p className="mt-3 font-mono text-xs text-zinc-500">
            {game.evidenceShown.length}/5 evidence shown · {confessions}/4 lies cracked · {game.clues.length} lead
            {game.clues.length === 1 ? "" : "s"}
          </p>
        )}

        <AnimatePresence mode="wait">
          {!choice ? (
            <motion.div key="choose" exit={{ opacity: 0, y: -20 }} className="mt-8 grid gap-3 sm:grid-cols-2">
              {c.verdicts.map((v, i) => (
                <motion.button
                  key={v.id}
                  initial={{ opacity: 0, y: 30, rotate: i % 2 ? 1.5 : -1.5 }}
                  animate={{ opacity: 1, y: 0, rotate: i % 2 ? 0.6 : -0.6 }}
                  transition={{ delay: 0.15 + i * 0.1 }}
                  whileHover={{ y: -6, rotate: 0, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setChoice(v);
                    sound().stamp(0.3);
                    setLastVerdict(v.id);
                  }}
                  className="paper group p-5 text-left shadow-[0_20px_40px_rgba(0,0,0,0.6)]"
                >
                  <p className="font-mono text-[10px] tracking-widest text-black/50">FORM 7 · CHARGE</p>
                  <p className="mt-1 font-display text-2xl leading-tight tracking-wide">{v.label}</p>
                  <p className="mt-2 font-type text-sm text-black/70">{v.sub}</p>
                  <p className="mt-3 font-display text-lg tracking-widest text-blood opacity-0 transition group-hover:opacity-100">
                    SIGN IT →
                  </p>
                </motion.button>
              ))}
            </motion.div>
          ) : (
            <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-10">
              <div className="relative flex justify-center pb-14 pt-8">
                <motion.div
                  initial={{ scale: 4, opacity: 0, rotate: -40 }}
                  animate={{ scale: 1, opacity: 1, rotate: -8 }}
                  transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.2 }}
                  className={`border-[6px] px-8 py-3 font-display text-6xl tracking-[0.2em] sm:text-8xl ${TONE[choice.tone].text} ${TONE[choice.tone].border}`}
                  style={{ boxShadow: `0 0 80px ${TONE[choice.tone].glow}`, textShadow: `0 0 30px ${TONE[choice.tone].glow}` }}
                >
                  {choice.stamp}
                </motion.div>
              </div>

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9 }}
                className="mx-auto max-w-2xl text-center font-type text-xl text-zinc-200"
              >
                {choice.reveal}
              </motion.p>

              {/* Score */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.3 }}
                className="mx-auto mt-10 grid max-w-2xl grid-cols-2 gap-px bg-white/10 sm:grid-cols-4"
              >
                {[
                  { k: "Verdict", v: choice.points },
                  { k: "Lies cracked", v: confessions * 100 },
                  { k: "Lead found", v: clueBonus },
                  { k: "Time left", v: timeBonus },
                ].map((s) => (
                  <div key={s.k} className="bg-black/70 p-4 text-center">
                    <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500">{s.k}</p>
                    <p className="mt-1 font-mono text-2xl text-white">+{s.v}</p>
                  </div>
                ))}
              </motion.div>
              <motion.p
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 1.6, type: "spring" }}
                className="mt-6 text-center font-display text-7xl tracking-wide text-lamp text-glow-amber"
              >
                {total}
              </motion.p>

              {/* The truth */}
              <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2 }} className="mt-14">
                <p className="text-center font-mono text-xs uppercase tracking-[0.35em] text-zinc-500">What really happened</p>
                <ol className="relative mx-auto mt-6 max-w-2xl border-l border-lamp/30 pl-6">
                  {c.truth.map((t, i) => (
                    <motion.li
                      key={t.time}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 2.2 + i * 0.25 }}
                      className="relative mb-5"
                    >
                      <span className="absolute -left-[31px] top-1.5 h-2.5 w-2.5 rounded-full bg-lamp shadow-[0_0_12px_rgba(255,207,122,0.8)]" />
                      <p className="font-mono text-xs text-lamp">{t.time}</p>
                      <p className="font-type text-[15px] text-zinc-200">{t.text}</p>
                    </motion.li>
                  ))}
                </ol>
              </motion.section>

              {game?.transcript && game.transcript.length > 0 && (
                <details className="mx-auto mt-12 max-w-2xl border border-white/10 bg-black/50 p-4">
                  <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.3em] text-zinc-400 hover:text-lamp">
                    Interview transcript ({game.transcript.length} lines)
                  </summary>
                  <div className="mt-4 max-h-[50vh] space-y-2 overflow-y-auto pr-2">
                    {game.transcript.map((l, i) => (
                      <p key={i} className="font-type text-[14px] leading-snug">
                        <span className={`mr-2 font-mono text-[10px] tracking-widest ${l.who === "suspect" ? "text-blood" : l.who === "detective" ? "text-mint" : "text-zinc-500"}`}>
                          {l.who === "suspect" ? "VERA" : l.who === "detective" ? "YOU" : "·"}
                        </span>
                        <span className={l.who === "system" ? "text-zinc-500" : "text-zinc-200"}>{l.text}</span>
                      </p>
                    ))}
                  </div>
                  <button
                    onClick={() =>
                      navigator.clipboard?.writeText(
                        game.transcript!.map((l) => `${l.who === "suspect" ? "VERA" : l.who === "detective" ? "DETECTIVE" : "·"}: ${l.text}`).join("\n"),
                      )
                    }
                    className="mt-4 border border-white/20 px-3 py-1.5 font-mono text-[10px] tracking-widest text-zinc-300 hover:border-lamp hover:text-lamp"
                  >
                    COPY TRANSCRIPT
                  </button>
                </details>
              )}

              <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                <button onClick={share} className="bg-lamp px-6 py-3 font-display text-xl tracking-widest text-black">
                  {copied ? "COPIED ✓" : "SHARE YOUR RESULT"}
                </button>
                <Link
                  href={`/case/${c.id}`}
                  className="border border-white/30 px-6 py-3 font-display text-xl tracking-widest text-white hover:border-lamp hover:text-lamp"
                >
                  REPLAY THE CASE
                </Link>
                <Link href="/" className="px-4 py-3 font-mono text-xs uppercase tracking-[0.3em] text-zinc-500 hover:text-white">
                  Precinct
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
