import type { CSSProperties } from "react";

/*
 * Animated line art for the dark brand panel, inspired by the self-drawing
 * line graphics on surge.global. Pure SVG + CSS (no JavaScript, no packages).
 *
 * What happens (all once, finished after about 3.5 seconds):
 *   1. A faint chart grid fades in.
 *   2. A red "surge" line draws itself, stepping upwards.
 *   3. White square markers pop in as the line reaches each bend.
 *   4. A soft white curve draws alongside it.
 *   5. One white glint runs along the red line.
 *
 * Every animation uses `motion-safe:`, so with "reduce motion" turned on
 * the finished drawing is shown straight away.
 * The animations themselves are defined in app/globals.css (section 3c).
 */

// The drawing is made on a 600 × 400 canvas; the SVG scales it to fit.
const VIEWBOX = "0 0 600 400";

// The red line: flat, then two rounded "steps" upward (like a growth chart).
const SURGE_LINE =
  "M 0 330 H 150 C 175 330 185 322 198 304 L 262 214 C 275 196 285 190 308 190 H 392 C 415 190 425 182 438 164 L 502 74 C 515 56 525 50 548 50 H 600";

// The softer white curve underneath it.
const SOFT_CURVE = "M 0 365 C 120 365 160 305 240 295 S 360 300 420 255 S 520 145 600 125";

// Heights of the faint horizontal grid lines.
const GRID_LINES_Y = [90, 170, 250, 330];

// Square markers at the bends of the red line.
// `delayMs` is tuned by eye so each one pops in as the line reaches it.
const MARKERS = [
  { x: 150, y: 330, delayMs: 440 },
  { x: 308, y: 190, delayMs: 680 },
  { x: 392, y: 190, delayMs: 800 },
  { x: 548, y: 50, delayMs: 1360 },
];
const MARKER_SIZE = 10;

// Timings (milliseconds after the page loads)
const SURGE_LINE_DELAY_MS = 300;
const SOFT_CURVE_DELAY_MS = 600;
const GLINT_DELAY_MS = 2100; // starts once the red line has finished drawing

/** Small helper: delay(300) gives { animationDelay: "300ms" } for the style prop. */
function delay(ms: number): CSSProperties {
  return { animationDelay: `${ms}ms` };
}

type SurgeLineArtProps = {
  className?: string;
};

export function SurgeLineArt({ className = "" }: SurgeLineArtProps) {
  return (
    <svg
      viewBox={VIEWBOX}
      fill="none"
      aria-hidden="true" // purely decorative: screen readers skip it
      focusable="false"
      // The mask fades the drawing out towards the left, so the lines "emerge" from the dark.
      className={`[mask-image:linear-gradient(to_right,transparent,black_35%)] ${className}`}
    >
      {/* 1. Faint grid */}
      {GRID_LINES_Y.map((y, index) => (
        <line
          key={y}
          x1="0"
          x2="600"
          y1={y}
          y2={y}
          strokeWidth="1"
          className="stroke-panel-foreground/10 motion-safe:animate-fade-in"
          style={delay(index * 120)}
        />
      ))}

      {/* 4. Soft white curve (drawn first so it sits behind the red line) */}
      <path
        d={SOFT_CURVE}
        pathLength={1}
        strokeDasharray="1 1"
        strokeWidth="2"
        strokeLinecap="round"
        className="stroke-panel-foreground/30 motion-safe:animate-draw-line"
        style={delay(SOFT_CURVE_DELAY_MS)}
      />

      {/* 2. Red surge line */}
      <path
        d={SURGE_LINE}
        pathLength={1}
        strokeDasharray="1 1"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-panel-accent motion-safe:animate-draw-line"
        style={delay(SURGE_LINE_DELAY_MS)}
      />

      {/* 3. Square markers. transform-box makes them grow from their own centre. */}
      {MARKERS.map((marker) => (
        <rect
          key={`${marker.x}-${marker.y}`}
          x={marker.x - MARKER_SIZE / 2}
          y={marker.y - MARKER_SIZE / 2}
          width={MARKER_SIZE}
          height={MARKER_SIZE}
          className="origin-center fill-panel-foreground [transform-box:fill-box] motion-safe:animate-pop-in"
          style={delay(marker.delayMs)}
        />
      ))}

      {/* 5. White glint running along the red line (hidden entirely when motion is reduced) */}
      <path
        d={SURGE_LINE}
        pathLength={1}
        strokeDasharray="0.08 1.1"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-panel-foreground motion-safe:animate-surge-pulse motion-reduce:hidden"
        style={delay(GLINT_DELAY_MS)}
      />
    </svg>
  );
}
