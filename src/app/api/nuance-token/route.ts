import {
  HISTORY_LINES,
  silverRidgePrompt,
  silverRidgeToolInstructions,
  silverRidgeTools,
} from "@/lib/cases/silver-ridge.prompt";

const CASES = {
  "silver-ridge": {
    persona: "mira",
    prompt: silverRidgePrompt,
    instructions: silverRidgeToolInstructions,
    tools: silverRidgeTools,
  },
} as const;

type CaseId = keyof typeof CASES;

export async function POST(request: Request) {
  const apiKey = process.env.NUANCE_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "not_configured", message: "NUANCE_API_KEY is not set on the server." },
      { status: 503 },
    );
  }

  let body: { caseId?: string; playerId?: string; lastVerdict?: string } = {};
  try {
    body = await request.json();
  } catch {
    // empty body is fine
  }

  const caseId = (body.caseId ?? "silver-ridge") as CaseId;
  const config = CASES[caseId];
  if (!config) {
    return Response.json({ error: "unknown_case" }, { status: 404 });
  }

  // Anonymous, opaque id per browser. Never an email or a name.
  const playerId =
    typeof body.playerId === "string" && /^[A-Za-z0-9_.:-]{8,128}$/.test(body.playerId)
      ? body.playerId
      : `anon-${crypto.randomUUID()}`;

  const history =
    typeof body.lastVerdict === "string" && body.lastVerdict in HISTORY_LINES
      ? HISTORY_LINES[body.lastVerdict]
      : HISTORY_LINES.none;
  const systemPrompt = config.prompt.replace("{{HISTORY}}", history);

  const payload = {
    interface: "nuance_live",
    personality: {
      persona_id: config.persona,
      system_prompt: systemPrompt,
    },
    interface_setup: {
      delegation: {
        type: "responses",
        responses: {
          model: "default",
          instructions: config.instructions,
          tools: config.tools,
        },
      },
    },
    end_user_id: playerId,
  };

  const res = await fetch("https://api.nuancelabs.ai/session-tokens", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error("Nuance session-tokens failed", res.status, detail);
    return Response.json(
      { error: "upstream", status: res.status, message: detail.slice(0, 500) },
      { status: 502 },
    );
  }

  const data = (await res.json()) as { token: string };
  return Response.json({ token: data.token });
}
