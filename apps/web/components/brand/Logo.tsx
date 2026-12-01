/** The JackOfAds mark: a brand tile with a "J", over a tinted offset tile. */
export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true" className="shrink-0">
      <rect x="0" y="4" width="28" height="28" rx="8" fill="var(--brand-tint)" />
      <rect x="5" y="1" width="28" height="28" rx="8" fill="var(--brand)" />
      <path d="M22 8v10.5a4.5 4.5 0 0 1-9 0" fill="none" stroke="var(--on-brand)" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}
