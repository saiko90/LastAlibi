// Receives the interview transcript at the end of a game and writes it to the
// server logs (visible in Vercel → Logs). Testing aid; swap for a database later.

type Line = { who: string; text: string; at: number };

export async function POST(request: Request) {
  let body: {
    caseId?: string;
    lines?: Line[];
    eventTypes?: string[];
    confessions?: string[];
    clues?: string[];
    evidenceShown?: string[];
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  const lines = Array.isArray(body.lines) ? body.lines.slice(0, 600) : [];
  const text = lines
    .map((l) => `${l.who === "detective" ? "DETECTIVE" : l.who === "suspect" ? "SUSPECT" : "·"}: ${String(l.text).slice(0, 1000)}`)
    .join("\n");

  console.log(
    `[transcript] case=${body.caseId} lines=${lines.length} confessions=${(body.confessions ?? []).join(",")} clues=${(body.clues ?? []).join(",")} evidence=${(body.evidenceShown ?? []).join(",")} events=${(body.eventTypes ?? []).join(",")}\n${text}`,
  );
  return Response.json({ ok: true });
}
