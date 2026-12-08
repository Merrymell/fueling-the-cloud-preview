// ─────────────────────────────────────────────────────────────────────────────
// DATA
// Values come from the Epoch AI data-center set and the EIA commercial electricity file.
// Layout geometry is measured from the Figma storyboard. The charts read only from here.
// ─────────────────────────────────────────────────────────────────────────────

// Beats 19–23 · hardware owners: the 77 US sites in the Epoch AI set (data/epoch-sites.json).
// mw = sum of "Current power (MW)"; zero = sites reporting 0 MW (not yet operational). Totals: 77 sites, 12,009 MW, 17 at zero.
// (The Figma draft used all 95 sites worldwide; switched to US-only to match the title and text.)
export const owners = [
  { name: "Google",            label: ["Google"],               mw: 3091, sites: 19, zero: 3 },
  { name: "Meta",              label: ["Meta"],                 mw: 2275, sites: 17, zero: 3 },
  { name: "Amazon",            label: ["Amazon"],               mw: 1870, sites: 5,  zero: 0 },
  { name: "Microsoft",         label: ["Microsoft"],            mw: 1519, sites: 7,  zero: 1 },
  { name: "SpaceXAI",          label: ["SpaceXAI"],             mw: 1303, sites: 3,  zero: 0 },
  { name: "7 other companies", label: ["7 other", "companies"], mw: 1208, sites: 19, zero: 9 },
  { name: "Owner unconfirmed", label: ["Owner", "unconfirmed"],   mw: 743,  sites: 7,  zero: 1 },
];

// Beats 24–25 · users of the hardware: US sites only, from the Epoch AI set (data/epoch-sites.json).
// mw = sum of "Current power (MW)" over every US site that lists the company as a user.
// zero = how many of those sites report 0 MW (not yet operational).
export const users = [
  { name: "Anthropic",       label: ["Anthropic"],          mw: 2985, sites: 8,  zero: 1 },
  { name: "Meta",            label: ["Meta"],               mw: 2275, sites: 17, zero: 3 },
  { name: "Google DeepMind", label: ["Google", "DeepMind"], mw: 2114, sites: 11, zero: 3 },
  { name: "OpenAI",          label: ["OpenAI"],             mw: 2455, sites: 19, zero: 8 },
  { name: "Microsoft",       label: ["Microsoft"],          mw: 1257, sites: 5,  zero: 1 },
];
// Chart order: beats 24–24c sort by sites (most data centers first); beats 25–25b by power (most MW first).
// On 24c → 25 each company's stack and label slide from one order to the other.
export const usersBySites = [...users].sort((a, b) => b.sites - a.sites);
export const usersByPower = [...users].sort((a, b) => b.mw - a.mw);
export const userSlug = (d) => d.name.toLowerCase().replace(/\s+/g, "-");
/** px a company's column moves sideways between the sites order and the power order */
export const userPowerShift = (d) => (usersByPower.indexOf(d) - usersBySites.indexOf(d)) * usersLayout.step; // usersLayout is below; only read when called

// Beats 26–27 · US commercial electricity sales, TWh (EIA Electric Power Monthly, Table 5.1; Figma layer names)
export const commercialTWh = [
  [2010, 1330.2], [2011, 1328.1], [2012, 1327.1], [2013, 1337.1], [2014, 1352.2],
  [2015, 1360.8], [2016, 1367.2], [2017, 1352.9], [2018, 1381.8], [2019, 1360.9],
  [2020, 1287.4], [2021, 1328.4], [2022, 1390.9], [2023, 1408.1], [2024, 1450.9],
  [2025, 1503.3],
];

// ─────────────────────────────────────────────────────────────────────────────
// LAYOUT · chart geometry in stage pixels (1920×1080), measured from Figma.
// ─────────────────────────────────────────────────────────────────────────────

// ── Owners chart (beats 19–23), measured from the Figma frames ─────────────────────────────
// Beat 19 (node 916:13187): counts only. Beats 20–23 (node 916:13756): power bars added, chart a touch larger.
// Every value is in stage px. `x0`/`y0` = the "Paired-bar chart" frame's top-left on the stage.
// Chart order: beat 19 sorts by sites (most data centers first); beats 20–23 by power (most MW first).
// The two grouped bars ("7 other companies", "Owner unconfirmed") stay at the end in both orders.
// On 19 → 20 each stack and label slides from one order to the other.
const isGroup = (d) => d.name === "7 other companies" || d.name === "Owner unconfirmed";
const groupsLast = (key) => (a, b) => (isGroup(a) - isGroup(b)) || (b[key] - a[key]);
export const ownersBySites = [...owners].sort(groupsLast("sites"));
export const ownersByPower = [...owners].sort(groupsLast("mw"));
export const ownerTilesFor = (order) => order.map((d) => ownerTiles[owners.indexOf(d)]); // ownerTiles is below; read when called

export const ownersCounts = {           // beat 19
  x0: 971.149, y0: 110.521,
  title: { x: 961.876, top: 49.52, size: 25.89 },
  gridX: 60.823, gridW: 763.056, base: 814.891, per5: 108.881,   // baseline and px per 5 data centers
  stackX: 123.107, step: 109.008, sq: 20.172,                    // first stack's left edge, stack spacing, square size
  labelCX: 115.327, labelTop: 827.609, labelSize: 14.45,
  tickX: 833.832, tickSize: 13.78,
  countTitle: { right: 846.513, top: 8.622, size: 12.85, lines: ["LARGE AI DATA", "CENTERS"] },
  sqLegend: { x: 318.45, y: 8.67, size: 13.27, textX: 339.46, textTop: 8.21, textSize: 11.06 },
  note: { x: 27.647, top: 871.292, size: 12 }, foot: { top: 893.961, size: 12 },
  source: { x: 999, top: 1040 },
};
// Beats 20–23: the SAME chart as beat 19, in the same place (nothing shifts on 19 → 20); it just gains the
// power axis on the left, the power legend and the yellow power bars. The power pieces are Figma frame 916:13756's,
// scaled into beat 19's geometry (that frame drew the whole chart 1.89% larger and slightly up-left).
const K = 1 / 1.018946;                 // Figma beat-20 px → beat-19 px
export const ownersPaired = {
  ...ownersCounts,
  barX: 84.269 * K, barW: 30.424 * K,                            // power bar left edge (sits left of its stack)
  powerTickRight: 52.5 * K,
  powerTitle: { x: 28.17 * K, top: 11.24 * K, size: 13.09 * K },
  powerLegend: { x: 157.604 * K, y: 8.29 * K, size: 13.52 * K, textX: 179.014 * K, textTop: 7.824 * K, textSize: 11.27 * K },
};
// Square stacks in the shape squares.js reads (stage px), for each of the two layouts
const stacks = (L) => ({ ox: L.x0, oy: L.y0, sqX: L.stackX, step: L.step, sq: L.sq,
  sqPitch: L.per5 / 5, sqBottomTop: L.base - L.per5 / 5 });
export const ownersLayout = stacks(ownersCounts);
export const ownersPairedLayout = stacks(ownersPaired);

// The satellite tile on each square, bottom to top, copied from the Figma stacks
// (darcy/assets/img/unit/uNN.jpg, cut from the Figma image fills). Stacks with fewer US sites use the first n.
const seq = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const unitTileCount = 53;
export const ownerTiles = [
  [0, ...seq(1, 19)],                  // Google
  [...seq(13, 19), ...seq(20, 29)],    // Meta
  [26, 27, 28, 29, 30],                // Amazon
  seq(31, 37),                         // Microsoft
  [38, 39, 40],                        // SpaceXAI
  [...seq(41, 52), 0, ...seq(1, 15)],  // other companies
  seq(1, 10),                          // owner unconfirmed
];

// Users chart (frame "The companies that own the hardware…", node 940:18682)
export const usersLayout = {
  ox: 1024, oy: 94.39,
  gridX: 56.8, gridW: 712.57,
  y0: 760.97, y3500: 49.23,
  step: 142.51,
  barX: 96.45, barW: 28,
  sqX: 134.18, sq: 18.84, sqPitch: 20.335, sqBottomTop: 740.64,
  labelX: 128.06, labelY: 772.85,
};

// Line chart (node 916:18590)
export const lineLayout = {
  x2010: 1040, xStep: 48,             // x of 2010, px per year
  yAt1200: 912, yAt1550: 136,         // y of 1,200 and 1,550 TWh
  gridX: 1010, gridW: 780,
};

// The 3,000-square grid (frames 4, 5 and 18): 75 columns × 40 rows
export const squareGrid = {
  cols: 75, rows: 40,
  pitchX: 25.69343, pitchY: 27.185356,
  w: 18.686, h: 19.771,
};

// Beat 17 photo placement; the beat-18 squares cut their tiles from exactly this rectangle.
export const madisonPhotoRect = { x: -31, y: -75, w: 1983, h: 1229.776 };

// Beats 2–3 · the cloud photo's framing (same in both, so 2→3 doesn't zoom). Origin is the photo's top-left.
// The pixelated cloud (beat 3) samples its square colours from the photo at exactly this framing.
export const cloudFraming = { x: -265, y: -149, scale: 1.255, w: 1953, h: 1098.6 };
export const cloudPixelCoverage = 0.9; // share of the cloud's cells that become pixels in beat 3 (open sky stays photo; see SKY/FRINGE in squares.js)

// Beat 3 · the 41 squares floating over the cloud photo (Figma node 916:14129)
// The 11 small light squares on the left were moved onto the small cloud at the left edge (beat-2/3 framing).
export const cloudSquares = [
  [294.67,969.35,30.5,"#d9d9d9"],[213.61,1020.37,30.5,"#4f4f4f"],[340.44,1035.62,30.5,"#363636"],
  [585.04,789.59,30.5,"#d9d9d9"],[22,462,15.3,"#d9d9d9"],[8,530,15.3,"#d9d9d9"],
  [66,458,8.6,"#d9d9d9"],[40,496,15.3,"#d9d9d9"],[1204.89,992.23,15.3,"#d9d9d9"],
  [8,408,15.3,"#d9d9d9"],[30,380,11,"#d9d9d9"],[48,424,15.3,"#d9d9d9"],
  [52,352,15.3,"#d9d9d9"],[100,330,15.3,"#d9d9d9"],[140,294,15.3,"#d9d9d9"],
  [1411.35,712.83,15.3,"#d9d9d9"],[1290.24,954.09,15.3,"#d9d9d9"],[727.61,766.23,15.3,"#d9d9d9"],
  [82,372,7.6,"#d9d9d9"],[1016.55,829.17,15.3,"#d9d9d9"],[404.33,969.35,15.3,"#d9d9d9"],
  [626.52,862.54,30.5,"#d9d9d9"],[480.62,877.8,30.5,"#9e9e9e"],[500,961,30.5,"#9e9e9e"],
  [554,877,30.5,"#9e9e9e"],[616,1020,30.5,"#d9d9d9"],[1016.55,565.97,30.5,"#b5b5b5"],
  [1103,650,30.5,"#585858"],[1518,863,30.5,"#666666"],[1706,837,30.5,"#505050"],
  [1549,713,30.5,"#6f6e6e"],[1764,596,30.5,"#9f9c9c"],[945,634,30.5,"#b5b5b5"],
  [868,720,30.5,"#b5b5b5"],[884,581,30.5,"#b5b5b5"],[1189.63,747.16,30.5,"#7b7b7b"],
  [1518.15,534.02,30.5,"#a6a6a6"],[838.7,493.02,30.5,"#717171"],[1243.51,427.7,30.5,"#989898"],
  [1087,354,30.5,"#d9d9d9"],[325.18,923.1,30.5,"#d9d9d9"],
];

// Beat 13 shows 616 of the 834 homes; these are their numbers (1–834, row by row), from Figma.
export async function loadJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Could not load ${path}`);
  return res.json();
}
