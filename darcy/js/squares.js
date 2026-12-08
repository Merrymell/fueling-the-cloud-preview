// ─────────────────────────────────────────────────────────────────────────────
// SQUARES · the 3,000 squares that run through the piece.
//
// One canvas, 3,000 squares. Each square is the same object all the way through: a grey dot
// in beats 4–5, a tile of the Madison County photo in beat 18, and one data center in the bar charts.
//
// A FORMATION is where every square should be (position, size, opacity, grey vs. photo).
// Beats name a formation; a transition morphs from wherever the squares are now to it.
// Each square has its own delay, so "stagger" controls ripples, rain, scatter and so on.
// ─────────────────────────────────────────────────────────────────────────────
import { squareGrid as G, madisonPhotoRect as P, ownersLayout as OL, ownersPairedLayout as OPL, ownerTiles, ownersBySites, ownersByPower, ownerTilesFor, unitTileCount, usersLayout as UL, usersBySites, userPowerShift,
         owners, users, cloudSquares, cloudFraming as CF, cloudPixelCoverage } from "./data.js?v=74";

const N = G.cols * G.rows; // 3000
const HIGHLIGHT = "#b0d9f2"; // outline for sites at 0 MW (not yet operational): light blue
const GREYS = ["#363636", "#4f4f4f", "#585858", "#666666", "#7b7b7b", "#9e9e9e", "#b5b5b5", "#d9d9d9", "#d9d9d9"];

// Small seeded RNG so the grey pattern is the same on every load
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

export function createSquares(canvas, photo, frame4Cells) {
  const ctx = canvas.getContext("2d");
  const rand = rng(42);

  // Per-square fixed properties
  const gx = new Float32Array(N), gy = new Float32Array(N);
  const grey = new Array(N);
  const sx = new Float32Array(N), sy = new Float32Array(N), sw = new Float32Array(N), sh = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const c = i % G.cols, r = Math.floor(i / G.cols);
    gx[i] = c * G.pitchX; gy[i] = r * G.pitchY;
    grey[i] = GREYS[Math.floor(rand() * GREYS.length)];
  }
  // Photo tile each square carries (cut from the beat-17 photo placement)
  function computeTiles() {
    const kx = photo.naturalWidth / P.w, ky = photo.naturalHeight / P.h;
    for (let i = 0; i < N; i++) {
      sx[i] = (gx[i] - P.x) * kx; sy[i] = (gy[i] - P.y) * ky;
      sw[i] = G.w * kx; sh[i] = G.h * ky;
    }
  }
  if (photo.complete && photo.naturalWidth) computeTiles(); else photo.addEventListener("load", computeTiles);

  // Chart tiles: each square in the bar charts shows its own satellite crop of a data center,
  // the same images in the same order as the Figma stacks (darcy/assets/img/unit, see ownerTiles in data.js).
  const units = Array.from({ length: unitTileCount }, (_, k) => {
    const im = new Image();
    im.src = `darcy/assets/img/unit/u${String(k).padStart(2, "0")}.jpg`;
    im.addEventListener("load", () => render());
    return im;
  });
  const tileOf = new Uint8Array(N);   // which unit tile square i shows

  // Animated state per square: x, y, w, h, alpha, tex (-1 = cloud pixel colour, 0 = grey fill, 1 = Madison photo tile, 2 = chart tile), highlight (0–1 outline)
  const F = 7;
  const cur = new Float32Array(N * F), from = new Float32Array(N * F), to = new Float32Array(N * F);
  const delay = new Float32Array(N);

  const frame4 = new Set(frame4Cells.map(([c, r]) => r * G.cols + c));

  // Cloud squares (beat 3) → nearest grid cell, so they snap into the grid in beat 4
  const cloudIdx = cloudSquares.map(([x, y, s]) => {
    const c = Math.min(G.cols - 1, Math.max(0, Math.round((x + s / 2 - G.w / 2) / G.pitchX)));
    const r = Math.min(G.rows - 1, Math.max(0, Math.round((y + s / 2 - G.h / 2) / G.pitchY)));
    return r * G.cols + c;
  });
  // Resolve duplicates by walking to the next free cell
  const usedCloud = new Set();
  cloudIdx.forEach((v, k) => { while (usedCloud.has(v)) v = (v + 1) % N; usedCloud.add(v); cloudIdx[k] = v; });
  // Cloud squares keep their Figma colour when they join the grid
  cloudIdx.forEach((i, k) => (grey[i] = cloudSquares[k][3]));
  const greyRGB = grey.map((h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)));

  // Pixelated cloud (beat 3): each grid cell becomes a flat block of the cloud photo's average colour there.
  // Every block fills its grid cell edge to edge, flush with its neighbours (no gaps).
  // Together they read as a low-res version of the photo.
  const pix = new Uint8ClampedArray(N * 3);
  // Only cells over the cloud pixelate (plus a fringe that thins out into the sky); open sky shows the photo.
  const pixOn = new Uint8Array(N), pixAllowed = new Uint8Array(N), pixRoll = new Float32Array(N);
  for (let i = 0; i < N; i++) { pixAllowed[i] = rand() < cloudPixelCoverage ? 1 : 0; pixRoll[i] = rand(); }
  cloudIdx.forEach((i) => (pixAllowed[i] = 0)); // those 41 float at their Figma spots instead
  const SKY = [125, 175];                 // cell brightness inside this range = plain sky
  const FRINGE = [1, 1, 0.45, 0.15];      // chance a cell pixelates at 0, 1, 2, 3 cells from the cloud
  // Blocks fill their whole cell, flush with their neighbours (no gaps); +0.6 px hides hairline seams
  const PW = G.pitchX + 0.6, PH = G.pitchY + 0.6;
  const pixX = (i) => gx[i] - (G.pitchX - G.w) / 2;
  const pixY = (i) => gy[i] - (G.pitchY - G.h) / 2;
  // No block may overlap one of the 41 Figma squares (that would make an irregular shape)
  for (let i = 0; i < N; i++) {
    if (!pixAllowed[i]) continue;
    const x = pixX(i), y = pixY(i);
    for (const [cx0, cy0, cs] of cloudSquares) {
      if (x < cx0 + cs + 2 && x + PW > cx0 - 2 && y < cy0 + cs + 2 && y + PH > cy0 - 2) { pixAllowed[i] = 0; break; }
    }
  }
  let pixReady = false;
  const cloudImg = new Image();
  cloudImg.src = "darcy/assets/img/cloud.jpg";
  cloudImg.addEventListener("load", () => {
    const c = document.createElement("canvas"); c.width = 1920; c.height = 1080;
    const g = c.getContext("2d");
    g.drawImage(cloudImg, CF.x, CF.y, CF.w * CF.scale, CF.h * CF.scale);
    const img = g.getImageData(0, 0, 1920, 1080).data;
    for (let i = 0; i < N; i++) {
      const x0 = Math.max(0, Math.floor(gx[i] - (G.pitchX - G.w) / 2)), y0 = Math.max(0, Math.floor(gy[i] - (G.pitchY - G.h) / 2));
      const x1 = Math.min(1920, Math.ceil(x0 + G.pitchX)), y1 = Math.min(1080, Math.ceil(y0 + G.pitchY));
      let r = 0, gg = 0, b = 0, n = 0;
      for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) {
        const o = (y * 1920 + x) * 4; r += img[o]; gg += img[o + 1]; b += img[o + 2]; n++;
      }
      if (n) { pix[i * 3] = r / n; pix[i * 3 + 1] = gg / n; pix[i * 3 + 2] = b / n; }
    }
    // Cloud cells: darker or brighter than the sky. Then distance (in cells) from each cell to the cloud.
    const dist = new Uint8Array(N).fill(255);
    for (let i = 0; i < N; i++) {
      const l = (pix[i * 3] + pix[i * 3 + 1] + pix[i * 3 + 2]) / 3;
      if (l < SKY[0] || l > SKY[1]) dist[i] = 0;
    }
    for (let pass = 1; pass < FRINGE.length; pass++) {
      for (let i = 0; i < N; i++) {
        if (dist[i] !== pass - 1) continue;
        const c = i % G.cols, r = (i / G.cols) | 0;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          const cc = c + dc, rr = r + dr;
          if (cc < 0 || rr < 0 || cc >= G.cols || rr >= G.rows) continue;
          const j = rr * G.cols + cc;
          if (dist[j] > pass) dist[j] = pass;
        }
      }
    }
    for (let i = 0; i < N; i++) pixOn[i] = pixAllowed[i] && dist[i] < FRINGE.length && pixRoll[i] < FRINGE[dist[i]] ? 1 : 0;
    pixReady = true;
    // If the page opened straight onto the pixelated cloud, place the pixels now that they're known
    if (current === "cloud-pixels" && !running) api.set("cloud-pixels"); else render();
  });

  // Chart slots → which squares fly there (greedy: nearest square to each slot)
  function slots(layout, data, tiles) {
    const out = [];
    data.forEach((d, k) => {
      // Operational sites stack from the bottom; sites at 0 MW (d.zero) sit on top of each stack
      for (let s = 0; s < d.sites; s++) {
        out.push({ d, n: s, x: layout.ox + layout.sqX + k * layout.step,
                   y: layout.oy + layout.sqBottomTop - s * layout.sqPitch, size: layout.sq,
                   zero: s >= d.sites - (d.zero || 0),
                   tile: tiles ? tiles[k][s % tiles[k].length] : (k * 11 + s * 3) % unitTileCount });
      }
    });
    return out;
  }
  function assign(slotList, pool) {
    const taken = new Set(); const map = [];
    for (const s of slotList) {
      let best = -1, bd = Infinity;
      for (const i of pool) {
        if (taken.has(i)) continue;
        const d = (gx[i] - s.x) ** 2 + (gy[i] - s.y) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
      taken.add(best); map.push([best, s]);
    }
    return map;
  }
  const allIdx = Array.from({ length: N }, (_, i) => i);
  const ownerMap = assign(slots(OL, ownersBySites, ownerTilesFor(ownersBySites)), allIdx);   // beat 19: most sites first
  // Beats 20–23: the same squares, each company's stack moved to its place in power order
  const pairedSlot = new Map(slots(OPL, ownersByPower, ownerTilesFor(ownersByPower)).map((p) => [`${p.d.name}#${p.n}`, p]));
  const ownerPairedMap = ownerMap.map(([i, s]) => [i, pairedSlot.get(`${s.d.name}#${s.n}`)]);
  const userMap = assign(slots(UL, usersBySites), ownerMap.map(([i]) => i));          // beats 24–24c: most sites first
  const userPowerMap = userMap.map(([i, s]) => [i, { ...s, x: s.x + userPowerShift(s.d) }]); // 25–25b: same stacks, power order

  // ── Formations ─────────────────────────────────────────────────────────────
  // Each fills `to` for every square. Hidden squares (alpha 0) stay where they are unless noted.
  function putTile(i, s, hl = 0) { tileOf[i] = s.tile; put(i, s.x, s.y, s.size, s.size, 1, 2, hl); }
  function put(i, x, y, w, h, a, t, hl = 0) {
    const o = i * F; to[o] = x; to[o + 1] = y; to[o + 2] = w; to[o + 3] = h; to[o + 4] = a; to[o + 5] = t; to[o + 6] = hl;
  }
  function atGrid(i, a, t) { put(i, gx[i], gy[i], G.w, G.h, a, t); }
  function keepHidden(i) { const o = i * F; put(i, cur[o], cur[o + 1], cur[o + 2], cur[o + 3], 0, cur[o + 5]); }

  const formations = {
    none() { for (let i = 0; i < N; i++) keepHidden(i); },
    grid() { for (let i = 0; i < N; i++) atGrid(i, 1, 0); },
    scatter() { for (let i = 0; i < N; i++) atGrid(i, frame4.has(i) ? 1 : 0, 0); },
    satellite() { for (let i = 0; i < N; i++) atGrid(i, 1, 1); },
    cloud(hidden = false) {
      for (let i = 0; i < N; i++) atGrid(i, 0, 0);
      cloudIdx.forEach((i, k) => {
        const [x, y, s] = cloudSquares[k];
        put(i, x, y, s, s, hidden ? 0 : 1, 0);
      });
    },
    "cloud-hidden"() { formations.cloud(true); },
    "cloud-pixels"() {
      formations.cloud();
      for (let i = 0; i < N; i++) if (pixOn[i]) put(i, pixX(i), pixY(i), PW, PH, 1, -1);
    },
    owners() {
      for (let i = 0; i < N; i++) keepHidden(i);
      for (const [i, s] of ownerMap) putTile(i, s);
    },
    "owners-paired"() {
      for (let i = 0; i < N; i++) keepHidden(i);
      for (const [i, s] of ownerPairedMap) putTile(i, s);
    },
    users() {
      for (let i = 0; i < N; i++) keepHidden(i);
      for (const [i, s] of userMap) putTile(i, s);
    },
    "users-mw"() {
      for (let i = 0; i < N; i++) keepHidden(i);
      for (const [i, s] of userPowerMap) putTile(i, s);
    },
    // Same stacks, with the sites at 0 MW outlined (beats 22–23 and 24–25 variants)
    "owners-zero"() {
      for (let i = 0; i < N; i++) keepHidden(i);
      for (const [i, s] of ownerPairedMap) putTile(i, s, s.zero ? 1 : 0);
    },
    "users-zero"() {
      for (let i = 0; i < N; i++) keepHidden(i);
      for (const [i, s] of userMap) putTile(i, s, s.zero ? 1 : 0);
    },
  };

  // ── Stagger: per-square delay in 0..1 ─────────────────────────────────────
  // from: "random" | "start" | "end" | "center" | "small" (smallest target size first) |
  //       "edges" (frame edges first, filling inward) | [x, y] (stage px)
  // axis: "x" | "y" to sweep in one direction ; jitter: 0–1 random spread added on top (for "small")
  function computeDelays(st = {}) {
    const from = st.from ?? "random";
    let max = 0;
    for (let i = 0; i < N; i++) {
      const o = i * F; const x = cur[o], y = cur[o + 1];
      let d;
      if (from === "random") d = rand();
      else if (from === "small") d = Math.sqrt(to[o + 2]) + rand() * (st.jitter ?? 0.5) * 4;
      else if (from === "edges") {
        // Distance (0–0.5) from the nearest frame edge, measured at the square's destination
        const tx = (to[o] + to[o + 2] / 2) / 1920, ty = (to[o + 1] + to[o + 3] / 2) / 1080;
        d = Math.min(tx, 1 - tx, ty, 1 - ty) + rand() * (st.jitter ?? 0.15);
      }
      else if (from === "start") d = i / N;
      else if (from === "end") d = 1 - i / N;
      else {
        const [px, py] = from === "center" ? [960, 540] : from;
        d = st.axis === "x" ? Math.abs(x - px) : st.axis === "y" ? Math.abs(y - py) : Math.hypot(x - px, y - py);
      }
      delay[i] = d; if (d > max) max = d;
    }
    if (from !== "random" && max > 0) for (let i = 0; i < N; i++) delay[i] /= max;
  }

  // ── Render ────────────────────────────────────────────────────────────────
  let scale = 1;
  function resize(stageScale) {
    scale = Math.min(2, stageScale * (window.devicePixelRatio || 1));
    canvas.width = Math.round(1920 * scale); canvas.height = Math.round(1080 * scale);
    render();
  }
  function render() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, 1920, 1080);
    const photoReady = photo.complete && photo.naturalWidth > 0;
    for (let i = 0; i < N; i++) {
      const o = i * F; const a = cur[o + 4];
      if (a < 0.004) continue;
      const x = cur[o], y = cur[o + 1], w = cur[o + 2], h = cur[o + 3];
      let t = cur[o + 5];
      if (!photoReady && t > 0) t = t > 1 ? 2 : 0;
      if (t < 0) {
        // tex -1→0: cloud pixel colour → grey
        const u = pixReady ? Math.min(1, -t) : 0, q = greyRGB[i];
        ctx.globalAlpha = a;
        ctx.fillStyle = `rgb(${q[0] + (pix[i * 3] - q[0]) * u},${q[1] + (pix[i * 3 + 1] - q[1]) * u},${q[2] + (pix[i * 3 + 2] - q[2]) * u})`;
        ctx.fillRect(x, y, w, h);
        continue;
      }
      // tex 0→1: grey fill → Madison tile; 1→2: Madison tile → chart tile
      const tg = t < 1 ? 1 - t : 0, tp = t < 1 ? t : 2 - t, tc = t > 1 ? t - 1 : 0;
      if (tg > 0.001) { ctx.globalAlpha = a * tg; ctx.fillStyle = grey[i]; ctx.fillRect(x, y, w, h); }
      if (tp > 0.001) { ctx.globalAlpha = a * tp; ctx.drawImage(photo, sx[i], sy[i], sw[i], sh[i], x, y, w, h); }
      if (tc > 0.001) {
        const u = units[tileOf[i]];
        ctx.globalAlpha = a * tc;
        if (u.complete && u.naturalWidth) ctx.drawImage(u, x, y, w, h); else { ctx.fillStyle = grey[i]; ctx.fillRect(x, y, w, h); }
      }
      const hl = cur[o + 6];
      if (hl > 0.01) {
        ctx.globalAlpha = a * hl * 0.55; ctx.fillStyle = "#000"; ctx.fillRect(x, y, w, h);   // unpowered: darker
        ctx.globalAlpha = a * hl; ctx.strokeStyle = HIGHLIGHT; ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  // ── Public API ────────────────────────────────────────────────────────────
  let current = "none";
  const proxy = { p: 1 };
  let amount = 0.5;
  let glitch = 0, twitch = 4, soft = false; // glitch >0: squares flicker on/off this many times as they arrive; twitch = jitter in px
  const hash = (i, k) => { let h = (i * 374761393 + k * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

  function step() {
    const p = proxy.p, span = 1 - amount;
    for (let i = 0; i < N; i++) {
      let t = span > 0 ? (p - delay[i] * amount) / span : (p >= delay[i] ? 1 : 0);
      t = t <= 0 ? 0 : t >= 1 ? 1 : t;
      t = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; // ease in-out per square
      const o = i * F;
      for (let k = 0; k < F; k++) cur[o + k] = from[o + k] + (to[o + k] - from[o + k]) * t;
      if (glitch && t > 0 && t < 1 && to[o + 4] !== from[o + 4]) {
        // Glitch: alpha snaps between start and end values a few times, the square twitching a pixel or two
        const k = Math.floor(t * glitch * 2), on = t > 0.85 || hash(i, k) < 0.25 + t * 0.6;
        cur[o + 4] = on ? to[o + 4] : from[o + 4] + (to[o + 4] - from[o + 4]) * (soft ? t * 0.6 : 0);
        const jx = (hash(i, k + 99) - 0.5) * 2 * twitch * (1 - t), jy = (hash(i, k + 199) - 0.5) * 2 * twitch * (1 - t);
        cur[o] += jx; cur[o + 1] += jy;
      }
    }
    render();
  }

  let running = false;
  const api = {
    get formation() { return current; },
    resize,
    /** Jump straight to a formation (no animation). */
    set(name) {
      for (let i = 0; i < N; i++) atGrid(i, 0, 0);   // park everything on the grid first
      cur.set(to);
      (formations[name] || formations.none)();
      cur.set(to); current = name; render();
    },
    /** Add a morph to `name` onto timeline `tl` at `position`. opts: { duration, stagger: { from, amount, axis }, ease, glitch, twitch, soft, rise (px: hidden squares slide up this far) } */
    to(name, tl, position = 0, opts = {}) {
      tl.add(() => {
        from.set(cur);
        (formations[name] || formations.none)();
        // Squares that are invisible right now appear in place, already in their new look
        for (let i = 0; i < N; i++) {
          const o = i * F;
          if (from[o + 4] < 0.004) {
            for (const k of [0, 1, 2, 3, 5, 6]) from[o + k] = to[o + k];
            if (opts.rise) from[o + 1] += opts.rise;   // start this far below and slide up into place
          }
        }
        amount = opts.stagger?.amount ?? 0.5;
        glitch = opts.glitch ?? 0; twitch = opts.twitch ?? 4; soft = !!opts.soft;
        computeDelays(opts.stagger);
        proxy.p = 0; current = name;
      }, position);
      tl.to(proxy, { p: 1, duration: opts.duration ?? 1.4, ease: opts.ease ?? "none", onUpdate: step,
        onStart: () => (running = true), onComplete: () => (running = false), onInterrupt: () => (running = false) }, position);
    },
    render,
  };
  return api;
}
