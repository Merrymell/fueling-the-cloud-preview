// ─────────────────────────────────────────────────────────────────────────────
// HOUSES · the 834 homes from beats 13–14.
// One solid block below the "1 megawatt = 834 homes" line (which sits at the top of the page in beat 13):
// 42 columns, 44 px × 40 px pitch, 19 full rows + 36 homes centred on the last row = 834.
// (Was the Figma grid: 42 × 25 with a 24 × 9 opening in the middle for the text.)
// States: "none" | "partial" (616 homes, from frame13-homes.json; numbered for the old Figma grid, unused now) | "all"
// ─────────────────────────────────────────────────────────────────────────────
const NS = "http://www.w3.org/2000/svg";
const HOME_PATH = "M12.6324 0.115189L0.251506 9.4012C0.0949485 9.51674 -0.00149904 9.7096 1.76282e-05 9.90419V26.619C4.85805e-05 26.9431 0.294932 27.238 0.619065 27.2381H8.9762C9.30033 27.238 9.59522 26.9431 9.59525 26.619V16.0949H16.4048V26.619C16.4048 26.9431 16.6997 27.238 17.0238 27.2381H25.381C25.7051 27.238 26 26.9431 26 26.619V9.90419C26 9.7096 25.9051 9.51674 25.7485 9.4012L13.3676 0.115189C13.0833 -0.0515913 12.8776 -0.0246102 12.6324 0.115189ZM13 1.39201L24.7619 10.2137V25.9999H17.6429V15.4758C17.6428 15.1517 17.3479 14.8568 17.0238 14.8567H8.9762C8.65207 14.8568 8.35718 15.1517 8.35715 15.4758V25.9999H1.23811V10.2137L13 1.39201Z";

export function createHouses(svg, partialNumbers) {
  const defs = document.createElementNS(NS, "defs");
  const sym = document.createElementNS(NS, "path");
  sym.setAttribute("id", "home"); sym.setAttribute("d", HOME_PATH); sym.setAttribute("fill", "#fff");
  // Warm glow inside each home, the lightbulb's colour (#F8EAAB): a soft radial blob, no blur filter
  // (834 blurred shapes would be slow), sitting behind the white outline.
  const grad = document.createElementNS(NS, "radialGradient");
  grad.setAttribute("id", "home-glow-grad");
  grad.innerHTML = `<stop offset="0" stop-color="#F8EAAB" stop-opacity="0.95"/>
    <stop offset="0.45" stop-color="#F8EAAB" stop-opacity="0.55"/><stop offset="1" stop-color="#F8EAAB" stop-opacity="0"/>`;
  const glowSym = document.createElementNS(NS, "ellipse");
  glowSym.setAttribute("id", "home-glow"); glowSym.setAttribute("cx", 13); glowSym.setAttribute("cy", 16);
  glowSym.setAttribute("rx", 17); glowSym.setAttribute("ry", 16); glowSym.setAttribute("fill", "url(#home-glow-grad)");
  defs.appendChild(sym); defs.appendChild(grad); defs.appendChild(glowSym); svg.appendChild(defs);

  const COUNT = 834, COLS = 42, TOP = 230;               // TOP: y of the first row of homes (stage px)
  const ROWS = Math.ceil(COUNT / COLS);
  const homes = [], glows = [], pos = []; // pos[i] = [row, col]
  for (let r = 0; r < ROWS; r++) {
    const inRow = Math.min(COLS, COUNT - r * COLS), c0 = Math.floor((COLS - inRow) / 2); // last row centred
    for (let c = c0; c < c0 + inRow; c++) {
      const g = document.createElementNS(NS, "use");
      g.setAttribute("href", "#home-glow");
      g.setAttribute("x", 45 + c * 44);
      g.setAttribute("y", TOP + r * 40);
      g.style.opacity = 0;
      svg.appendChild(g);
      glows.push(g);
      const u = document.createElementNS(NS, "use");
      u.setAttribute("href", "#home");
      u.setAttribute("x", 45 + c * 44);
      u.setAttribute("y", TOP + r * 40);
      u.style.opacity = 0;
      svg.appendChild(u);
      homes.push(u); pos.push([r, c]);
    }
  }
  // Pac-Man order: bands of two rows, eaten column by column, snaking left→right then right→left.
  // Both homes in a column of the band appear together. Returns each home's step number.
  const pacStep = pos.map(([r, c]) => {
    const band = Math.floor(r / 2);
    return band * COLS + (band % 2 === 0 ? c : COLS - 1 - c);
  });
  const partial = new Set(partialNumbers.map((n) => n - 1));
  const shown = (state, i) => state === "all" || (state === "partial" && partial.has(i));
  let current = "none";

  return {
    get state() { return current; },
    set(state = "none") {
      homes.forEach((h, i) => (h.style.opacity = glows[i].style.opacity = shown(state, i) ? 1 : 0));
      current = state;
    },
    /** opts: { duration, stagger: { from: "random" | "start" | "end" | "center" | "pacman", amount },
     *          glowDelay (s after each home appears that its glow lights, default 0.6), glowDuration }
     *  "pacman": two-row bands, column by column, snaking; amount = total sweep time */
    to(state = "none", tl, position = 0, opts = {}) {
      const appear = [], vanish = [], appearIdx = [];
      homes.forEach((h, i) => {
        const now = shown(current, i), next = shown(state, i);
        if (next && !now) { appear.push(h); appearIdx.push(i); } else if (!next && now) { vanish.push(h, glows[i]); }
      });
      current = state;
      const amount = opts.stagger?.amount ?? 0.8, from = opts.stagger?.from ?? "random";
      // Each appearing home's delay, so its glow can follow it exactly
      const delay = appearIdx.map((i, k) => from === "pacman" ? (pacStep[i] / (Math.ceil(ROWS / 2) * COLS)) * amount
        : from === "start" ? (k / Math.max(1, appearIdx.length - 1)) * amount
        : from === "end" ? (1 - k / Math.max(1, appearIdx.length - 1)) * amount
        : Math.random() * amount);
      const st = { amount, from: from === "pacman" ? "start" : from };
      if (appear.length) {
        tl.to(appear, { opacity: 1, duration: opts.duration ?? 0.3, stagger: (k) => delay[k], ease: opts.ease ?? "power1.out" }, position);
        // Slightly after each home appears, it lights up from within
        const lit = appearIdx.map((i) => glows[i]);
        tl.to(lit, { opacity: 1, duration: opts.glowDuration ?? 0.6, stagger: (k) => delay[k], ease: opts.ease ?? "power2.out" },
          (typeof position === "number" ? position : 0) + (opts.glowDelay ?? 0.6));
      }
      if (vanish.length) {
        if (from === "random") {
          // Each home and its glow go out together, at the home's own random moment
          const vd = []; for (let k = 0; k < vanish.length; k += 2) { const d = Math.random() * amount; vd.push(d, d); }
          tl.to(vanish, { opacity: 0, duration: opts.duration ?? 0.3, stagger: (k) => vd[k], ease: opts.ease ?? "power1.in" }, position);
        } else tl.to(vanish, { opacity: 0, duration: opts.duration ?? 0.3, stagger: st, ease: opts.ease ?? "power1.in" }, position);
      }
    },
  };
}
