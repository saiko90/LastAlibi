# Last Alibi

Interrogate an AI suspect face to face. Live video persona powered by the Nuance Labs Nuplex API.

## Run locally

```bash
npm install
cp .env.example .env.local   # then paste your Nuance API key
npm run dev
```

Open http://localhost:3000

## Deploy (Vercel)

Set the environment variable `NUANCE_API_KEY` in the Vercel project settings, then redeploy.
Without it, the site runs in **rehearsal mode** (everything works except the live suspect).

## How it works

- `src/app/api/nuance-token/route.ts` — server route. Mints a Nuplex session token (`POST /session-tokens`) with the suspect's prompt and tools. The API key never reaches the browser.
- `src/lib/cases/silver-ridge.prompt.ts` — the suspect's brief (server only).
- `src/lib/cases/silver-ridge.ts` — public case data: briefing, evidence, questions, verdicts.
- `src/lib/use-interrogation.ts` — client hook around `@nuancelabs/js-sdk`: connects, attaches video, handles tool calls (`log_confession`, `reveal_clue`), slides evidence into the conversation.
- Pages: `/` landing, `/case/silver-ridge` briefing, `/case/silver-ridge/interrogation` the room, `/case/silver-ridge/verdict`.
