"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { sound } from "@/lib/sound";

const RULES = [
  { k: "18+", t: "I am 18 or older." },
  { k: "AI", t: "I understand the suspect is played by an AI actor, not a real person." },
  { k: "CAM", t: "I allow camera and microphone access. The suspect can see and hear me during the interview." },
  { k: "FIC", t: "Everything in this game is fiction. No real people or real cases." },
];

export function ConsentGate({
  open,
  onClose,
  onAccept,
}: {
  open: boolean;
  onClose: () => void;
  onAccept: () => void;
}) {
  const [checked, setChecked] = useState<boolean[]>(RULES.map(() => false));
  const all = checked.every(Boolean);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 40, rotate: -2, opacity: 0 }}
            animate={{ y: 0, rotate: -0.6, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: "spring", stiffness: 160, damping: 18 }}
            className="paper relative w-full max-w-lg rounded-sm p-7 shadow-[0_30px_80px_rgba(0,0,0,0.8)]"
          >
            <div className="absolute -top-3 left-6 rotate-[-3deg] bg-blood px-3 py-1 font-display text-lg tracking-widest text-white shadow">
              WAIVER · FORM 18-B
            </div>
            <h2 className="mt-2 font-display text-4xl tracking-wide">Before you enter the room</h2>
            <p className="mt-1 font-type text-sm text-black/70">Sign each line, Detective.</p>

            <ul className="mt-5 space-y-3">
              {RULES.map((r, i) => (
                <li key={r.k}>
                  <button
                    type="button"
                    onClick={() => {
                      sound().click();
                      setChecked((c) => c.map((v, j) => (j === i ? !v : v)));
                    }}
                    className="group flex w-full items-start gap-3 text-left"
                  >
                    <span className="relative mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center border-2 border-black/70">
                      <AnimatePresence>
                        {checked[i] && (
                          <motion.svg
                            viewBox="0 0 24 24"
                            className="absolute h-7 w-7 text-blood"
                            initial={{ pathLength: 0, opacity: 0 }}
                            animate={{ pathLength: 1, opacity: 1 }}
                            exit={{ opacity: 0 }}
                          >
                            <motion.path
                              d="M3 13 L9 19 L21 4"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="3.2"
                              strokeLinecap="round"
                              initial={{ pathLength: 0 }}
                              animate={{ pathLength: 1 }}
                              transition={{ duration: 0.25 }}
                            />
                          </motion.svg>
                        )}
                      </AnimatePresence>
                    </span>
                    <span className="font-type text-[15px] leading-snug">
                      <b className="mr-1 font-mono text-xs text-black/50">[{r.k}]</b>
                      {r.t}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <p className="mt-5 font-mono text-[11px] leading-relaxed text-black/55">
              Live interviews run on the Nuance Labs Nuplex beta. Not available in every US state. Sessions may be
              recorded by the provider for safety. The interview transcript is kept to improve the game.
            </p>

            <div className="mt-6 flex items-center justify-between gap-3">
              <button onClick={onClose} className="font-type text-sm underline underline-offset-4 opacity-70 hover:opacity-100">
                Not tonight
              </button>
              <motion.button
                whileHover={all ? { scale: 1.04 } : {}}
                whileTap={all ? { scale: 0.97 } : {}}
                disabled={!all}
                onClick={onAccept}
                className="bg-black px-6 py-3 font-display text-2xl tracking-widest text-lamp transition disabled:cursor-not-allowed disabled:opacity-30"
              >
                Open the case →
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
