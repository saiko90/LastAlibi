"use client";

/**
 * Procedural sound design (Web Audio, no audio files):
 * rain, fluorescent/bulb hum, flicker crackles, paper, stamps, typewriter.
 * Starts on the first user gesture (browser autoplay rules). Mute is remembered.
 */

export type Scene = "street" | "briefing" | "room" | "verdict";

type Listener = () => void;

const SCENES: Record<Scene, { rain: number; drops: number; hum: number }> = {
  street: { rain: 0.32, drops: 1, hum: 0.05 },
  briefing: { rain: 0.14, drops: 0.4, hum: 0.06 },
  // quiet in the room so the suspect stays clear and the mic doesn't pick it up
  room: { rain: 0.05, drops: 0.15, hum: 0.035 },
  verdict: { rain: 0.12, drops: 0.3, hum: 0.05 },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private humGain: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private dropTimer: ReturnType<typeof setTimeout> | null = null;
  private dropLevel = 0;
  private scene: Scene = "street";
  private listeners = new Set<Listener>();
  private lastType = 0;

  muted = false;
  started = false;

  constructor() {
    if (typeof window !== "undefined") {
      try {
        this.muted = localStorage.getItem("lastalibi:muted") === "1";
      } catch {
        /* ignore */
      }
      const unlock = () => {
        this.start();
        window.removeEventListener("pointerdown", unlock);
        window.removeEventListener("keydown", unlock);
      };
      window.addEventListener("pointerdown", unlock);
      window.addEventListener("keydown", unlock);
    }
  }

  subscribe = (l: Listener) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };
  private emit() {
    this.listeners.forEach((l) => l());
  }

  private start() {
    if (this.started || typeof window === "undefined") return;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.started = true;

    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(ctx.destination);

    // shared noise buffer (2 s of white noise)
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // --- Rain: two filtered noise layers (hiss + body)
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0;
    this.rainGain.connect(this.master);
    const layer = (lp: number, hp: number, g: number, rate: number) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      src.playbackRate.value = rate;
      const hpf = ctx.createBiquadFilter();
      hpf.type = "highpass";
      hpf.frequency.value = hp;
      const lpf = ctx.createBiquadFilter();
      lpf.type = "lowpass";
      lpf.frequency.value = lp;
      const gain = ctx.createGain();
      gain.gain.value = g;
      src.connect(hpf).connect(lpf).connect(gain).connect(this.rainGain!);
      src.start();
      // slow gusts
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.07 + Math.random() * 0.05;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = g * 0.35;
      lfo.connect(lfoGain).connect(gain.gain);
      lfo.start();
    };
    layer(5200, 900, 0.5, 1);
    layer(900, 120, 0.8, 0.5);

    // --- Hum: 50 Hz mains buzz with harmonics (European ballast)
    this.humGain = ctx.createGain();
    this.humGain.gain.value = 0;
    const humFilter = ctx.createBiquadFilter();
    humFilter.type = "lowpass";
    humFilter.frequency.value = 420;
    humFilter.Q.value = 2;
    this.humGain.connect(this.master);
    humFilter.connect(this.humGain);
    [
      { f: 50, type: "sawtooth" as OscillatorType, g: 0.35 },
      { f: 100, type: "sine" as OscillatorType, g: 0.5 },
      { f: 150, type: "sine" as OscillatorType, g: 0.18 },
    ].forEach(({ f, type, g }) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      const og = ctx.createGain();
      og.gain.value = g;
      o.connect(og).connect(humFilter);
      o.start();
    });

    this.applyScene(1.5);
    this.scheduleDrops();
    this.emit();
  }

  private applyScene(fade = 1.2) {
    const ctx = this.ctx;
    if (!ctx || !this.rainGain || !this.humGain) return;
    const s = SCENES[this.scene];
    const t = ctx.currentTime;
    for (const [node, v] of [
      [this.rainGain, s.rain],
      [this.humGain, s.hum],
    ] as const) {
      node.gain.cancelScheduledValues(t);
      node.gain.setValueAtTime(node.gain.value, t);
      node.gain.linearRampToValueAtTime(v, t + fade);
    }
    this.dropLevel = s.drops;
  }

  private scheduleDrops() {
    const tick = () => {
      if (this.ctx && this.dropLevel > 0 && !this.muted) {
        const n = Math.random() < 0.3 ? 2 : 1;
        for (let i = 0; i < n; i++) this.drop(0.04 * this.dropLevel);
      }
      this.dropTimer = setTimeout(tick, 120 + Math.random() * 520);
    };
    tick();
  }

  private burst({
    dur,
    gain,
    freq,
    q = 1,
    type = "bandpass",
    delay = 0,
    attack = 0.002,
  }: {
    dur: number;
    gain: number;
    freq: number;
    q?: number;
    type?: BiquadFilterType;
    delay?: number;
    attack?: number;
  }) {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.noise || this.muted) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t, Math.random() * 1.5, dur + 0.05);
  }

  private tone(freq: number, dur: number, gain: number, delay = 0, type: OscillatorType = "sine", endFreq?: number) {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.muted) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private drop(gain: number) {
    this.burst({ dur: 0.03 + Math.random() * 0.03, gain, freq: 2500 + Math.random() * 4000, q: 6, delay: Math.random() * 0.1 });
  }

  /* ---------------- public API ---------------- */

  setScene(scene: Scene) {
    this.scene = scene;
    this.applyScene();
  }

  toggle() {
    this.muted = !this.muted;
    try {
      localStorage.setItem("lastalibi:muted", this.muted ? "1" : "0");
    } catch {
      /* ignore */
    }
    if (!this.started) this.start();
    const ctx = this.ctx;
    if (ctx && this.master) {
      void ctx.resume();
      const t = ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(this.master.gain.value, t);
      this.master.gain.linearRampToValueAtTime(this.muted ? 0 : 0.9, t + 0.4);
    }
    this.emit();
  }

  /** Electric crackle + hum spike: a failing bulb / neon tube. */
  flicker(strength = 1) {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    for (let i = 0; i < 4; i++) {
      this.burst({ dur: 0.02 + Math.random() * 0.03, gain: 0.22 * strength, freq: 3000 + Math.random() * 3000, q: 0.8, delay: i * (0.025 + Math.random() * 0.03) });
    }
    this.tone(100, 0.18, 0.06 * strength, 0, "sawtooth");
    if (this.humGain) {
      const t = ctx.currentTime;
      const base = SCENES[this.scene].hum;
      this.humGain.gain.cancelScheduledValues(t);
      this.humGain.gain.setValueAtTime(base * 0.2, t);
      this.humGain.gain.linearRampToValueAtTime(base * 2.2, t + 0.05);
      this.humGain.gain.linearRampToValueAtTime(base, t + 0.35);
    }
  }

  /** Paper picked up. */
  paper() {
    this.burst({ dur: 0.18, gain: 0.18, freq: 3500, q: 0.6, type: "highpass", attack: 0.02 });
    this.burst({ dur: 0.12, gain: 0.1, freq: 1800, q: 1, delay: 0.08 });
  }

  /** Evidence slid across a metal table. */
  slide() {
    this.burst({ dur: 0.55, gain: 0.22, freq: 1200, q: 0.7, attack: 0.08 });
    this.tone(85, 0.25, 0.35, 0.5, "sine", 45);
    this.burst({ dur: 0.08, gain: 0.25, freq: 600, q: 1.2, delay: 0.5 });
  }

  /** Rubber stamp slammed on paper. */
  stamp(delay = 0) {
    this.tone(110, 0.3, 0.6, delay, "sine", 40);
    this.burst({ dur: 0.12, gain: 0.5, freq: 900, q: 0.8, delay });
    this.burst({ dur: 0.05, gain: 0.25, freq: 3000, q: 1, delay: delay + 0.01 });
  }

  /** One typewriter key (throttled). */
  type() {
    const now = performance.now();
    if (now - this.lastType < 45) return;
    this.lastType = now;
    this.burst({ dur: 0.035, gain: 0.12, freq: 2200 + Math.random() * 900, q: 4 });
    this.tone(180 + Math.random() * 40, 0.03, 0.05, 0, "square");
  }

  /** Small UI click. */
  click() {
    this.burst({ dur: 0.03, gain: 0.12, freq: 4000, q: 3 });
  }

  /** Clock tick (last seconds). */
  tick() {
    this.tone(1400, 0.04, 0.08, 0, "square");
  }

  /** Low heartbeat (stress). */
  heartbeat() {
    this.tone(60, 0.16, 0.35, 0, "sine", 40);
    this.tone(55, 0.14, 0.25, 0.22, "sine", 38);
  }
}

let engine: SoundEngine | null = null;
export function sound(): SoundEngine {
  if (!engine) engine = new SoundEngine();
  return engine;
}
