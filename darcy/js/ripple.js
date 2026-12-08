// ─────────────────────────────────────────────────────────────────────────────
// TITLE RIPPLE · beat 1. A cloud of grey pixels (cells of the 3,000-square grid) rising behind the title:
// it comes in from the bottom edge of the screen on the left, sweeps right below the subtitle,
// then turns up the right side of the screen and leaves through the top right, clear of the title.
// The cloud is a chain of soft round puffs drifting up the path, growing as they rise; wherever puffs
// overlap the pixels are denser and lighter, so the edges stay lumpy and broken like a real cloud.
// It only animates while its layer ("title-ripple") is on screen. Tune it with the numbers below.
// ─────────────────────────────────────────────────────────────────────────────
/* global gsap */
import { squareGrid as G } from "./data.js?v=68";

const PATH = [[420, 1200], [800, 700], [1600, 750], [1650, -160]]; // cubic Bézier: start (off the bottom edge), two handles, exit (stage px)
const PUFFS = 22;              // how many puffs are on the path at once
const RADIUS = [105, 120];     // puff radius at the start (base) → at the exit (px); each puff varies ±35% around it
const SPREAD = 80;             // how far puffs wander either side of the path (px), widening as they rise
const SPEED = 70;              // px per second the puffs drift upward
const ALPHA = [0.12, 0.9];     // pixel opacity: thin edge of the cloud → densest middle
const INK = "#fffdf3";         // pixel colour: the same cream as the type (--ink in style.css); only the opacity varies
const COLORS = ["#f3e982", "#b0d9f2", "#2d6485"]; // accent pixels mixed into the white: yellow, light blue, deep blue
const COLOR_SHARE = 0;         // share of the cloud's pixels that are coloured (0 = all white, 1 = all colour), split evenly between COLORS
const COLOR_ALPHA = [0.15, 0.7]; // coloured pixels' opacity, thin edge of the cloud → densest middle

function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

export function createRipple(canvas) {
  const ctx = canvas.getContext("2d");
  const rand = rng(7);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Sample the curve: position, arc length and the normal (for wandering either side of it)
  const pts = [];
  let len = 0;
  const bez = (t, k) => { const u = 1 - t; return u ** 3 * PATH[0][k] + 3 * u * u * t * PATH[1][k] + 3 * u * t * t * PATH[2][k] + t ** 3 * PATH[3][k]; };
  for (let k = 0; k <= 600; k++) {
    const t = k / 600, x = bez(t, 0), y = bez(t, 1);
    if (pts.length) len += Math.hypot(x - pts[pts.length - 1].x, y - pts[pts.length - 1].y);
    pts.push({ x, y, s: len });
  }
  pts.forEach((p, k) => {
    const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)];
    const dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy) || 1;
    p.nx = -dy / m; p.ny = dx / m;
  });
  const at = (s) => pts[Math.max(0, Math.min(pts.length - 1, Math.round((s / len) * (pts.length - 1))))];

  // Puffs: evenly spaced along the path (with jitter), each with its own size, side and wobble
  const loop = len + RADIUS[1] * 2;  // a puff fully clears the top before it comes back in at the left
  const puffs = Array.from({ length: PUFFS }, (_, k) => ({
    s0: (k / PUFFS) * loop + (rand() - 0.5) * (loop / PUFFS),
    side: (rand() * 2 - 1), size: 0.55 + rand() ** 1.5 * 1.0,   // mostly small puffs, a few big billows
    wob: rand() * Math.PI * 2, wobRate: 0.3 + rand() * 0.4,
  }));

  // Grid cells near enough to the path to ever be inside a puff
  const reach = RADIUS[1] * 1.35 + SPREAD * 1.6;
  const cells = [];
  const tintRand = rng(11); // separate dice so the grey pattern stays the same
  for (let r = 0; r < G.rows; r++) for (let c = 0; c < G.cols; c++) {
    const x = c * G.pitchX, y = r * G.pitchY, cx = x + G.w / 2, cy = y + G.h / 2;
    let best = Infinity;
    for (let k = 0; k < pts.length; k += 3) { const p = pts[k]; best = Math.min(best, (p.x - cx) ** 2 + (p.y - cy) ** 2); }
    if (Math.sqrt(best) > reach) continue;
    const t = tintRand();
    cells.push({ x, y, cx, cy, roll: rand(), tint: t < COLOR_SHARE ? COLORS[Math.floor((t / COLOR_SHARE) * COLORS.length)] : null });
  }
  const dens = new Float32Array(cells.length);

  function draw(time) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    dens.fill(0);
    for (const p of puffs) {
      const s = (((p.s0 + time * SPEED) % loop) + loop) % loop - RADIUS[1];
      const f = Math.max(0, Math.min(1, s / len));
      const c = at(s);
      const off = (p.side * 0.8 + 0.35 * Math.sin(p.wob + time * p.wobRate)) * SPREAD * (1.1 + 0.3 * f); // wide at the base, a little wider still at the top
      const px = c.x + c.nx * off, py = c.y + c.ny * off;
      const r = (RADIUS[0] + (RADIUS[1] - RADIUS[0]) * f) * p.size, r2 = r * r;
      for (let i = 0; i < cells.length; i++) {
        const q = cells[i], d2 = (q.cx - px) ** 2 + (q.cy - py) ** 2;
        if (d2 < r2) dens[i] += (1 - d2 / r2) ** 1.5; // soft round puff, densest in its middle
      }
    }
    for (let i = 0; i < cells.length; i++) {
      const q = cells[i];
      // Slow drifting texture: thins some parts of the cloud and thickens others, so it billows
      const n = 0.5 + 0.25 * Math.sin(q.cx * 0.011 + q.cy * 0.007 - time * 0.6)
                    + 0.25 * Math.sin(q.cx * -0.006 + q.cy * 0.014 + time * 0.45 + 1.7);
      const v = Math.min(1, dens[i] * (0.45 + 1.1 * n));
      if (v < q.roll * 0.7 + 0.12) continue;              // dithered, broken edges: pixels pop on/off
      if (q.tint) {                                        // coloured pixel: same colour throughout, opacity rises with density
        ctx.globalAlpha = COLOR_ALPHA[0] + (COLOR_ALPHA[1] - COLOR_ALPHA[0]) * v;
        ctx.fillStyle = q.tint;
      } else {
        ctx.globalAlpha = ALPHA[0] + (ALPHA[1] - ALPHA[0]) * v;
        ctx.fillStyle = INK;
      }
      ctx.fillRect(q.x, q.y, G.w, G.h);
    }
    ctx.globalAlpha = 1;
  }

  const t0 = performance.now();
  gsap.ticker.add(() => {
    if (canvas.style.visibility === "hidden") return; // off screen: skip
    draw(reduced ? 0 : (performance.now() - t0) / 1000);
  });
}
