// ─────────────────────────────────────────────────────────────────────────────
// TITLE CLOUD PIXELS · beat 1. White pixels (cells of the 3,000-square grid) in the shape of the
// smoke photo behind the title: wherever the photo is smoke, pixels flicker on and off at
// different opacities, thickest where the smoke is darkest, with broken, gappy edges.
// A slow pattern drifts through them left → right with the smoke, so the cloud of pixels keeps shifting.
// It only animates while its layer ("title-pixels") is on screen. Tune it with the numbers below.
// ─────────────────────────────────────────────────────────────────────────────
/* global gsap */
import { squareGrid as G } from "./data.js?v=74";

const SRC = "darcy/assets/img/smoke-cloud.webp";
const PLACE = { left: 0, top: -33, width: 1920, height: 1146 }; // where the photo sits on the stage: must match the bg-smoke <img> in index.html
const SMOKE = [0.6, 0.3];      // photo brightness (0–1) where smoke starts to count, and how much darker counts as fully dense
const COVER = 0.3;             // how much of the smoke gets pixels (0 = hardly any, 1 = nearly all of it)
const ALPHA = [0.06, 0.6];     // pixel opacity: thinnest smoke → densest smoke
const TWINKLE = 0.45;          // how much each pixel's opacity pulses on its own (0 = steady)
const DRIFT = 35;              // px per second the pattern drifts right, with the smoke
const COLOR = "#ffffff";
const TEXT_CLEAR = { left: 40, top: 230, right: 1200, bottom: 560, fade: 0.3 }; // behind the title + subtitle pixels drop to this share of their opacity (fade: 1 = no clearing)

function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

export function createCloudPixels(canvas) {
  const ctx = canvas.getContext("2d");
  const rand = rng(23);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cells = [];

  // Read the photo once: average its brightness inside each grid cell (smooths out the film grain)
  const img = new Image();
  img.src = SRC;
  img.onload = () => {
    const K = 0.25;                                          // sample at quarter size
    const off = document.createElement("canvas");
    off.width = Math.ceil(1920 * K); off.height = Math.ceil(1080 * K);
    const o = off.getContext("2d", { willReadFrequently: true });
    o.drawImage(img, PLACE.left * K, PLACE.top * K, PLACE.width * K, PLACE.height * K);
    const data = o.getImageData(0, 0, off.width, off.height).data;
    for (let r = 0; r < G.rows; r++) for (let c = 0; c < G.cols; c++) {
      const x = c * G.pitchX, y = r * G.pitchY;
      const x0 = Math.floor(x * K), y0 = Math.floor(y * K), x1 = Math.ceil((x + G.pitchX) * K), y1 = Math.ceil((y + G.pitchY) * K);
      let sum = 0, n = 0;
      for (let yy = y0; yy < Math.min(y1, off.height); yy++) for (let xx = x0; xx < Math.min(x1, off.width); xx++) {
        const i = (yy * off.width + xx) * 4;
        sum += (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255; n++;
      }
      const s = Math.max(0, Math.min(1, (SMOKE[0] - sum / (n || 1)) / SMOKE[1])); // 0 = sky, 1 = densest smoke
      if (s < 0.03) continue;
      const inText = x + G.w > TEXT_CLEAR.left && x < TEXT_CLEAR.right && y + G.h > TEXT_CLEAR.top && y < TEXT_CLEAR.bottom;
      cells.push({ x, y, cx: x + G.w / 2, cy: y + G.h / 2, s, inText, roll: rand(), ph: rand() * Math.PI * 2, rate: 0.6 + rand() * 1.4 });
    }
  };

  function draw(t) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = COLOR;
    const d = t * DRIFT;
    for (const q of cells) {
      // Slow drifting texture: thickens some patches of the cloud and thins others
      const n = 0.5 + 0.25 * Math.sin((q.cx - d) * 0.009 + q.cy * 0.004)
                    + 0.25 * Math.sin((q.cx - d * 0.7) * -0.005 + q.cy * 0.012 + 1.7 + t * 0.2);
      const v = q.s * 1.4 * n ** 1.5;                    // patchy: dense clumps where the pattern is high, gaps where it's low
      if (v < 0.15 + q.roll * (1.2 - COVER)) continue;   // dithered, broken edges: pixels pop on/off
      const pulse = 1 - TWINKLE * 0.5 * (1 + Math.sin(t * q.rate + q.ph));
      const clear = q.inText ? TEXT_CLEAR.fade : 1;
      ctx.globalAlpha = (ALPHA[0] + (ALPHA[1] - ALPHA[0]) * Math.min(1, v)) * pulse * clear;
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
