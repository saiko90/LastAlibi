"use client";

export type GameRecord = {
  caseId: string;
  startedAt: number;
  endedAt?: number;
  evidenceShown: string[];
  transcript?: { who: string; text: string; at: number }[];
  confessions: string[];
  clues: string[];
  secondsLeft?: number;
};

const key = (caseId: string) => `lastalibi:game:${caseId}`;

export function loadGame(caseId: string): GameRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(key(caseId));
    return raw ? (JSON.parse(raw) as GameRecord) : null;
  } catch {
    return null;
  }
}

export function saveGame(record: GameRecord) {
  try {
    sessionStorage.setItem(key(record.caseId), JSON.stringify(record));
  } catch {
    /* storage unavailable: keep playing in memory */
  }
}

export function getPlayerId(): string {
  try {
    let id = localStorage.getItem("lastalibi:player");
    if (!id) {
      id = `p-${crypto.randomUUID()}`;
      localStorage.setItem("lastalibi:player", id);
    }
    return id;
  } catch {
    return `p-${crypto.randomUUID()}`;
  }
}

export function hasConsent(): boolean {
  try {
    return localStorage.getItem("lastalibi:consent") === "1";
  } catch {
    return false;
  }
}

export function setConsent() {
  try {
    localStorage.setItem("lastalibi:consent", "1");
  } catch {
    /* ignore */
  }
}

export function getLastVerdict(): string | null {
  try {
    return localStorage.getItem("lastalibi:lastVerdict");
  } catch {
    return null;
  }
}

export function setLastVerdict(verdict: string) {
  try {
    localStorage.setItem("lastalibi:lastVerdict", verdict);
  } catch {
    /* ignore */
  }
}

export type TestFlags = { rehearsal: boolean; minutes: number | null };

/**
 * Test options from the URL (?rehearsal=1, ?minutes=3), remembered for the tab
 * so they survive navigation. ?rehearsal=0 or ?minutes=0 clears them.
 */
export function getTestFlags(): TestFlags {
  const flags: TestFlags = { rehearsal: false, minutes: null };
  if (typeof window === "undefined") return flags;
  try {
    const q = new URLSearchParams(window.location.search);
    if (q.has("rehearsal")) sessionStorage.setItem("lastalibi:rehearsal", q.get("rehearsal") === "1" ? "1" : "0");
    if (q.has("minutes")) {
      const m = Math.round(Number(q.get("minutes")));
      sessionStorage.setItem("lastalibi:minutes", m >= 1 && m <= 10 ? String(m) : "");
    }
    flags.rehearsal = sessionStorage.getItem("lastalibi:rehearsal") === "1";
    const m = Number(sessionStorage.getItem("lastalibi:minutes"));
    flags.minutes = m >= 1 && m <= 10 ? m : null;
  } catch {
    /* ignore */
  }
  return flags;
}
