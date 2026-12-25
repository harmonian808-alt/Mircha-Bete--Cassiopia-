export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-label="Mircha Bete"
      className="shrink-0"
    >
      <rect width="48" height="48" rx="10" fill="#533426" />
      <g fill="none" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round">
        <path d="M8 37V24l9-8 9 8v13H8Z" />
        <path d="M22 16v-5h18v26H26" />
      </g>
      <path
        fill="#fff"
        d="M15 27h4v10h-4zM31 17h3v3h-3zM31 24h3v3h-3zM31 31h3v3h-3z"
      />
    </svg>
  );
}
