"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Dust, Lamp } from "@/components/atmosphere";
import { EvidenceArt } from "@/components/evidence-art";
import { Silhouette } from "@/components/portraits";
import { silverRidge as c, type Evidence } from "@/lib/cases/silver-ridge";
import { getTestFlags, hasConsent, saveGame, type TestFlags } from "@/lib/game-store";
import { useInterrogation, type Phase } from "@/lib/use-interrogation";
import { SoundToggle, useSoundScene } from "@/components/sound-toggle";
import { sound } from "@/lib/sound";

const CLUE_LABELS: Record<string, string> = {
  white_van: "White van on the road, lights off",
  sandra_money: "Sandra handled Henry's bank papers",
};

export default function Interrogation() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const selfRef = useRef<HTMLVideoElement>(null);

  // test options: ?rehearsal=1 (free, no API) and ?minutes=3 (short live test)
  const [flags, setFlags] = useState<TestFlags | null>(null);
  const duration = (flags?.minutes ?? c.durationSeconds / 60) * 60;

  const room = useInterrogation({
    caseId: c.id,
    maxSeconds: duration,
    videoRef,
    audioRef,
    selfRef,
    enabled: flags !== null && !flags.rehearsal,
  });

  const [shown, setShown] = useState<string[]>([]);
  const [selected, setSelected] = useState<Evidence | null>(null);
  const [flying, setFlying] = useState<string | null>(null);
  const [notebook, setNotebook] = useState(false);
  // one piece of evidence at a time: wait for her answer
  const [cooling, setCooling] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(duration);

  useEffect(() => {
    const f = getTestFlags();
    setFlags(f);
    if (f.minutes) setSecondsLeft(f.minutes * 60);
  }, []);
  const startedAt = useRef(0);
  useSoundScene("room");

  useEffect(() => {
    if (!hasConsent()) router.replace("/");
    startedAt.current = Date.now();
  }, [router]);

  // Countdown once the suspect is in the room (or in rehearsal mode).
  const running = room.phase === "live" || room.phase === "offline";
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [running]);

  // last 10 seconds: clock ticks
  useEffect(() => {
    if (running && secondsLeft > 0 && secondsLeft <= 10) sound().tick();
  }, [secondsLeft, running]);

  const confessions = useMemo(
    () => room.events.filter((e) => e.kind === "confession").map((e) => e.code),
    [room.events],
  );
  const clues = useMemo(() => room.events.filter((e) => e.kind === "clue").map((e) => e.code), [room.events]);

  useEffect(() => {
    if (confessions.length) sound().stamp();
  }, [confessions.length]);
  useEffect(() => {
    if (clues.length) sound().paper();
  }, [clues.length]);

  const goVerdict = () => {
    const t = room.getTranscript();
    if (t.lines.length) {
      void fetch("/api/transcript", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId: c.id, lines: t.lines, eventTypes: t.eventTypes, confessions, clues, evidenceShown: shown }),
        keepalive: true,
      }).catch(() => {});
    }
    saveGame({
      transcript: t.lines,
      caseId: c.id,
      startedAt: startedAt.current,
      endedAt: Date.now(),
      evidenceShown: shown,
      confessions,
      clues,
      secondsLeft,
    });
    router.push(`/case/${c.id}/verdict`);
  };

  // Time's up → lawyer arrives → verdict.
  const finishing = useRef(false);
  useEffect(() => {
    if (secondsLeft === 0 && !finishing.current) {
      finishing.current = true;
      void room.finish().then(goVerdict);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  const slide = async (ev: Evidence) => {
    setSelected(null);
    sound().slide();
    setCooling(true);
    setTimeout(() => setCooling(false), 7000);
    setFlying(ev.id);
    setTimeout(() => setFlying(null), 1100);
    if (!shown.includes(ev.id)) setShown((s) => [...s, ev.id]);
    await room.presentEvidence(ev.inject, `${ev.code} ${ev.title}`);
  };

  const stress = Math.min(100, 18 + confessions.length * 18 + shown.length * 6 + (room.avatarSpeaking ? 4 : 0));

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-ink select-none">
      {/* Room */}
      <div className="concrete absolute inset-0" />
      <OneWayMirror />
      <Lamp className={room.avatarSpeaking ? "brightness-125" : ""} />
      <Dust density={60} />

      {/* Suspect */}
      <SuspectStage phase={room.phase} speaking={room.avatarSpeaking} videoRef={videoRef} queue={room.queue} />
      <audio ref={audioRef} autoPlay />

      {/* Table */}
      <Table>
        <div className="relative mx-auto flex h-full max-w-5xl items-end justify-center gap-[2vw] px-2 pb-[11vh] sm:gap-[2.5vw] sm:px-4 sm:pb-[3vh]">
          <AnimatePresence>
            {(cooling || (room.phase === "live" && room.avatarSpeaking)) && (
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.3em] text-lamp/80"
              >
                Let her answer…
              </motion.p>
            )}
          </AnimatePresence>
          {c.evidence.map((ev, i) => (
            <EvidenceOnTable
              key={ev.id}
              ev={ev}
              index={i}
              shown={shown.includes(ev.id)}
              flying={flying === ev.id}
              active={selected?.id === ev.id}
              locked={cooling || (room.phase === "live" && room.avatarSpeaking)}
              onPick={() => {
                sound().paper();
                setSelected(selected?.id === ev.id ? null : ev);
              }}
            />
          ))}
        </div>
      </Table>

      {/* Vignette over everything */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_70%_at_50%_40%,transparent_40%,rgba(0,0,0,0.88)_100%)]" />

      <Hud
        phase={room.phase}
        secondsLeft={secondsLeft}
        stress={stress}
        speaking={room.avatarSpeaking}
      />

      <CaseBoard confessions={confessions} clues={clues} notes={room.events.filter((e) => e.kind === "note")} />

      <SelfCam selfRef={selfRef} speaking={room.userSpeaking} muted={room.micMuted} silent={room.micSilent} />

      {/* Prompt card for the selected evidence */}
      <AnimatePresence>
        {selected && (
          <motion.div
            key={selected.id}
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20 }}
            className="absolute bottom-[34vh] left-1/2 z-40 w-[min(92vw,540px)] -translate-x-1/2 border border-lamp/30 bg-black/85 p-5 shadow-[0_0_60px_rgba(245,165,36,0.15)] backdrop-blur-md"
          >
            <p className="font-mono text-[11px] tracking-widest text-amber">
              {selected.code} · {selected.title.toUpperCase()}
            </p>
            <p className="mt-1 font-mono text-[11px] text-zinc-500">{selected.subtitle}</p>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.3em] text-zinc-500">Say it</p>
            <p className="mt-1 font-type text-lg leading-snug text-white">“{selected.line}”</p>
            <p className="mt-1 text-sm italic text-zinc-500">{selected.lineFr}</p>
            <div className="mt-4 flex items-center justify-between gap-3">
              <button onClick={() => setSelected(null)} className="font-mono text-xs text-zinc-500 hover:text-white">
                Keep it
              </button>
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                disabled={cooling || (room.phase === "live" && room.avatarSpeaking)}
                onClick={() => slide(selected)}
                className="bg-lamp px-5 py-2 font-display text-xl tracking-widest text-black disabled:opacity-40"
              >
                SLIDE IT ACROSS →
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notebook */}
      <Notebook open={notebook} onToggle={() => setNotebook((o) => !o)} onAsk={room.ask} live={room.phase === "live"} />

      {/* Controls */}
      <div className="absolute inset-x-3 bottom-3 z-40 flex items-center justify-end gap-2 sm:inset-x-auto sm:bottom-4 sm:right-4">
        <SoundToggle />
        {room.phase === "live" && (
          <button
            onClick={room.toggleMic}
            className={`border px-3 py-2 font-mono text-xs tracking-widest ${room.micMuted ? "border-blood text-blood" : "border-white/20 text-zinc-300 hover:border-white/50"}`}
          >
            {room.micMuted ? "MIC OFF" : "MIC ON"}
          </button>
        )}
        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          onClick={async () => {
            finishing.current = true;
            await room.finish();
            goVerdict();
          }}
          className="border border-blood/60 bg-blood/90 px-3 py-2 font-display text-base tracking-widest text-white sm:px-4 sm:text-lg"
        >
          {room.phase === "ending" ? "LAWYER ARRIVING…" : "CALL IT → VERDICT"}
        </motion.button>
      </div>

      {/* Start / status overlay */}
      <StartOverlay
        phase={room.phase}
        message={room.message}
        onStart={flags?.rehearsal ? room.rehearse : room.start}
        onVerdict={goVerdict}
        testLabel={flags?.rehearsal ? "Rehearsal · free · no live suspect" : flags?.minutes ? `Short test · ${flags.minutes} min` : null}
      />
    </main>
  );
}

/* ------------------------------------------------------------------ */

function OneWayMirror() {
  return (
    <div className="pointer-events-none absolute left-[4vw] top-[10vh] hidden h-[34vh] w-[20vw] border-[6px] border-[#1d2024] bg-gradient-to-br from-[#0e1418] via-[#0a0d10] to-[#151b20] shadow-[inset_0_0_80px_rgba(0,0,0,0.9)] lg:block">
      <div className="absolute inset-0 bg-[linear-gradient(115deg,transparent_30%,rgba(255,255,255,0.05)_42%,transparent_50%,rgba(255,255,255,0.03)_62%,transparent_70%)]" />
      {/* watchers behind the glass */}
      <motion.div
        animate={{ opacity: [0.05, 0.12, 0.05], x: [0, 6, 0] }}
        transition={{ duration: 9, repeat: Infinity }}
        className="absolute bottom-0 left-[20%] h-[55%] w-[18%] rounded-t-full bg-black/80 blur-[2px]"
      />
      <motion.div
        animate={{ opacity: [0.04, 0.1, 0.04] }}
        transition={{ duration: 7, repeat: Infinity, delay: 2 }}
        className="absolute bottom-0 left-[55%] h-[60%] w-[20%] rounded-t-full bg-black/80 blur-[2px]"
      />
    </div>
  );
}

function SuspectStage({
  phase,
  speaking,
  videoRef,
  queue,
}: {
  phase: Phase;
  speaking: boolean;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  queue: { position: number; eta: number | null } | null;
}) {
  const live = phase === "live" || phase === "ending";
  return (
    <div className="absolute left-1/2 top-[6vh] h-[60vh] w-[min(92vw,74vh)] -translate-x-1/2">
      {/* chair back */}
      <div className="absolute bottom-[4%] left-1/2 h-[60%] w-[70%] -translate-x-1/2 rounded-t-[40%] bg-gradient-to-b from-[#1c1f23] to-[#0a0b0c] opacity-80" />

      {/* placeholder silhouette */}
      <AnimatePresence>
        {!live && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.85 }}
            exit={{ opacity: 0, filter: "blur(20px)" }}
            transition={{ duration: 1.2 }}
            className="suspect-mask absolute inset-0 flex items-end justify-center"
          >
            <Silhouette variant="woman" chart={false} className="h-[95%] opacity-70" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* live video */}
      <motion.div
        initial={false}
        animate={{ opacity: live ? 1 : 0, scale: live ? 1 : 1.05, filter: live ? "blur(0px)" : "blur(16px)" }}
        transition={{ duration: 1.6, ease: "easeOut" }}
        className="suspect-mask absolute inset-0"
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="h-full w-full object-cover [filter:contrast(1.08)_saturate(0.82)_sepia(0.12)]"
        />
        {/* warm key light from the lamp */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_10%,rgba(255,200,120,0.18),transparent_70%)] mix-blend-overlay" />
      </motion.div>

      {/* voice */}
      <div className="absolute -bottom-1 left-1/2 flex h-6 -translate-x-1/2 items-end gap-[3px]">
        {Array.from({ length: 14 }).map((_, i) => (
          <motion.span
            key={i}
            className="w-[3px] rounded-full bg-lamp/80"
            animate={
              speaking
                ? { height: [4, 6 + ((i * 7) % 16), 5, 4 + ((i * 11) % 18), 4] }
                : { height: 3, opacity: 0.25 }
            }
            transition={speaking ? { duration: 0.6 + (i % 4) * 0.12, repeat: Infinity } : { duration: 0.3 }}
          />
        ))}
      </div>

      {/* status under the lamp */}
      <AnimatePresence>
        {(phase === "connecting" || phase === "queued" || phase === "preparing") && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute left-1/2 top-[45%] -translate-x-1/2 animate-pulse whitespace-nowrap font-mono text-xs uppercase tracking-[0.35em] text-lamp"
          >
            {phase === "queued"
              ? `Suspect in transit · #${queue?.position ?? "…"}${queue?.eta ? ` · ~${Math.ceil(queue.eta)}s` : ""}`
              : phase === "preparing"
                ? "Suspect entering the room…"
                : "Opening interview room…"}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

function Table({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-x-0 bottom-0 h-[34vh]">
      {/* the slab, in perspective */}
      <div className="absolute inset-x-[-15vw] bottom-0 h-full [perspective:900px]">
        <div className="table-metal absolute inset-0 origin-bottom [transform:rotateX(38deg)] border-t-2 border-[#4b5158] shadow-[0_-30px_60px_rgba(0,0,0,0.7)]">
          {/* bolt + cuff ring */}
          <div className="absolute left-1/2 top-[18%] h-6 w-6 -translate-x-1/2 rounded-full border-4 border-zinc-500 bg-zinc-800 shadow-[0_4px_8px_rgba(0,0,0,0.8)]" />
          <div className="absolute left-1/2 top-[16%] h-10 w-10 -translate-x-1/2 rounded-full border-[3px] border-zinc-400/70" />
          {/* lamp hotspot */}
          <div className="flicker absolute left-1/2 top-0 h-full w-[60%] -translate-x-1/2 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,214,140,0.22),transparent_65%)]" />
        </div>
      </div>
      {/* table front edge */}
      <div className="absolute inset-x-0 bottom-0 h-3 bg-gradient-to-b from-[#53595f] to-[#1a1d20]" />
      <div className="absolute inset-0 z-10">{children}</div>
    </div>
  );
}

function EvidenceOnTable({
  ev,
  index,
  shown,
  flying,
  active,
  locked,
  onPick,
}: {
  ev: Evidence;
  index: number;
  shown: boolean;
  flying: boolean;
  active: boolean;
  locked: boolean;
  onPick: () => void;
}) {
  const rot = [-8, 5, -3, 7, -5][index % 5];
  const widths: Record<Evidence["kind"], string> = {
    phone: "w-[13vw] sm:w-[9vh]",
    text: "w-[17vw] sm:w-[12vh]",
    receipt: "w-[14vw] sm:w-[10vh]",
    report: "w-[19vw] sm:w-[14vh]",
    statement: "w-[17vw] sm:w-[12vh]",
  };
  return (
    <motion.button
      onClick={onPick}
      disabled={locked && !active}
      initial={{ opacity: 0, y: 80, rotate: rot * 2 }}
      animate={
        flying
          ? { y: "-22vh", scale: 0.55, rotate: 0, opacity: [1, 1, 0.9] }
          : { opacity: 1, y: active ? -26 : 0, rotate: active ? 0 : rot, scale: active ? 1.12 : 1 }
      }
      transition={flying ? { duration: 0.7, ease: [0.2, 0.8, 0.2, 1] } : { type: "spring", stiffness: 220, damping: 18, delay: flying ? 0 : 0.4 + index * 0.08 }}
      whileHover={{ y: -18, rotate: 0, scale: 1.08 }}
      className={`group relative ${widths[ev.kind]} shrink-0 cursor-pointer outline-none transition-[filter,opacity] disabled:cursor-wait disabled:opacity-50 ${shown ? "opacity-80" : ""}`}
      style={{ filter: active ? "drop-shadow(0 0 18px rgba(245,165,36,0.55))" : undefined }}
      aria-label={`${ev.code} ${ev.title}`}
    >
      <EvidenceArt ev={ev} shown={shown} />
      <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] tracking-widest text-lamp opacity-0 transition group-hover:opacity-100">
        {ev.code} · {ev.title.toUpperCase()}
      </span>
    </motion.button>
  );
}

function Hud({ phase, secondsLeft, stress, speaking }: { phase: Phase; secondsLeft: number; stress: number; speaking: boolean }) {
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const urgent = secondsLeft <= 60;
  const rec = phase === "live" || phase === "ending";
  return (
    <div className="absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-3 sm:gap-4 sm:p-4">
      <div className="max-w-[30vw] font-mono text-[9px] uppercase tracking-[0.15em] text-zinc-400 sm:max-w-none sm:text-[11px] sm:tracking-[0.25em]">
        <p className="flex items-center gap-2">
          <motion.span
            animate={{ opacity: rec ? [1, 0.2, 1] : 0.3 }}
            transition={{ duration: 1.2, repeat: Infinity }}
            className={`inline-block h-2 w-2 rounded-full ${rec ? "bg-blood" : "bg-zinc-600"}`}
          />
          {rec ? "REC · Room B" : phase === "offline" ? "Rehearsal" : "Standby"}
        </p>
        <p className="mt-1 hidden text-zinc-600 sm:block">Case #{c.number} · {c.suspect.name}</p>
      </div>

      <div className="text-center">
        <p className={`font-mono text-3xl font-semibold tabular-nums sm:text-5xl ${urgent ? "text-blood text-glow-red" : "text-lamp text-glow-amber"}`}>
          {mm}:{ss}
        </p>
        <p className="font-mono text-[8px] uppercase tracking-[0.2em] text-zinc-500 sm:text-[10px] sm:tracking-[0.3em]">until her lawyer arrives</p>
      </div>

      <div className="w-24 text-right sm:w-40">
        <p className="font-mono text-[8px] uppercase tracking-[0.2em] text-zinc-500 sm:text-[10px] sm:tracking-[0.3em]">Stress</p>
        <Ecg stress={stress} speaking={speaking} />
        <div className="mt-1 h-1 w-full bg-white/10">
          <motion.div
            className="h-full"
            animate={{ width: `${stress}%`, backgroundColor: stress > 70 ? "#d7362a" : stress > 40 ? "#f5a524" : "#7de2c4" }}
            transition={{ type: "spring", stiffness: 60 }}
          />
        </div>
      </div>
    </div>
  );
}

function Ecg({ stress, speaking }: { stress: number; speaking: boolean }) {
  const speed = 2.4 - (stress / 100) * 1.6;
  const color = stress > 70 ? "#d7362a" : stress > 40 ? "#f5a524" : "#7de2c4";
  return (
    <div className="relative mt-1 h-8 w-full overflow-hidden">
      <motion.svg
        viewBox="0 0 200 32"
        className="absolute left-0 top-0 h-8 w-[200%]"
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration: speed, repeat: Infinity, ease: "linear" }}
        preserveAspectRatio="none"
      >
        <path
          d={"M0 16 " + Array.from({ length: 4 }).map((_, k) => {
            const o = k * 50;
            const amp = speaking ? 14 : 11;
            return `L${o + 18} 16 L${o + 22} ${16 - 3} L${o + 25} 16 L${o + 28} ${16 + amp * 0.4} L${o + 31} ${16 - amp} L${o + 34} ${16 + amp * 0.6} L${o + 37} 16 L${o + 50} 16`;
          }).join(" ")}
          fill="none"
          stroke={color}
          strokeWidth="1.6"
          style={{ filter: `drop-shadow(0 0 4px ${color})` }}
        />
      </motion.svg>
    </div>
  );
}

function CaseBoard({
  confessions,
  clues,
  notes,
}: {
  confessions: string[];
  clues: string[];
  notes: { kind: string; text?: string; title?: string }[];
}) {
  return (
    <aside className="absolute right-4 top-[18vh] z-20 hidden w-[230px] lg:block">
      <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-zinc-500">Case board</p>
      <ul className="mt-2 space-y-1.5">
        {c.confessions.map((cf) => {
          const done = confessions.includes(cf.code);
          return (
            <li key={cf.code} className="relative">
              <motion.div
                animate={done ? { backgroundColor: "rgba(215,54,42,0.18)", borderColor: "rgba(215,54,42,0.7)" } : {}}
                className="border border-white/10 bg-black/50 px-3 py-2 backdrop-blur-sm"
              >
                <p className={`font-type text-[13px] leading-tight ${done ? "text-white" : "text-zinc-500"}`}>
                  {done ? cf.label : "Lie #" + (c.confessions.indexOf(cf) + 1) + " · ???"}
                </p>
              </motion.div>
              <AnimatePresence>
                {done && (
                  <motion.span
                    initial={{ scale: 2.4, opacity: 0, rotate: -25 }}
                    animate={{ scale: 1, opacity: 1, rotate: -10 }}
                    className="absolute -right-2 -top-2 border-2 border-blood bg-black px-1 font-display text-xs tracking-widest text-blood"
                  >
                    CONFESSED
                  </motion.span>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>

      <AnimatePresence>
        {clues.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-mint">New leads</p>
            {clues.map((k) => (
              <motion.p
                key={k}
                initial={{ x: 40, opacity: 0, rotate: 6 }}
                animate={{ x: 0, opacity: 1, rotate: 1.5 }}
                className="paper mt-2 px-3 py-2 font-type text-[13px] shadow-lg"
              >
                📌 {CLUE_LABELS[k] ?? k}
              </motion.p>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {notes.slice(-2).map((n, i) => (
        <motion.p
          key={i + (n.text ?? "")}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-2 border-l-2 border-lamp/60 bg-black/50 px-3 py-2 font-type text-[12px] text-zinc-300"
        >
          {n.title ? <b className="block text-lamp">{n.title}</b> : null}
          {n.text}
        </motion.p>
      ))}
    </aside>
  );
}

function SelfCam({
  selfRef,
  speaking,
  muted,
  silent,
}: {
  selfRef: React.RefObject<HTMLVideoElement | null>;
  speaking: boolean;
  muted: boolean;
  silent: boolean;
}) {
  return (
    <div className="absolute right-3 top-[13vh] z-30 w-[84px] sm:bottom-4 sm:left-4 sm:right-auto sm:top-auto sm:w-[190px]">
      <div className={`relative aspect-[4/3] overflow-hidden border ${speaking ? "border-mint/70" : "border-white/15"} bg-black`}>
        <video ref={selfRef} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover grayscale [filter:grayscale(1)_contrast(1.2)]" />
        <div className="scanlines pointer-events-none absolute inset-0" />
        <p className="absolute left-1.5 top-1 font-mono text-[7px] tracking-widest text-white/80 sm:text-[9px]">CAM 02<span className="hidden sm:inline"> · DETECTIVE</span></p>
        <p className="absolute bottom-1 right-1.5 font-mono text-[9px] text-white/60">
          {muted ? "MIC MUTED" : silent ? "NO AUDIO?" : speaking ? "● SPEAKING" : ""}
        </p>
      </div>
    </div>
  );
}

function Notebook({
  open,
  onToggle,
  onAsk,
  live,
}: {
  open: boolean;
  onToggle: () => void;
  onAsk: (q: string) => Promise<boolean>;
  live: boolean;
}) {
  return (
    <>
      <button
        onClick={onToggle}
        className="absolute left-3 top-[13vh] z-40 flex items-center gap-2 border border-white/15 bg-black/60 px-3 py-2 font-mono text-xs tracking-widest text-zinc-300 backdrop-blur hover:border-lamp/60 hover:text-lamp"
      >
        ✎ NOTEBOOK
      </button>
      <AnimatePresence>
        {open && (
          <motion.aside
            initial={{ x: -420, rotate: -4 }}
            animate={{ x: 0, rotate: -1 }}
            exit={{ x: -420, rotate: -4 }}
            transition={{ type: "spring", stiffness: 140, damping: 20 }}
            className="paper absolute left-4 top-[24vh] z-40 max-h-[44vh] w-[min(88vw,360px)] overflow-y-auto p-4 shadow-[0_30px_60px_rgba(0,0,0,0.8)]"
            style={{
              backgroundImage:
                "repeating-linear-gradient(to bottom, transparent 0 23px, rgba(70,110,190,0.25) 23px 24px)",
            }}
          >
            <p className="font-display text-2xl tracking-wide">Questions to ask</p>
            <p className="font-mono text-[10px] text-black/50">Say them out loud — or tap ASK to send it.</p>
            <ul className="mt-3 space-y-2">
              {c.questions.map((q) => (
                <li key={q.en} className="group flex items-start justify-between gap-2">
                  <div>
                    <p className="font-type text-[14px] leading-snug">{q.en}</p>
                    <p className="text-[11px] italic text-black/50">{q.fr}</p>
                  </div>
                  <button
                    disabled={!live}
                    onClick={() => onAsk(q.en)}
                    className="shrink-0 border border-black/40 px-2 py-0.5 font-mono text-[10px] tracking-widest hover:bg-black hover:text-lamp disabled:opacity-30"
                  >
                    ASK
                  </button>
                </li>
              ))}
            </ul>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}

function StartOverlay({
  phase,
  message,
  onStart,
  onVerdict,
  testLabel,
}: {
  phase: Phase;
  message: string | null;
  onStart: () => void;
  onVerdict: () => void;
  testLabel?: string | null;
}) {
  const [dismissOffline, setDismissOffline] = useState(false);
  const visible = phase === "idle" || phase === "error" || (phase === "offline" && !dismissOffline) || phase === "ended";
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.8 } }}
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 p-6 backdrop-blur-[3px]"
        >
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="max-w-md text-center"
          >
            {phase === "idle" && (
              <>
                <p className="font-mono text-xs uppercase tracking-[0.35em] text-lamp">Interview room B</p>
                <h2 className="mt-3 font-display text-6xl leading-none tracking-wide text-white">
                  She&apos;s waiting.
                </h2>
                <p className="mt-4 font-type text-zinc-300">
                  Allow your camera and microphone. Talk to her in English. Click evidence on the table to slide it across.
                </p>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={onStart}
                  className="alarm mt-8 bg-blood px-10 py-4 font-display text-3xl tracking-[0.2em] text-white"
                >
                  START THE INTERVIEW
                </motion.button>
                <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.3em] text-zinc-500">
                  The suspect is an AI actor · 18+
                </p>
                {testLabel && (
                  <p className="mt-3 inline-block border border-mint/50 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.25em] text-mint">
                    {testLabel}
                  </p>
                )}
              </>
            )}
            {(phase === "error" || phase === "offline") && (
              <>
                <p className="font-mono text-xs uppercase tracking-[0.35em] text-blood">
                  {phase === "offline" ? "Rehearsal mode" : "Interview interrupted"}
                </p>
                <p className="mt-4 font-type text-lg text-zinc-200">{message}</p>
                <div className="mt-6 flex justify-center gap-3">
                  {phase === "error" && (
                    <button onClick={onStart} className="bg-lamp px-6 py-3 font-display text-xl tracking-widest text-black">
                      TRY AGAIN
                    </button>
                  )}
                  {phase === "offline" && (
                    <button
                      onClick={() => setDismissOffline(true)}
                      className="border border-white/30 px-6 py-3 font-display text-xl tracking-widest text-white"
                    >
                      EXPLORE THE ROOM
                    </button>
                  )}
                </div>
              </>
            )}
            {phase === "ended" && (
              <>
                <p className="font-mono text-xs uppercase tracking-[0.35em] text-lamp">Interview over</p>
                <p className="mt-4 font-type text-lg text-zinc-200">
                  {message ?? "Her lawyer is here. Time to decide."}
                </p>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={onVerdict}
                  className="mt-8 bg-blood px-8 py-3 font-display text-2xl tracking-[0.2em] text-white"
                >
                  DELIVER YOUR VERDICT →
                </motion.button>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
