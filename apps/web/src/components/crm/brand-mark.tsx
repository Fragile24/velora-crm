export function BrandMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path
        d="M2.25 5.5H8.75L19.25 26.5H12.75L2.25 5.5Z"
        fill="var(--accent)"
      />
      <path
        d="M23.25 5.5H29.75L20.75 23.5L17.5 17L23.25 5.5Z"
        fill="var(--accent)"
        fillOpacity="0.62"
      />
    </svg>
  );
}
