// ─────────────────────────────────────────────────────────────────────────────
// ENGINE · moves the stage between beats. You shouldn't need to edit this to direct the piece:
// what's on stage lives in beats.js, choreography in transitions.js.
// ─────────────────────────────────────────────────────────────────────────────
/* global gsap */
const BASE = { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 };

export function createEngine({ stage, beats, transitions, timing, squares, houses, onChange = () => {} }) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Collect layers
  const layers = new Map();
  stage.querySelectorAll("[data-layer]").forEach((el) => {
    layers.set(el.dataset.layer, el);
    if (el.dataset.origin) {
      gsap.set(el, el instanceof SVGElement ? { svgOrigin: el.dataset.origin } : { transformOrigin: el.dataset.origin });
    }
  });
  beats.forEach((b) => Object.keys(b.layers || {}).forEach((n) => {
    if (!layers.has(n)) console.warn(`[beats] Beat ${b.id} lists "${n}", but no element has data-layer="${n}".`);
  }));

  const props = (ov = {}) => {
    const { scale, ...rest } = ov;
    return { ...BASE, ...(scale != null ? { scaleX: scale, scaleY: scale } : {}), ...rest };
  };
  const isOn = (beat, name) => !!beat.layers && name in beat.layers;
  const visibleNow = (el) => Number(gsap.getProperty(el, "opacity")) > 0.01 && getComputedStyle(el).visibility !== "hidden";

  // ── Focus: in a multi-paragraph text block (a div.body36 layer whose later paragraphs arrive on later
  // scrolls), every paragraph but the newest one on screen turns grey (--ink-dim) so the eye goes to the new one.
  const cssVar = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const INK = cssVar("--ink") || "#fffdf3", DIM = cssVar("--ink-dim") || "#8a8983";
  const focusGroups = [...stage.querySelectorAll("div[data-layer].body36")].map((div) => ({
    name: div.dataset.layer,
    paras: [...div.children].filter((p) => p.tagName === "P" && !p.classList.contains("credit-src")),
  })).filter((g) => g.paras.length > 1);
  function focusColors(beat) {
    const m = new Map();
    focusGroups.forEach(({ name, paras }) => {
      const shown = isOn(beat, name) ? paras.filter((p) => !p.dataset.layer || isOn(beat, p.dataset.layer)) : [];
      paras.forEach((p) => m.set(p, shown.length > 1 && p !== shown[shown.length - 1] ? DIM : INK));
    });
    return m;
  }

  let current = -1;      // index into beats
  let active = null;     // running timeline

  function cleanup() {
    gsap.set(stage.querySelectorAll("[data-layer] .draw"), { clearProps: "strokeDasharray,strokeDashoffset" });
    gsap.set(stage.querySelectorAll("[data-layer] circle"), { clearProps: "transform" });
    gsap.set(stage.querySelectorAll(".bulb-glow"), { clearProps: "opacity" }); // bulb back on after a cut-short flicker
    gsap.set(stage.querySelectorAll(".pw"), { clearProps: "opacity,transform" });  // owners power axis/legend after a cut-short 19 → 20
  }

  /** Put the stage exactly in beat i's state, no animation. */
  function applyState(i) {
    const beat = beats[i];
    layers.forEach((el, name) => {
      if (isOn(beat, name)) gsap.set(el, { ...props(beat.layers[name]), autoAlpha: beat.layers[name].autoAlpha ?? 1 });
      else gsap.set(el, { autoAlpha: 0 });
    });
    cleanup();
    focusColors(beat).forEach((c, p) => gsap.set(p, { color: c }));
    squares.set(beat.squares || "none");
    houses.set(beat.houses || "none");
  }

  /** The default choreography from beat `a` to beat `b` (indices). */
  function defaults(tl, a, b, opts = {}) {
    const to = beats[b];
    const D = opts.duration ?? timing.duration, ease = timing.ease;
    const except = new Set(opts.except || []);
    layers.forEach((el, name) => {
      if (except.has(name)) return;
      const on = isOn(to, name), was = visibleNow(el);
      if (on && was) tl.to(el, { ...props(to.layers[name]), autoAlpha: to.layers[name].autoAlpha ?? 1, duration: D, ease }, 0);
      else if (on && !was) {
        tl.set(el, props(to.layers[name]), 0);
        tl.to(el, { autoAlpha: to.layers[name].autoAlpha ?? 1, duration: D * 0.6, ease: "power1.out" }, D * 0.4);
      } else if (!on && was) tl.to(el, { autoAlpha: 0, duration: D * 0.5, ease: "power1.in" }, 0);
    });
    if (opts.squares !== false && (to.squares || "none") !== squares.formation) {
      squares.to(to.squares || "none", tl, 0, { ...timing.squares, ...(to.squaresOpts || {}) });
    }
    if (opts.houses !== false && (to.houses || "none") !== houses.state) {
      houses.to(to.houses || "none", tl, D * 0.3, { ...timing.houses, ...(to.housesOpts || {}) });
    }
  }

  /** Go to beat index i. opts.instant skips animation. */
  function goTo(i, opts = {}) {
    i = Math.max(0, Math.min(beats.length - 1, i));
    if (i === current && !opts.force) return;
    const from = current;
    if (active) { active.kill(); active = null; }
    current = i;
    onChange(i);

    if (opts.instant || from < 0 || reduced) { applyState(i); return; }

    const tl = gsap.timeline({ onComplete: () => { active = null; applyState(i); } }); tl.timeScale(1.5);
    const key = `${beats[from].id}>${beats[i].id}`;
    const custom = i === from + 1 ? transitions[key] : null;
    if (custom) {
      custom(tl, {
        from: beats[from], to: beats[i], timing,
        layer: (n) => layers.get(n),
        squares, houses,
        defaults: (t, o) => defaults(t, from, i, o),
        show: (t, n, at = 0, vars = {}) => t.to(layers.get(n), { autoAlpha: 1, duration: timing.duration, ...vars }, at),
        hide: (t, n, at = 0, vars = {}) => t.to(layers.get(n), { autoAlpha: 0, duration: timing.duration, ...vars }, at),
      });
    } else {
      // Skipping several beats at once (fast scroll) → one quick default move
      defaults(tl, from, i, Math.abs(i - from) > 1 ? { duration: 0.5 } : {});
    }
    // Focus: paragraphs that change between cream and grey crossfade while the new paragraph rises in
    const was = focusColors(beats[from]);
    focusColors(beats[i]).forEach((c, p) => {
      if (was.get(p) !== c) tl.fromTo(p, { color: was.get(p) }, { color: c, duration: 0.8, ease: "power1.inOut" }, 0.3);
    });
    active = tl;
  }

  return {
    goTo,
    applyState,
    get current() { return current; },
    replay() { // re-run the transition into the current beat
      if (current <= 0) return;
      const i = current;
      current = i - 1; applyState(i - 1);
      goTo(i);
    },
    layers,
  };
}
