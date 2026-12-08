"use client";

import { useEffect, useState } from "react";
import { sound } from "@/lib/sound";

export function Typewriter({
  text,
  speed = 22,
  delay = 0,
  className = "",
  caret = false,
  onDone,
  sfx = false,
}: {
  text: string;
  speed?: number;
  delay?: number;
  className?: string;
  caret?: boolean;
  onDone?: () => void;
  sfx?: boolean;
}) {
  const [n, setN] = useState(0);

  useEffect(() => {
    let i = 0;
    let timer: ReturnType<typeof setTimeout>;
    const start = setTimeout(function step() {
      i += 1;
      setN(i);
      if (sfx && text[i - 1] !== " ") sound().type();
      if (i < text.length) timer = setTimeout(step, speed + (text[i - 1] === "." ? speed * 6 : 0));
      else onDone?.();
    }, delay);
    return () => {
      clearTimeout(start);
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, speed, delay]);

  const done = n >= text.length;
  return (
    <span className={`${className} ${caret && !done ? "caret" : ""}`}>
      {text.slice(0, n)}
      <span className="invisible">{text.slice(n)}</span>
    </span>
  );
}
