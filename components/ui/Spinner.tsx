type SpinnerProps = {
  className?: string;
};

/**
 * A small spinning circle shown inside buttons while something is loading.
 * It is hidden from screen readers; the button text ("Signing in…") explains what is happening.
 * `motion-safe:` means it only spins if the user hasn't asked their device to reduce motion.
 */
export function Spinner({ className = "size-5" }: SpinnerProps) {
  return (
    <svg
      className={`motion-safe:animate-spin ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
        className="opacity-25"
      />
      <path
        d="M22 12a10 10 0 0 0-10-10"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
