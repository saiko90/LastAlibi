"use client";

import { motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { sound, type Scene } from "@/lib/sound";

function useMuted() {
  return useSyncExternalStore(
    (cb) => sound().subscribe(cb),
    () => sound().muted,
    () => false,
  );
}

/** Sets the ambient scene for the current page. */
export function useSoundScene(scene: Scene) {
  useEffect(() => {
    sound().setScene(scene);
  }, [scene]);
}

export function SoundToggle({ className = "" }: { className?: string }) {
  const muted = useMuted();
  return (
    <button
      type="button"
      onClick={() => sound().toggle()}
      aria-label={muted ? "Turn sound on" : "Turn sound off"}
      title={muted ? "Sound off" : "Sound on"}
      className={`flex h-9 items-center gap-2 border border-white/15 bg-black/60 px-3 font-mono text-[10px] tracking-[0.25em] text-zinc-300 backdrop-blur transition hover:border-lamp/60 hover:text-lamp ${className}`}
    >
      <span className="flex h-3 items-end gap-[2px]">
        {[0, 1, 2, 3].map((i) => (
          <motion.span
            key={i}
            className="w-[2px] bg-current"
            animate={muted ? { height: 2 } : { height: [3, 10 - i * 2, 4, 9 - i, 3] }}
            transition={muted ? { duration: 0.2 } : { duration: 0.9 + i * 0.15, repeat: Infinity }}
          />
        ))}
      </span>
      {muted ? "SOUND OFF" : "SOUND ON"}
    </button>
  );
}

/** Floating toggle on every page except the interrogation room (which has its own). */
export function GlobalSoundToggle() {
  const path = usePathname();
  if (path?.endsWith("/interrogation")) return null;
  return <SoundToggle className="fixed bottom-4 left-4 z-[60]" />;
}
