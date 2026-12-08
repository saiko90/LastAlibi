"use client";

import type { Conversation, ConversationEvent, ToolCall } from "@nuancelabs/js-sdk";
import { useCallback, useEffect, useRef, useState } from "react";
import { getLastVerdict, getPlayerId } from "./game-store";

export type Phase =
  | "idle"
  | "connecting"
  | "queued"
  | "preparing"
  | "live"
  | "ending"
  | "ended"
  | "offline"
  | "error";

export type TranscriptLine = { who: "detective" | "suspect" | "system"; text: string; at: number };

export type RoomEvent =
  | { kind: "confession"; code: string; at: number }
  | { kind: "clue"; code: string; at: number }
  | { kind: "note"; title?: string; text: string; at: number };

type Options = {
  caseId: string;
  maxSeconds: number;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  audioRef: React.RefObject<HTMLAudioElement | null>;
  selfRef: React.RefObject<HTMLVideoElement | null>;
  /** false = never touch the API (rehearsal, or options not read yet) */
  enabled?: boolean;
};

export function useInterrogation({ caseId, maxSeconds, videoRef, audioRef, selfRef, enabled = true }: Options) {
  const conv = useRef<Conversation | null>(null);
  const started = useRef(false); // session.started received
  const presented = useRef(false); // avatar-presented received
  const greeted = useRef(false);

  const [phase, setPhase] = useState<Phase>("idle");
  const [queue, setQueue] = useState<{ position: number; eta: number | null } | null>(null);
  const [avatarSpeaking, setAvatarSpeaking] = useState(false);
  const [userSpeaking, setUserSpeaking] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [micSilent, setMicSilent] = useState(false);
  const [serverSecondsLeft, setServerSecondsLeft] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [events, setEvents] = useState<RoomEvent[]>([]);
  const transcript = useRef<TranscriptLine[]>([]);
  const buffers = useRef<{ detective: string; suspect: string }>({ detective: "", suspect: "" });
  const eventTypes = useRef<Set<string>>(new Set());

  // The persona does not reliably call the tools, so we also detect
  // admissions and leads in what the suspect actually says.
  const detect = useCallback((text: string) => {
    const t = text.toLowerCase();
    const found: RoomEvent[] = [];
    const at = Date.now();
    const add = (kind: "confession" | "clue", code: string, re: RegExp) => {
      if (re.test(t)) found.push({ kind, code, at });
    };
    add("confession", "visit", /\b(i went (up )?(to see him|there|up)|i drove up|i was (up )?there|went to (the cabin|see him)|i went to his)\b/);
    add("confession", "saw_uncle", /\b(he was alive|i saw him|i went to see him|we argued|yelling at me)\b/);
    add("confession", "watch", /\b(i took (it|the watch|his watch)|took (his|the) watch|i stole|grabbed (it|the watch)|wasn'?t a gift|not a gift)\b/);
    add("confession", "debts", /\b(i owe|my debts?|poker|in debt|owe (some )?people)\b/);
    add("clue", "white_van", /\bwhite van\b/);
    add("clue", "sandra_money", /\b(bank paperwork|paperwork|numbers don'?t add up|his accounts?)\b/);
    if (!found.length) return;
    setEvents((e) => {
      const next = [...e];
      for (const f of found) {
        if (!next.some((x) => x.kind === f.kind && "code" in x && "code" in f && x.code === f.code)) next.push(f);
      }
      return next;
    });
  }, []);

  const flush = useCallback(
    (who: "detective" | "suspect", finalText?: string) => {
      const text = (finalText ?? buffers.current[who]).trim();
      buffers.current[who] = "";
      if (!text) return;
      transcript.current.push({ who, text, at: Date.now() });
      if (who === "suspect") detect(text);
    },
    [detect],
  );

  const note = useCallback((text: string) => {
    transcript.current.push({ who: "system", text, at: Date.now() });
  }, []);
  const [avatarTrack, setAvatarTrack] = useState<MediaStreamTrack | null>(null);

  const attachTracks = useCallback(() => {
    const c = conv.current;
    if (!c) return;
    try {
      if (videoRef.current) c.avatar.videoTrack?.attach(videoRef.current);
      if (audioRef.current) c.avatar.audioTrack?.attach(audioRef.current);
      setAvatarTrack(c.avatar.audioTrack?.mediaStreamTrack ?? null);
    } catch {
      /* avatar not there yet */
    }
    try {
      if (selfRef.current) c.user.videoTrack?.attach(selfRef.current);
    } catch {
      /* no local video yet */
    }
  }, [videoRef, audioRef, selfRef]);

  const maybeGreet = useCallback(() => {
    const c = conv.current;
    if (!c || greeted.current || !started.current || !presented.current) return;
    greeted.current = true;
    setPhase("live");
    void c
      .sendInterfaceEvent({
        type: "response.create",
        response: {
          instructions:
            "You have just been brought into the interrogation room and sat down. Greet the detective in one short, cocky line.",
        },
      })
      .catch(() => {});
  }, []);

  const handleTool = useCallback(async (call: ToolCall) => {
    const c = conv.current;
    const args = call.arguments ?? {};
    const code = typeof args.code === "string" ? args.code : "";
    const at = Date.now();
    if (call.name === "log_confession" && code) {
      setEvents((e) => (e.some((x) => x.kind === "confession" && x.code === code) ? e : [...e, { kind: "confession", code, at }]));
    } else if (call.name === "reveal_clue" && code) {
      setEvents((e) => (e.some((x) => x.kind === "clue" && x.code === code) ? e : [...e, { kind: "clue", code, at }]));
    } else if (call.name === "show_note" && typeof args.text === "string") {
      setEvents((e) => [...e, { kind: "note", text: String(args.text), title: typeof args.title === "string" ? args.title : undefined, at }]);
    }
    try {
      await c?.sendToolResult(call.callId, { ok: true }, { reply: false });
    } catch {
      /* session may be ending */
    }
  }, []);

  // Create the conversation once, client side only.
  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    const unsubs: Array<() => void> = [];

    (async () => {
      const sdk = await import("@nuancelabs/js-sdk");
      if (disposed) return;
      const c = sdk.createNuanceConversation({
        token: async () => {
          const res = await fetch("/api/nuance-token", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ caseId, playerId: getPlayerId(), lastVerdict: getLastVerdict() }),
          });
          if (res.status === 503) {
            const body = await res.json().catch(() => ({}));
            const err = new Error(body.message ?? "Live suspect not configured");
            (err as Error & { offline?: boolean }).offline = true;
            throw err;
          }
          if (!res.ok) throw new Error(`Could not open the interview (${res.status})`);
          return (await res.json()).token as string;
        },
        maxSessionSeconds: maxSeconds + 45,
        startOn: "full-quality",
        videoCapture: { width: 640, height: 480 },
      });
      conv.current = c;

      unsubs.push(
        c.onChange((ev: ConversationEvent) => {
          switch (ev.type) {
            case "state-changed":
              if (ev.state === "connecting") setPhase((p) => (p === "live" ? p : "connecting"));
              if (ev.state === "queued") setPhase("queued");
              if (ev.state === "failed") setPhase("error");
              if (ev.state === "disconnected") setPhase((p) => (p === "error" || p === "offline" ? p : "ended"));
              break;
            case "queue-changed":
              setQueue({ position: ev.position, eta: ev.estimatedWaitSeconds });
              break;
            case "avatar-preparing":
              setPhase("preparing");
              break;
            case "tracks-changed":
              attachTracks();
              break;
            case "avatar-presented":
              presented.current = true;
              attachTracks();
              maybeGreet();
              break;
            case "speaking-changed":
              if (ev.participant === "avatar") setAvatarSpeaking(ev.isSpeaking);
              else setUserSpeaking(ev.isSpeaking);
              break;
            case "mic-silent-changed":
              setMicSilent(ev.silent);
              break;
            case "time-remaining":
              setServerSecondsLeft(ev.secondsRemaining);
              break;
            case "session-ended":
              if (ev.reason === "policy-violation" || ev.reason === "age-check" || ev.reason === "refused") {
                setMessage(ev.message ?? "The session was ended by the provider.");
              }
              setPhase((p) => (p === "error" || p === "offline" ? p : "ended"));
              break;
          }
        }),
      );

      unsubs.push(
        c.onInterfaceEvent((event) => {
          const type = String(event.type ?? "");
          eventTypes.current.add(type);
          if (type.includes("transcript")) {
            const who = type.includes("input") || type.includes("user") ? "detective" : "suspect";
            const other = who === "detective" ? "suspect" : "detective";
            if (buffers.current[other]) flush(other);
            if (type.endsWith(".delta") && event.delta != null) {
              buffers.current[who] += String(event.delta);
            } else if (type.endsWith(".done") || type.endsWith(".completed")) {
              const t = typeof event.transcript === "string" ? event.transcript : typeof event.text === "string" ? event.text : undefined;
              flush(who, t);
            }
          }
          if ((type === "session.output_audio.done" || type === "response.done") && buffers.current.suspect) {
            flush("suspect");
          }
          if (type === "session.started") {
            started.current = true;
            maybeGreet();
          }
        }),
      );

      unsubs.push(c.onToolCall((call) => void handleTool(call)));
    })();

    return () => {
      disposed = true;
      unsubs.forEach((u) => u());
      void conv.current?.disconnect().catch(() => {});
      conv.current = null;
    };
  }, [enabled, caseId, maxSeconds, attachTracks, maybeGreet, handleTool, flush]);

  const rehearse = useCallback(() => {
    setMessage("Rehearsal mode: no live suspect, no API minutes used.");
    setPhase("offline");
  }, []);

  const start = useCallback(async () => {
    const c = conv.current;
    if (!c) return;
    setMessage(null);
    setPhase("connecting");
    try {
      await c.connect();
    } catch (err) {
      const e = err as Error & { offline?: boolean; status?: number; code?: string | null };
      if (e.offline || e.message?.includes("not configured")) {
        setPhase("offline");
        setMessage("Rehearsal mode: the live suspect is not connected on this server yet.");
      } else {
        setPhase("error");
        setMessage(e.message || "The suspect could not be brought in.");
      }
    }
  }, []);

  const presentEvidence = useCallback(async (inject: string, label?: string) => {
    const c = conv.current;
    if (!c || !started.current) return false;
    note(`[Evidence shown] ${label ?? inject.slice(0, 80)}`);
    try {
      await c.append("instructions", inject, { whileSpeaking: "revise" });
      await c.sendInterfaceEvent({
        type: "response.create",
        response: { instructions: "React to the evidence the detective just slid across the table, in character, following your rules." },
      });
      return true;
    } catch {
      return false;
    }
  }, [note]);

  const ask = useCallback(async (text: string) => {
    const c = conv.current;
    if (!c || !started.current) return false;
    note(`[Asked from notebook] ${text}`);
    try {
      await c.sendInterfaceEvent({
        type: "response.item.create",
        item: { type: "message", role: "user", content: text },
      });
      await c.sendInterfaceEvent({ type: "response.create" });
      return true;
    } catch {
      return false;
    }
  }, [note]);

  const toggleMic = useCallback(async () => {
    const c = conv.current;
    if (!c) return;
    try {
      if (c.user.isMuted) await c.user.unmuteAudio();
      else await c.user.muteAudio();
      setMicMuted(c.user.isMuted);
    } catch {
      /* not connected */
    }
  }, []);

  const finish = useCallback(async () => {
    const c = conv.current;
    if (!c || !started.current) {
      setPhase((p) => (p === "offline" || p === "error" ? p : "ended"));
      return;
    }
    setPhase("ending");
    try {
      await c.append("instructions", "Time is up: your lawyer has just walked into the room. The interview is over.");
      await c.sendInterfaceEvent({
        type: "response.create",
        response: { instructions: "Your lawyer just arrived. End the scene in one short line, in character." },
      });
      await new Promise((r) => setTimeout(r, 5500));
    } catch {
      /* ignore */
    }
    await c.disconnect().catch(() => {});
    setPhase("ended");
  }, []);

  const getTranscript = useCallback(() => {
    flush("detective");
    flush("suspect");
    return { lines: [...transcript.current], eventTypes: [...eventTypes.current] };
  }, [flush]);

  return {
    getTranscript,
    rehearse,
    phase,
    queue,
    message,
    events,
    avatarSpeaking,
    userSpeaking,
    micMuted,
    micSilent,
    serverSecondsLeft,
    avatarTrack,
    start,
    presentEvidence,
    ask,
    toggleMic,
    finish,
  };
}
