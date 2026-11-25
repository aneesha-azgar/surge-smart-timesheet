type SurgeLogoProps = {
  className?: string;
};

/**
 * PLACEHOLDER logo: the word "surge" in Inter Tight 600.
 *
 * When we get the official logo, replace the <span> below with the SVG
 * (use fill="currentColor" so it stays white on the dark panel and black on white),
 * and give it role="img" with aria-label="Surge". Every page using <SurgeLogo /> updates automatically.
 */
export function SurgeLogo({ className = "" }: SurgeLogoProps) {
  return (
    <span className={`font-display font-semibold tracking-tight lowercase ${className}`}>
      surge
    </span>
  );
}
