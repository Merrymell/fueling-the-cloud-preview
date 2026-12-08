// ─────────────────────────────────────────────────────────────────────────────
// TRANSITIONS · HOW the stage moves from one beat to the next.
//
// Every transition without an entry below uses the DEFAULT:
//   • layers leaving fade out, layers arriving fade in a moment later (a short dip)
//   • layers that stay but move (e.g. the equation rows) glide to their new spot
//   • the squares morph to the next formation with a random stagger
//
// To direct a transition, add an entry keyed "from>to". You get a GSAP timeline and a context:
//   ctx.defaults(tl, { except: [...layer names], squares: false, houses: false })  → default for everything else
//   ctx.layer("name")                                → the element, for your own tweens
//   ctx.squares.to(formation, tl, at, { duration, stagger: { from, amount, axis, jitter }, glitch })
//     stagger.from: random | start | end | center | small | edges | [x, y] ; glitch: number of flickers on arrival ; twitch: jitter px ; soft: gentler flicker
//   ctx.houses.to(state, tl, at, { duration, stagger })
//   ctx.show(tl, "name", at, vars) / ctx.hide(tl, "name", at, vars)  → fade a layer in/out with extra GSAP vars
// When the timeline finishes, the engine snaps everything to the destination beat,
// so a custom transition only needs to choreograph the parts it cares about.
// Scrolling backwards always uses the default.
// ─────────────────────────────────────────────────────────────────────────────

export const timing = {
  duration: 0.8,           // seconds for a layer move/fade
  ease: "power2.inOut",
  squares: { duration: 1.4, stagger: { from: "random", amount: 0.5 } },
  houses: { duration: 0.3, stagger: { from: "random", amount: 0.8 } },
};

import { beats } from "./beats.js?v=68";

// ── Text slides ─────────────────────────────────────────────────────────────
// Text scrolls up: the outgoing paragraph rises up and out, the incoming one rises in from below.
const RISE = 160; // px of travel
function riseOut(tl, ctx, name, at = 0) {
  tl.to(ctx.layer(name), { y: -RISE, autoAlpha: 0, duration: 0.7, ease: "power2.in" }, at);
}
function riseIn(tl, ctx, name, at = 0.5) {
  tl.fromTo(ctx.layer(name), { y: RISE, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ease: "power2.out" }, at);
}
// Every move into, between or out of text slides (beats with `text` in beats.js) gets the rise,
// with everything else on stage doing its default move. Entries written out below take priority.
const textRuns = {};
beats.forEach((b, k) => {
  const a = beats[k - 1];
  if (!a || !(a.text || b.text)) return;
  textRuns[`${a.id}>${b.id}`] = (tl, ctx) => {
    ctx.defaults(tl, { except: [a.text, b.text].filter(Boolean) });
    if (a.text) riseOut(tl, ctx, a.text);
    if (b.text) riseIn(tl, ctx, b.text, a.text ? 0.5 : 0.6);
  };
});

export const transitions = {
  ...textRuns,
  // 1 → 2 · Slow fade up from black on the cloud, with the question arriving last.
  "1>2": (tl, ctx) => {
    ctx.defaults(tl, { except: ["cloud", "t-cloud-q", "credit-cloud"] }); // title + grid fade out

    // Cloud: rises out of black over 1.5 s while drifting in from slightly closer (1.3× → 1.255×,
    // centre held still), so it settles into its frame-2 framing as it arrives.
    const cloud = ctx.layer("cloud");
    tl.set(cloud, { x: -309, y: -174, scaleX: 1.3, scaleY: 1.3, autoAlpha: 0 }, 0);
    tl.to(cloud, { autoAlpha: 1, duration: 1.5, ease: "power1.inOut" }, 0.7);
    tl.to(cloud, { x: -265, y: -149, scaleX: 1.255, scaleY: 1.255, duration: 3.6, ease: "power2.out" }, 0.7);

    // Question last: once the cloud is nearly up, it eases in and lifts 12 px.
    tl.fromTo(ctx.layer("t-cloud-q"), { autoAlpha: 0, y: 12 },
      { autoAlpha: 1, y: 0, duration: 1.1, ease: "power2.out" }, 1.8);
    ctx.show(tl, "credit-cloud", 2.1, { duration: 0.8 });
  },

  // 2 → 3 · The cloud pixelates: ~2,700 squares glitch in over the photo, small ones first,
  // until almost the whole cloud is a low-res mosaic of itself. The photo stays put (no zoom).
  // The pixels start first; the metaphor text arrives once the mosaic is well underway.
  "2>3": (tl, ctx) => {
    ctx.defaults(tl, { squares: false, except: ["t-cloud"] }); // question fades out; cloud holds
    ctx.squares.to("cloud-pixels", tl, 0.1, {
      duration: 4.6, ease: "none",
      glitch: 4,   // flickers per square before it holds
      twitch: 5,   // px of jitter while flickering
      soft: true,  // flickers dip partway instead of blinking fully off
      stagger: { from: "small", jitter: 1, amount: 0.7 },
    });
    tl.fromTo(ctx.layer("t-cloud"), { autoAlpha: 0, y: 10 },
      { autoAlpha: 1, y: 0, duration: 1.2, ease: "power2.out" }, 2.4);
  },

  // 3 → 4 · The cloud pixels fade out smoothly (no flicker), each in its own random moment, the photo
  // fades with them, and only the "3,000 data centers" text is left on screen.
  "3>4": (tl, ctx) => {
    ctx.defaults(tl, { squares: false, except: ["cloud", "t-3000"] }); // metaphor text + credit fade out
    ctx.squares.to("none", tl, 0, {
      duration: 2.4, ease: "none",
      stagger: { from: "random", amount: 0.5 },   // each pixel takes ~1.2 s to fade, overlapping its neighbours
    });
    ctx.hide(tl, "cloud", 0.2, { duration: 1.8, ease: "power1.inOut" });
    riseIn(tl, ctx, "t-3000", 2.1);
  },

  // 4 → 5 · The default random fade-in of the squares, slowed to 2 s, with a slight flicker.
  "4>5": (tl, ctx) => {
    ctx.defaults(tl, { squares: false, except: ["t-3000"] });
    riseOut(tl, ctx, "t-3000");
    ctx.squares.to("grid", tl, 0, {
      duration: 2, ease: "none",
      glitch: 2, twitch: 1, soft: true,      // slight flicker
      stagger: { from: "random", amount: 0.5 },
    });
  },

  // 5 → 6a · The squares leave the same way they came in (4 → 5): a 2 s random fade with a slight flicker.
  // The first AI-boom paragraph rises in as they go.
  "5>6a": (tl, ctx) => {
    ctx.defaults(tl, { squares: false, except: ["t-boom-1"] });
    ctx.squares.to("none", tl, 0, {
      duration: 2, ease: "none",
      glitch: 2, twitch: 1, soft: true,      // slight flicker, same as 4 → 5
      stagger: { from: "random", amount: 0.5 },
    });
    riseIn(tl, ctx, "t-boom-1", 1.2);
  },

  // 9 → 10 · The lightbulb row arrives with the bulb dark, then the bulb flickers on
  // like a real bulb catching: a few uneven sputters, then it holds bright.
  "9>10": (tl, ctx) => {
    ctx.defaults(tl);
    const glow = ctx.layer("eq2").querySelector(".bulb-glow");
    tl.set(glow, { opacity: 0 }, 0);
    // [opacity, seconds to get there] — quick on/off sputters, a short dark gap, then on for good
    const flicker = [[0.7, 0.04], [0, 0.06], [0.35, 0.05], [0, 0.12], [0.9, 0.04], [0.15, 0.08],
                     [0.6, 0.05], [0, 0.25], [1, 0.08]];
    let at = 0.9;
    for (const [o, d] of flicker) { tl.to(glow, { opacity: o, duration: d, ease: "none" }, at); at += d; }
  },

  // 12 → 13 · Row 4 glides into the opening, then all 834 homes fill the screen Pac-Man style:
  // two rows at a time, column by column, snaking back and forth down the screen.
  "12>13": (tl, ctx) => {
    ctx.defaults(tl, { houses: false });
    // Homes fade in the way they fade out in 13 → 15: each home comes up smoothly at its own random moment,
    // so the block fills gradually over ~2.4 s. Each home's glow lights 0.6 s after the home appears.
    // (Was: Pac-Man fill, { duration: 0.12, stagger: { from: "pacman", amount: 4 } }, glow 0.6 s after each home.)
    ctx.houses.to("all", tl, 0.6, { duration: 0.8, ease: "power1.inOut", glowDelay: 0.6, glowDuration: 0.8,
      stagger: { from: "random", amount: 1.6 } });
  },

  // 16 → 19 · The question rises out and the owners chart comes straight in. The squares rise & stack:
  // each slides up 60 px into place, bottom row first, so every stack builds upward like a growing bar.
  "16>19": (tl, ctx) => {
    ctx.defaults(tl, { squares: false, except: ["t-who", "t-owners-most"] });
    riseOut(tl, ctx, "t-who");
    riseIn(tl, ctx, "t-owners-most", 0.5);   // the chart's paragraph rises in like the text slides
    ctx.squares.to("owners", tl, 0.5, {
      duration: 1.8, ease: "none", rise: 60, stagger: { from: [1400, 1080], axis: "y", amount: 0.8 } });
  },

  // 19 → 20 · The chart holds still (title, grid, data-center axis, legend, notes): the beat-20 frame swaps in
  // underneath at once, identical except for its power pieces, which start hidden. The companies re-sort from
  // most data centers (beat 19) to most power: the stacks and labels that change place slide together.
  // The power legend fades in, then the power bars grow up from the baseline and the POWER (MW) axis numbers
  // rise with them, each number travelling up from the baseline to its gridline as the bars reach it.
  "19>20": (tl, ctx) => {
    ctx.defaults(tl, { squares: false, except: ["owners", "owners-paired", "owners-bars"] });
    const paired = ctx.layer("owners-paired");
    const legend = paired.querySelectorAll(".pw-legend"), ticks = [...paired.querySelectorAll(".pw-tick")];
    tl.set(legend, { opacity: 0 }, 0);
    ticks.forEach((n) => tl.set(n, { y: +n.dataset.rise, opacity: 0 }, 0));
    tl.set(ctx.layer("owners"), { autoAlpha: 0 }, 0);
    tl.set(paired, { autoAlpha: 1 }, 0);
    // Re-sort from most data centers to most power: stacks and labels that change place slide together (1 s)
    ctx.squares.to("owners-paired", tl, 0, { duration: 1, ease: "power2.inOut", stagger: { from: "random", amount: 0.1 } });
    paired.querySelectorAll(".pw-label").forEach((n) => {
      const dx = -Number(n.dataset.slide);   // start where the label sat in beat 19's order
      if (dx) tl.fromTo(n, { x: dx }, { x: 0, duration: 1, ease: "power2.inOut" }, 0.05);
    });
    tl.to(legend, { opacity: 1, duration: 0.8, ease: "power1.out" }, 0.2);
    const bars = ctx.layer("owners-bars");
    tl.fromTo(bars, { scaleY: 0, autoAlpha: 1 }, { scaleY: 1, duration: 1.2, ease: "power2.out" }, 1.1);
    tl.to(ticks, { y: 0, duration: 1.2, ease: "power2.out" }, 1.1);           // same motion as the bars
    tl.to(ticks, { opacity: 1, duration: 0.4, ease: "power1.out" }, 1.1);
  },

  // 24c → 25 · The chart re-sorts from most data centers to most power: each company's square stack and its
  // label slide together to the new spot (1.2 s), then the power axis fades in and the bars grow up from the baseline.
  "24c>25": (tl, ctx) => {
    const labels = Object.keys(ctx.to.layers).filter((n) => n.startsWith("users-label-"));
    ctx.defaults(tl, { squares: false, except: [...labels, "users-bars", "users-power", "users-scale-power", "users-scale-count", "refbox"] });
    ctx.squares.to("users-mw", tl, 0, { duration: 1.2, ease: "power2.inOut", stagger: { from: "random", amount: 0.12 } });
    labels.forEach((n) => tl.to(ctx.layer(n), { x: ctx.to.layers[n].x ?? 0, duration: 1.2, ease: "power2.inOut" }, 0.06));
    ctx.hide(tl, "users-scale-count", 0, { duration: 0.4 });
    ctx.show(tl, "users-scale-power", 1.1, { duration: 0.6 });
    ctx.show(tl, "users-power", 1.1, { duration: 0.6 });
    ctx.show(tl, "refbox", 1.1, { duration: 0.6 });
    tl.fromTo(ctx.layer("users-bars"), { scaleY: 0, autoAlpha: 1 }, { scaleY: 1, duration: 1.2, ease: "power2.out" }, 1.3);
  },

  // 13 → 15 · The homes fade out the way the squares do: each home (with its glow) fades smoothly at its own
  // random moment, so the screen empties gradually over ~2.4 s. The 12,009 MW paragraph rises in as they go.
  "13>15": (tl, ctx) => {
    ctx.defaults(tl, { houses: false, except: ["t-12009", "houses"] }); // keep the homes layer up while each home fades
    ctx.houses.to("none", tl, 0, { duration: 0.8, ease: "power1.inOut", stagger: { from: "random", amount: 1.6 } });
    riseIn(tl, ctx, "t-12009", 1.4);
  },

  // Example of a directed transition: the line chart draws itself on instead of fading in.
  // Rewrite or delete freely; it's here to show the shape.
  "25b>26": (tl, ctx) => {
    ctx.defaults(tl, { except: ["line-path"] });
    const path = ctx.layer("line-path");
    tl.set(path, { autoAlpha: 1 }, 0.4);
    tl.fromTo(path.querySelector("path"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 1.6, ease: "power1.inOut" }, 0.4);
    tl.fromTo(path.querySelectorAll("circle"), { scale: 0, transformOrigin: "50% 50%" },
      { scale: 1, duration: 0.25, stagger: 0.1, ease: "back.out(2)" }, 0.4);
  },
};

// ── Chart-beat paragraphs (beats 19 → 27) ───────────────────────────────────
// The paragraphs beside the charts move like the text slides: a paragraph that leaves rises up and out,
// one that arrives rises in from below; a paragraph that stays put doesn't move. Whatever else a transition
// does (a custom entry above, or the default) still runs; this just takes over the text layers ("t-…").
const firstChart = beats.findIndex((b) => b.id === 19);
beats.forEach((b, k) => {
  const a = beats[k - 1];
  if (k <= firstChart || !a) return;
  const texts = (beat) => Object.keys(beat.layers || {}).filter((n) => n.startsWith("t-"));
  const leaving = texts(a).filter((n) => !texts(b).includes(n));
  const arriving = texts(b).filter((n) => !texts(a).includes(n));
  // A paragraph nested inside another text layer travels with its parent when both move together
  const parentOf = (n) => document.querySelector(`[data-layer="${n}"]`)?.parentElement?.closest("[data-layer]")?.dataset.layer;
  const movers = (list) => list.filter((n) => !list.includes(parentOf(n)));
  if (!leaving.length && !arriving.length) return;
  const key = `${a.id}>${b.id}`, inner = transitions[key] || ((tl, ctx) => ctx.defaults(tl));
  transitions[key] = (tl, ctx) => {
    const moving = [...leaving, ...arriving];
    inner(tl, { ...ctx, defaults: (t, o = {}) => ctx.defaults(t, { ...o, except: [...(o.except || []), ...moving] }) });
    movers(leaving).forEach((n) => riseOut(tl, ctx, n));
    movers(arriving).forEach((n) => riseIn(tl, ctx, n, leaving.length ? 0.5 : 0.3));
    arriving.filter((n) => !movers(arriving).includes(n)).forEach((n) => tl.set(ctx.layer(n), { autoAlpha: 1, y: 0 }, 0));
  };
});
