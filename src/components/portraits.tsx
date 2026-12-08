/** Stylized mugshot silhouettes (no real faces). */
export function Silhouette({
  variant = "man",
  className = "",
  chart = true,
}: {
  variant?: "man" | "old" | "woman";
  className?: string;
  chart?: boolean;
}) {
  return (
    <svg viewBox="0 0 120 140" className={className} aria-hidden>
      <defs>
        <linearGradient id={`bg-${variant}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={variant === "old" ? "#3a3a3a" : "#2e3540"} />
          <stop offset="1" stopColor="#0f1114" />
        </linearGradient>
      </defs>
      {chart && <rect width="120" height="140" fill={`url(#bg-${variant})`} />}
      {/* height chart lines */}
      {chart && [20, 40, 60, 80, 100, 120].map((y) => (
        <g key={y}>
          <line x1="0" x2="120" y1={y} y2={y} stroke="#ffffff" strokeOpacity="0.08" />
          <text x="3" y={y - 2} fontSize="6" fill="#ffffff" fillOpacity="0.25" fontFamily="monospace">
            {6 - y / 20}′
          </text>
        </g>
      ))}
      <g fill="#07080a">
        {variant === "woman" ? (
          <>
            <path d="M30 70 C26 30 50 20 60 20 C74 20 96 30 90 72 C92 92 86 104 80 110 L40 110 C34 104 28 92 30 70 Z" fill="#14171b" />
            <path d="M40 54 C40 34 80 32 80 54 C81 64 78 76 72 82 C67 88 53 88 48 82 C42 76 39 64 40 54 Z" />
            <path d="M14 140 C18 108 38 96 60 96 C82 96 102 108 106 140 Z" />
          </>
        ) : variant === "old" ? (
          <>
            <ellipse cx="60" cy="58" rx="22" ry="27" />
            <path d="M14 140 C18 104 38 92 60 92 C82 92 102 104 106 140 Z" />
          </>
        ) : (
          <>
            <path d="M36 52 C36 28 84 26 84 52 C86 60 84 74 78 82 C72 92 48 92 42 82 C36 74 34 60 36 52 Z" />
            <path d="M38 44 C40 26 80 24 84 46 C78 38 66 34 54 36 C46 37 42 40 38 44 Z" fill="#14171b" />
            <path d="M10 140 C14 104 36 94 60 94 C84 94 106 104 110 140 Z" />
          </>
        )}
      </g>
    </svg>
  );
}
