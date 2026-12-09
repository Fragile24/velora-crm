export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-sm font-semibold text-[var(--accent-foreground)] ${className}`}
    >
      V
    </span>
  );
}
