import confetti from "canvas-confetti";

/** Two brand-coloured bursts from the card's top corners, aimed up and inward (O11 §6). Once; never reduced-motion. */
export function celebrate(rect?: DOMRect, rtl = false) {
  const top = rect ? Math.max(0.03, rect.top / window.innerHeight) : 0.2;
  const left = rect ? rect.left / window.innerWidth : 0.2;
  const right = rect ? rect.right / window.innerWidth : 0.8;
  const base = { particleCount: 45, spread: 55, startVelocity: 45, gravity: 1.1, ticks: 120, colors: ["#512195", "#FE4E18", "#11BF9D", "#25D0FE"], zIndex: 5, disableForReducedMotion: true, scalar: 0.9 };
  // start corner fires at 60° (up + inward), end corner at 120°; mirror for RTL
  confetti({ ...base, angle: rtl ? 120 : 60, origin: { x: left, y: top } });
  confetti({ ...base, angle: rtl ? 60 : 120, origin: { x: right, y: top } });
}
