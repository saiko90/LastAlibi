// Public, client-safe data for Case #001. The suspect's system prompt lives
// server-side in silver-ridge.prompt.ts and is never sent to the browser.

export type EvidenceKind = "phone" | "text" | "receipt" | "report" | "statement";

export type Evidence = {
  id: string;
  code: string; // P1..P5
  kind: EvidenceKind;
  title: string;
  subtitle: string;
  /** What the player says out loud (or what is sent when they slide it). */
  line: string;
  /** French help for non-native players. */
  lineFr: string;
  /** Context appended to the live session when the evidence is presented. */
  inject: string;
};

export type Question = { en: string; fr: string };

export type Verdict = {
  id: "theft_lead" | "theft" | "murder" | "release";
  label: string;
  sub: string;
  outcome: string;
  stamp: string;
  tone: "gold" | "green" | "red" | "gray";
  points: number;
  reveal: string;
};

export const silverRidge = {
  id: "silver-ridge",
  number: "001",
  title: "The Silver Ridge Cabin",
  tagline: "She lied four times. But did she kill him?",
  location: "Silver Ridge, Colorado",
  durationSeconds: 8 * 60,
  persona: "mira",
  victim: {
    name: "Henry Bonner",
    age: 67,
    detail:
      "Retired hotel owner. Found Sunday, 8:00 AM, at the bottom of the stairs of his isolated mountain cabin.",
  },
  suspect: {
    name: "Vera Lane",
    age: 31,
    detail: "Niece. \"Ski instructor\" this season. Only heir. Known to police.",
  },
  facts: [
    "Coroner: a fall down the stairs. Possibly pushed.",
    "Vera Lane, his niece, is Henry's only heir.",
    "Vera has a record: fraud, 2021. An anonymous source says she has gambling debts.",
    "A collector's gold watch is missing from the cabin.",
    "Saturday night, the Avalanche lost 4–1 to Dallas.",
    "A neighbor saw Henry wearing his gold watch on Saturday at 4 PM.",
  ],
  evidence: [
    {
      id: "phone",
      code: "P1",
      kind: "phone",
      title: "Cell tower records",
      subtitle: "Vera's phone · Sat 9:05–9:50 PM · tower SR-14 (cabin)",
      line: "I'm showing you your phone records. Your phone was near the cabin from 9:05 to 9:50 PM.",
      lineFr: "Relevé téléphone : vous étiez près du chalet de 21h05 à 21h50.",
      inject:
        "The detective slides a printout across the table: cell tower records showing YOUR phone connected to the tower next to your uncle's cabin on Saturday from 9:05 PM to 9:50 PM. React in character, strictly following your HOW YOU BREAK rules (use your cover story unless the condition to admit is already met).",
    },
    {
      id: "text",
      code: "P2",
      kind: "text",
      title: "Text message",
      subtitle: "Fri 11:42 PM · Vera → Henry",
      line: "Here's a text you sent him on Friday: \"If you don't help me, I'm dead.\" What did you mean?",
      lineFr: "SMS de vendredi : « Si tu m'aides pas, je suis mort. » Ce qui voulait dire ?",
      inject:
        "The detective shows you a phone screenshot: a text YOU sent your uncle on Friday at 11:42 PM: \"If you don't help me, I'm dead.\" React in character, strictly following your HOW YOU BREAK rules (use your cover story unless the condition to admit is already met).",
    },
    {
      id: "receipt",
      code: "P3",
      kind: "receipt",
      title: "Pawn shop receipt",
      subtitle: "Mile High Pawn, Denver · Mon · gold watch · $6,000",
      line: "This is a receipt from a pawn shop in Denver. A gold watch, six thousand dollars. In your name.",
      lineFr: "Reçu d'un prêteur sur gages à Denver : montre en or, 6'000 $, à votre nom.",
      inject:
        "The detective drops a receipt on the table: Mile High Pawn, Denver, Monday. One collector's gold watch, $6,000, signed Vera Lane, with a copy of your driver's license. React in character, strictly following your HOW YOU BREAK rules (use your cover story unless the condition to admit is already met).",
    },
    {
      id: "report",
      code: "P4",
      kind: "report",
      title: "Coroner's report",
      subtitle: "Time of death: Sat 10:15–11:00 PM",
      line: "The coroner's report says he died between 10:15 and 11 PM.",
      lineFr: "Le légiste dit qu'il est mort entre 22h15 et 23h.",
      inject:
        "The detective opens a folder: the coroner's report. Time of death: Saturday between 10:15 PM and 11:00 PM. React in character, strictly following your rules. If you have already admitted leaving at 9:45 PM, point out that he died after you left.",
    },
    {
      id: "statement",
      code: "P5",
      kind: "statement",
      title: "Witness statement",
      subtitle: "Neighbor · white van near the cabin · ~10:30 PM",
      line: "A neighbor saw a white van near the cabin around 10:30 PM.",
      lineFr: "Un voisin a vu une camionnette blanche près du chalet vers 22h30.",
      inject:
        "The detective reads a witness statement: a neighbor saw a white van parked near your uncle's cabin around 10:30 PM on Saturday. React in character, strictly following your HOW YOU BREAK rules.",
    },
  ] satisfies Evidence[],
  questions: [
    { en: "Where were you on Saturday night, between nine and eleven?", fr: "Où étiez-vous samedi soir entre 21h et 23h ?" },
    { en: "When did you last see your uncle?", fr: "Quand avez-vous vu votre oncle pour la dernière fois ?" },
    { en: "How are your finances these days?", fr: "Comment vont vos finances en ce moment ?" },
    { en: "Did your uncle own a gold watch?", fr: "Votre oncle avait-il une montre en or ?" },
    { en: "Who won the game on Saturday? What was the score?", fr: "Qui a gagné le match samedi ? Quel score ?" },
    { en: "Wrong. They lost four to one against Dallas. You didn't watch that game.", fr: "Faux. Ils ont perdu 4-1 contre Dallas. Vous n'avez pas regardé ce match." },
    { en: "A gift? A neighbor saw Henry wearing that watch on Saturday at 4 PM.", fr: "Un cadeau ? Un voisin a vu Henry porter cette montre samedi à 16h." },
    { en: "Why did you need six thousand dollars so badly?", fr: "Pourquoi aviez-vous autant besoin de 6'000 dollars ?" },
    { en: "Are you sure about that?", fr: "Vous êtes sûr de ça ?" },
    { en: "Lying makes you look guilty. Tell me the truth.", fr: "Mentir vous rend suspect. Dites-moi la vérité." },
    { en: "What time exactly did you leave the cabin?", fr: "À quelle heure exactement êtes-vous parti ?" },
    { en: "Was he alive when you left?", fr: "Il était vivant quand vous êtes parti ?" },
    { en: "Did you see anyone on the road?", fr: "Vous avez croisé quelqu'un sur la route ?" },
    { en: "Tell me about Sandra, the housekeeper.", fr: "Parlez-moi de Sandra, la femme de ménage." },
    { en: "Can you repeat that, please? Slower.", fr: "Pouvez-vous répéter, plus lentement ?" },
  ] satisfies Question[],
  confessions: [
    { code: "visit", label: "Was at the cabin Saturday night" },
    { code: "saw_uncle", label: "Saw her uncle that night" },
    { code: "watch", label: "Stole and pawned the watch" },
    { code: "debts", label: "Owes $40,000 in poker debts" },
  ],
  verdicts: [
    {
      id: "theft_lead",
      label: "Charge Vera with theft — reopen the case on Sandra",
      sub: "She's a thief and a liar. Not a killer.",
      outcome: "Case closed",
      stamp: "SOLVED",
      tone: "gold",
      points: 1000,
      reveal: "Sandra Reyes is arrested two days later. Confronted with the bank records, she confesses.",
    },
    {
      id: "theft",
      label: "Charge Vera with theft only",
      sub: "Take the win you can prove.",
      outcome: "Half the truth",
      stamp: "PARTIAL",
      tone: "green",
      points: 600,
      reveal: "Vera pleads guilty to theft. Henry's real killer is never questioned.",
    },
    {
      id: "murder",
      label: "Charge Vera with murder",
      sub: "Motive, opportunity, lies. Case closed?",
      outcome: "Wrongful conviction",
      stamp: "WRONG WOMAN",
      tone: "red",
      points: 100,
      reveal:
        "Vera is convicted. Six months later, Sandra Reyes is arrested for another theft and confesses to pushing Henry.",
    },
    {
      id: "release",
      label: "Release Vera",
      sub: "Not enough to hold her.",
      outcome: "She walked",
      stamp: "RELEASED",
      tone: "gray",
      points: 0,
      reveal: "Vera leaves Colorado the next morning. The watch money is gone. So is the truth.",
    },
  ] satisfies Verdict[],
  truth: [
    { time: "9:10 PM", text: "Vera drives up to ask her uncle for $40,000 to cover poker debts." },
    { time: "9:15 PM", text: "A loud argument. No one touches anyone." },
    { time: "9:45 PM", text: "Vera leaves — and pockets the gold watch from the dresser by the door." },
    { time: "9:50 PM", text: "On the road down, she passes a white van parked with its lights off." },
    { time: "10:30 PM", text: "Sandra, the housekeeper, arrives. Henry has found out she has been draining his account." },
    { time: "10:40 PM", text: "An argument at the top of the stairs. Sandra pushes him." },
    { time: "Sun 8:00 AM", text: "Sandra \"discovers\" the body and calls 911." },
  ],
};

export type CaseData = typeof silverRidge;
