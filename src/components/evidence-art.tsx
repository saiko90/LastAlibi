import type { Evidence } from "@/lib/cases/silver-ridge";

/** Physical-looking prop for each piece of evidence. Sized by its parent's width. */
export function EvidenceArt({ ev, shown = false }: { ev: Evidence; shown?: boolean }) {
  const stamp = shown && (
    <span className="absolute right-1 top-1 rotate-[14deg] border-2 border-blood px-1 font-display text-[11px] tracking-widest text-blood">
      SHOWN
    </span>
  );

  switch (ev.kind) {
    case "phone":
      return (
        <div className="relative aspect-[9/16] w-full rounded-[14%/8%] border border-zinc-600 bg-gradient-to-b from-zinc-800 to-black p-[6%] shadow-[0_10px_20px_rgba(0,0,0,0.7)]">
          <div className="mx-auto mb-[6%] h-[2%] w-1/3 rounded-full bg-zinc-700" />
          <div className="scanlines h-[88%] overflow-hidden rounded-[6%] bg-[#0b1a17] p-[8%] font-mono text-[7px] leading-tight text-mint sm:text-[8px]">
            <p className="text-[8px] text-white/80 sm:text-[9px]">TOWER SR-14</p>
            <p className="mt-1 opacity-60">MSISDN ••• 4471</p>
            <div className="mt-2 space-y-[3px]">
              {["21:05 ATTACH", "21:12 DATA", "21:27 DATA", "21:41 SMS", "21:50 DETACH"].map((l) => (
                <p key={l} className="border-l border-mint/50 pl-1">{l}</p>
              ))}
            </div>
          </div>
          {stamp}
        </div>
      );
    case "text":
      return (
        <div className="relative bg-white p-[7%] pb-[22%] shadow-[0_10px_20px_rgba(0,0,0,0.6)]">
          <div className="aspect-square w-full bg-gradient-to-b from-zinc-900 to-zinc-800 p-[8%]">
            <p className="font-mono text-[7px] text-zinc-500">FRI 11:42 PM</p>
            <div className="ml-auto mt-2 w-[85%] rounded-xl rounded-br-sm bg-sky-500 px-2 py-1.5 text-[8px] font-medium leading-tight text-white sm:text-[10px]">
              If you don&apos;t help me, I&apos;m dead.
            </div>
            <p className="mt-1 text-right font-mono text-[6px] text-zinc-500">Delivered</p>
          </div>
          <p className="absolute bottom-[5%] left-0 right-0 text-center font-type text-[9px] text-zinc-700 sm:text-[11px]">exhibit B</p>
          {stamp}
        </div>
      );
    case "receipt":
      return (
        <div
          className="relative bg-[#f3efe4] px-[10%] pb-[14%] pt-[10%] font-mono text-[7px] leading-snug text-zinc-800 shadow-[0_10px_20px_rgba(0,0,0,0.6)] sm:text-[8px]"
          style={{
            clipPath:
              "polygon(0 0,100% 0,100% 96%,92% 100%,84% 96%,76% 100%,68% 96%,60% 100%,52% 96%,44% 100%,36% 96%,28% 100%,20% 96%,12% 100%,4% 96%,0 100%)",
          }}
        >
          <p className="text-center text-[9px] font-semibold sm:text-[10px]">MILE HIGH PAWN</p>
          <p className="text-center opacity-60">DENVER, CO</p>
          <p className="my-1 border-t border-dashed border-zinc-500" />
          <p>MON 10:14</p>
          <p>1x GOLD WATCH</p>
          <p>COLLECTOR, 18K</p>
          <p className="my-1 border-t border-dashed border-zinc-500" />
          <p className="flex justify-between font-semibold"><span>PAID</span><span>$6,000</span></p>
          <p className="mt-2 font-type text-[10px] italic">J. Bonner</p>
          {stamp}
        </div>
      );
    case "report":
      return (
        <div className="folder relative aspect-[4/5] w-full rounded-sm p-[10%] shadow-[0_10px_20px_rgba(0,0,0,0.6)]">
          <div className="absolute -top-[6%] left-[8%] h-[8%] w-[40%] rounded-t bg-[#b88d47]" />
          <p className="font-mono text-[7px] opacity-70 sm:text-[8px]">EL PASO CO. CORONER</p>
          <p className="mt-1 font-display text-lg leading-none sm:text-xl">AUTOPSY</p>
          <div className="paper mt-2 p-[8%] font-mono text-[7px] leading-snug sm:text-[8px]">
            <p>DECEDENT: H. BONNER</p>
            <p>CAUSE: FALL, BLUNT</p>
            <p className="mt-1 font-semibold text-blood">T.O.D. 22:15–23:00</p>
          </div>
          <span className="absolute bottom-[8%] right-[8%] -rotate-12 border-2 border-blood/80 px-1 font-display text-xs tracking-widest text-blood/80">
            CONFIDENTIAL
          </span>
          {stamp}
        </div>
      );
    case "statement":
      return (
        <div
          className="relative aspect-[3/4] w-full bg-[#fbfaf3] p-[10%] shadow-[0_10px_20px_rgba(0,0,0,0.6)]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(to bottom, transparent 0 10px, rgba(70,110,190,0.35) 10px 11px), linear-gradient(90deg, transparent 12%, rgba(220,60,60,0.4) 12% calc(12% + 1px), transparent calc(12% + 1px))",
          }}
        >
          <p className="pl-[8%] font-type text-[8px] leading-[11px] text-indigo-900 sm:text-[9px]">
            Saw a white van parked by the Bonner cabin around 10:30. Lights off. Never seen it before…
          </p>
          <p className="absolute bottom-[8%] right-[10%] font-type text-[9px] text-indigo-900/80">— R. Kowalski</p>
          {stamp}
        </div>
      );
  }
}
