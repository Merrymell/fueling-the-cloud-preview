// ─────────────────────────────────────────────────────────────────────────────
// BEATS · one entry per Figma frame. This file says WHAT is on stage at each beat.
// How the stage gets from one beat to the next lives in transitions.js.
//
//   layers   : which layers (data-layer="…" in index.html / charts.js) are visible.
//              {} = visible in its Figma position. Add GSAP props to move it: { x, y, scale, scaleY, rotation, autoAlpha }
//              Any layer NOT listed is hidden.
//   squares  : formation for the 3,000 squares: none | cloud-hidden | cloud | scatter | grid | satellite |
//              cloud-pixels (the cloud photo pixelated into ~2,700 squares) | owners (beat 19) | owners-paired (beats 20–21) | owners-zero (0 MW sites outlined) | users (most sites first) | users-mw (most power first) | users-zero
//   houses   : none | partial | all
//   hold     : how much scrolling (in % of screen height) this beat stays on screen. Default 100.
//   figma    : node id of the storyboard frame, for reference.
//   id       : a number, or a number + letter for beats split from one Figma frame (6a–c, 7a–c, 8a–b).
//   text     : (text slides) the beat's one text layer; transitions rise it in and out.
// ─────────────────────────────────────────────────────────────────────────────

import { cloudFraming, users, userSlug, userPowerShift } from "./data.js?v=69";

// Users chart company labels (one layer each): in place for 24–24c (sites order), slid to power order for 25–25b
const userLabels = (power) => Object.fromEntries(users.map((d) => [`users-label-${userSlug(d)}`, power ? { x: userPowerShift(d) } : {}]));

// ── Variants: alternate versions of a stretch of beats, switchable from the dev panel (?<key>=<option>).
// None right now. Shape: { key: { label, options: { value: "Label" }, value } }
export const variants = {};

// ── Text slides: one paragraph per beat, rising in, over a darkened photo (6–8) or the plain background (see textRuns in transitions.js).
// `text` names the beat's text layer so transitions know what to move.
// `bg` (optional) is a darkened satellite photo behind the text (a layer name, or [name, { GSAP props }]);
// beats sharing a bg keep it still while the text changes.
// Each satellite photo's credit (bottom right) shows whenever that photo is on screen.
const photoCredits = {
  "bg-abilene-a": "credit-abilene", "bg-abilene-b": "credit-abilene", "bg-abilene-c": "credit-abilene",
  "bg-indiana-a": "credit-indiana", "bg-indiana-b": "credit-indiana",
  "bg-madison-a": "credit-madison", "bg-madison-b": "credit-madison",
};
const textBeat = (id, name, layer, figma, bg) => {
  const [bgName, bgProps] = Array.isArray(bg) ? bg : [bg, {}];
  const SRC = ["t-3000", "t-boom-3", "t-energy-3", "t-12009"]; const credit = SRC.includes(layer) ? "src-" + layer : photoCredits[bgName];
  return { id, name, figma, text: layer, layers: { ...(bgName ? { [bgName]: bgProps } : {}), ...(credit ? { [credit]: {} } : {}), [layer]: {} } };
};
const madison = ["bg-madison-a", { rotation: 180 }]; // this photo is used upside down, as in Figma

const cloud = { x: cloudFraming.x, y: cloudFraming.y, scale: cloudFraming.scale };

const row = { y: 23 }; // frames 10–11 sit the equation rows 23 px lower than frame 12 (no sideways shift)

export const beats = [
  { id: 1, name: "Title", figma: "916:8682",
    layers: { grid: {}, "bg-smoke": {}, "title-ripple": {}, "t-title": {} } },   // smoke photo + white pixel cloud rising through it (js/ripple.js). Smoke-shaped pixels instead: swap "title-ripple" for "title-pixels" (js/cloudpixels.js)

  { id: 2, name: "What is the cloud?", figma: "916:14173",
    layers: { cloud, "t-cloud-q": {}, "credit-cloud": {} },
    squares: "cloud-hidden" },

  { id: 3, name: "Cloud metaphor", figma: "916:14127",
    layers: { cloud, "t-cloud": {}, "credit-cloud": {} },
    squares: "cloud-pixels" },

  textBeat(4, "3,000 data centers", "t-3000", "916:14176"),   // the squares come back in 4 → 5

  { id: 5, name: "3,000 squares, full", figma: "916:15529",
    layers: {},
    squares: "grid" },

  textBeat("6a", "AI boom · construction", "t-boom-1", "916:8688", "bg-abilene-b"),
  textBeat("6b", "AI boom · consequences", "t-boom-2", "916:8688", "bg-abilene-b"),
  textBeat("6c", "AI boom · 77 sites", "t-boom-3", "916:8688", "bg-madison-b"),

  textBeat("7a", "Energy · high-density chips", "t-energy-1", "916:8698", "bg-madison-b"),
  textBeat("7b", "Energy · more heat, more cooling", "t-energy-heat", "916:8698", "bg-indiana-b"),
  textBeat("7c", "Energy · always on", "t-energy-2", "916:8698", "bg-indiana-b"),
  textBeat("7d", "Energy · search vs. ChatGPT", "t-energy-3", "916:8698", madison),

  textBeat("8a", "How much power?", "t-megawatt-q1", "916:8702", madison),
  textBeat("8b", "What is a megawatt?", "t-megawatt-q2", "916:8702", madison),

  // Watt explanation (9–13) sits on the plain background: no grid.
  { id: 9, name: "1 watt", figma: "916:14060",
    layers: { eq1: { y: 52 } } },   // same x as later beats; only moves up

  { id: 10, name: "1 lightbulb", figma: "916:14069",
    layers: { eq1: row, "eq-div1": row, eq2: row } },

  { id: 11, name: "1 megawatt", figma: "916:14084",
    layers: { eq1: row, "eq-div1": row, eq2: row, "eq-div2": row, eq3: row } },

  { id: 12, name: "834 homes", figma: "916:14103",
    layers: { eq1: {}, "eq-div1": {}, eq2: {}, "eq-div2": {}, eq3: {}, "eq-div3": {},
              "eq4-mw": {}, "eq4-eq": {}, "eq4-homes": {}, "eq-credit": {} } },

  { id: 13, name: "Homes filling in", figma: "916:9558",
    layers: { houses: {}, "eq4-mw": { x: 140, y: -820 }, "eq4-eq": { x: 8, y: -813 },   // equation at the top of the page,
              "eq4-homes": { x: -111, y: -797 }, "eq-credit": {} },                                // homes in a block below it (houses.js)
    houses: "all" },   // all 834 homes fill in during 12 → 13 (Pac-Man sweep)

  textBeat(15, "12,009 MW", "t-12009", "916:8708", "bg-indiana-c"),

  // 77 sites → 12,009 MW → ~10 million homes: one row per scroll, built like the watt rows (9–12)
  { id: "15a", name: "77 sites = 12,009 MW",
    layers: { mw1: {} } },
  { id: "15b", name: "1 MW = 834 homes",
    layers: { mw1: {}, "mw-div1": {}, mw2: {} } },
  { id: "15c", name: "12,009 MW = ~10 million homes",
    layers: { mw1: {}, "mw-div1": {}, mw2: {}, "mw-div2": {}, mw3: {}, "mw-credit": {} } },
  textBeat(16, "Who owns them?", "t-who", "916:10180", "bg-dc-overhead"),

  // Bar-chart beats (19–25b) sit on the plain background: no grid.
  { id: 19, name: "Owners · site counts", figma: "916:13187",
    layers: { "t-owners-most": {}, owners: {} },   // counts only, as in Figma frame 916:13187
    squares: "owners" },

  { id: 20, name: "Owners · add power", figma: "916:13756",
    layers: { "t-owners-84": {}, "owners-paired": {}, "owners-bars": {}, refbox: {} },
    squares: "owners-paired" },

  { id: 21, name: "Owners · 84%", figma: "916:13905",
    layers: { "t-owners-84": {}, "t-owners-84-more": {}, "owners-paired": {}, "owners-bars": {}, refbox: {} },
    squares: "owners-paired" },

  { id: 22, name: "17 sites not operational", figma: "916:13318",
    layers: { "t-not-operational": {}, "owners-paired": {}, "owners-bars": {}, refbox: {} },
    squares: "owners-zero" },

  { id: 23, name: "Buildout still opaque", figma: "916:13478",
    layers: { "t-not-operational": {}, "t-not-operational-more": {}, "owners-paired": {}, "owners-bars": {}, refbox: {} },
    squares: "owners-zero" },

  { id: 24, name: "Users · site counts", figma: "916:13638",
    layers: { "t-users": {}, users: {}, ...userLabels(false), "users-scale-count": {}, "users-bars": { scaleY: 0 } },
    squares: "users" },

  { id: "24b", name: "Users · example", figma: "916:13638",   // "For example, Amazon…" on its own scroll
    layers: { "t-users": {}, "t-users-example": {}, users: {}, ...userLabels(false), "users-scale-count": {}, "users-bars": { scaleY: 0 } },
    squares: "users" },

  { id: "24c", name: "Users · top users", figma: "916:13638",   // "The top users…" on its own scroll
    layers: { "t-users": {}, "t-users-example": {}, "t-users-top": {}, users: {}, ...userLabels(false), "users-scale-count": {}, "users-bars": { scaleY: 0 } },
    squares: "users" },

  { id: 25, name: "Users · add power", figma: "916:13741",
    layers: { "t-users-anthropic": {}, users: {}, ...userLabels(true), "users-power": {}, "users-scale-power": {}, "users-bars": {}, refbox: {} },
    squares: "users-mw" },

  { id: "25b", name: "Users · responsibility", figma: "916:13741",
    layers: { "t-users-anthropic": {}, "t-users-split": {}, users: {}, ...userLabels(true), "users-power": {}, "users-scale-power": {}, "users-bars": {}, refbox: {} },
    squares: "users-mw" },

  { id: 26, name: "Commercial electricity", figma: "916:18530",
    layers: { "t-elec": {}, line: {}, "line-path": {} } },

  { id: 27, name: "Rising since 2021", figma: "916:18590",
    layers: { "t-elec": {}, "t-elec-more": {}, line: {}, "line-path": {}, "line-hi": {} } },
];
