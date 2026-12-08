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
