interface P {
  size?: number;
  className?: string;
}

const paths: Record<string, string> = {
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z",
  candles:
    "M6 3v4M6 15v6M6 7h0a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2 2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM17 3v6M17 17v4M17 9a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2z",
  bot: "M12 8V4H8M12 8h4a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2h4zM4 12H2m20 0h-2M9 13v2m6-2v2M12 4v0",
  pie: "M12 3a9 9 0 1 0 9 9h-9z M12 3v9h9a9 9 0 0 0-9-9z",
  flask: "M9 3h6M10 3v6L5 19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1l-5-10V3M7.5 14h9",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3",
  key: "M15 7a4 4 0 1 1-4 4M11 11l-7 7v3h3l1-1v-2h2v-2h2l1-1",
  menu: "M4 6h16M4 12h16M4 18h16",
  spark: "M13 2 3 14h7l-1 8 10-12h-7z",
  up: "M7 17 17 7M9 7h8v8",
  down: "M7 7l10 10M15 17H7V9",
  x: "M6 6l12 12M18 6 6 18",
  external: "M14 4h6v6M20 4l-9 9M18 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  check: "M20 6 9 17l-5-5",
  shield: "M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z",
  scale: "M12 3v18M7 7l-4 7a3 3 0 0 0 6 0zM17 7l4 7a3 3 0 0 1-6 0zM7 7h10",
  bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.3 1 2.5h6c0-1.2.3-1.8 1-2.5A6 6 0 0 0 12 3z",
  refresh: "M21 12a9 9 0 1 1-3-6.7M21 4v4h-4",
  bolt: "M13 2 3 14h7l-1 8 10-12h-7z",
};

export default function Icon({ name, size = 18, className }: P & { name: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={paths[name] ?? paths.grid} />
    </svg>
  );
}

export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <rect width="100" height="100" rx="22" fill="#111" stroke="rgba(255,255,255,.08)" />
      <path
        d="M18 72 L38 46 L54 60 L82 24"
        fill="none"
        stroke="#3987e5"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="82" cy="24" r="8" fill="#12c04a" />
    </svg>
  );
}
