// ─────────────────────────────────────────────────────────────────────────────
// CHARTS · drawn once into <svg id="charts"> and split into named layers that beats can show, hide
// and transform like any other layer (see beats.js). Geometry is from Figma (data.js).
//
// Layers made here:
//   owners (beat 19, counts only), owners-paired (beats 20–23, with power axis), owners-bars
//   users,  users-power,  users-bars,  users-scale-count,  users-scale-power
//   line, line-path, line-hi
// ─────────────────────────────────────────────────────────────────────────────
import { owners, ownersBySites, ownersByPower, users, usersBySites, usersByPower, userSlug, commercialTWh, ownersCounts, ownersPaired, usersLayout as UL, lineLayout as LL } from "./data.js?v=66";

const NS = "http://www.w3.org/2000/svg";
function el(tag, attrs = {}, parent, text) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  if (parent) parent.appendChild(n);
  return n;
}
function layer(parent, name, origin) {
  const g = el("g", { "data-layer": name, class: "layer" }, parent);
  if (origin) g.dataset.origin = origin;
  return g;
}
// Figma gives the top of each text box; this puts the baseline in about the same place.
function text(parent, x, top, size, str, cls, anchor = "start", extra = {}) {
  return el("text", { x, y: top + size * 0.98, "font-size": size, class: cls, "text-anchor": anchor, ...extra }, parent, str);
}
function lines(parent, x, top, size, strs, cls, anchor = "middle") {
  const t = el("text", { x, y: top + size * 0.98, "font-size": size, class: cls, "text-anchor": anchor }, parent);
  strs.forEach((s, i) => el("tspan", { x, dy: i ? size * 1.2 : 0 }, t, s));
  return t;
}

/** Paired bar chart (power bars + square stacks). Shared by owners and users. */
function pairedChart(svg, defs, key, L, data, opts) {
  const X = (v) => L.ox + v, Y = (v) => L.oy + v;
  const mwToPx = (L.y0 - L.y3500) / 3500;
  const yOf = (mw) => Y(L.y0 - mw * mwToPx);

  // ── Base layer: title, grid, right axis, labels, footnote, source ──
  const base = layer(svg, key);
  text(base, opts.title.x, opts.title.y, opts.title.size, opts.title.text, "c-title");
  for (let k = 0; k <= 7; k++) {
    const y = Y(L.y0 - (L.y0 - L.y3500) * (k / 7));
    el("line", { x1: X(L.gridX), x2: X(L.gridX + L.gridW), y1: y, y2: y, class: "grid" }, base);
    text(base, X(opts.rightTickX), y - 6.15, 13.9, String(k * 5), "c-tick right");
  }
  text(base, X(opts.rightTitleX), Y(opts.axisTitleY), 12.5, "DATA CENTERS", "c-axis-title", "end");
  // Company labels: one layer each, so beats can slide a label sideways when the order changes
  data.forEach((d, k) => lines(layer(svg, `${key}-label-${userSlug(d)}`), X(L.labelX + k * L.step), Y(L.labelY), opts.labelSize, d.label, "c-label"));
  // squares legend
  el("image", { href: "darcy/assets/img/square-swatch.jpg", x: X(opts.sqLegendX), y: Y(opts.legendY), width: 13.4, height: 13.4, preserveAspectRatio: "xMidYMax slice" }, base);
  text(base, X(opts.sqLegendX + 21), Y(opts.legendY - 0.5), 11.2, "Data centers · 1 square = 1 · right axis", "c-legend");
  opts.footnotes.forEach((f) => text(base, X(f.x), Y(f.y), f.size ?? 12, f.text, "c-note"));
  text(base, opts.source.x, opts.source.y, 12, "Source: Epoch AI, AI Data Centers database, accessed Oct. 2026.", "c-source");

  // ── Scale explanation: count-only vs. with power ──
  const sc = layer(svg, `${key}-scale-count`);
  text(sc, X(opts.scale.x), Y(opts.scale.y), 12, opts.scale.count, "c-note");
  const sp = layer(svg, `${key}-scale-power`);
  text(sp, X(opts.scale.x), Y(opts.scale.y), 12, opts.scale.power, "c-note");

  // ── Power layer: legend, left axis ──
  const pw = layer(svg, `${key}-power`);
  el("rect", { x: X(opts.pwLegendX), y: Y(opts.legendY), width: 13.4, height: 13.4, fill: "var(--power-solid)" }, pw);
  text(pw, X(opts.pwLegendX + 21), Y(opts.legendY - 0.5), 11.2, opts.powerLegend, "c-legend");
  text(pw, X(opts.leftTitleX), Y(opts.axisTitleY + 6.5), 12.5, opts.powerTitle, "c-axis-title");
  for (let k = 0; k <= 7; k++) {
    const y = Y(L.y0 - (L.y0 - L.y3500) * (k / 7));
    text(pw, X(L.gridX - 10.3), y - 6.15, 13.9, String(k * 500), "c-tick", "end");
  }

  // ── Bars: one photo, clipped to the bar shapes, under a yellow wash ──
  // Layer origin is the chart baseline, so scaleY: 0 → 1 grows the bars up from the axis.
  const clip = el("clipPath", { id: `${key}-clip` }, defs);
  (opts.barData ?? data).forEach((d, k) => {   // bars only show in power order (beats 25–25b)
    el("rect", { x: X(L.barX + k * L.step), y: yOf(d.mw), width: L.barW, height: d.mw * mwToPx }, clip);
  });
  const bars = layer(svg, `${key}-bars`, `0 ${Y(L.y0)}`);
  const inner = el("g", { "clip-path": `url(#${key}-clip)` }, bars);
  const r = opts.photo;
  el("image", { href: r.href, x: X(r.x), y: Y(r.y), width: r.w, height: r.h, preserveAspectRatio: "none" }, inner);
  if (opts.photoGradient) {
    const gid = `${key}-fade`;
    const lg = el("linearGradient", { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    [[0, 1], [0.3, 0.99], [0.48, 0.94], [0.64, 0.73], [0.8, 0.25], [0.96, 0]].forEach(([o, a]) =>
      el("stop", { offset: o, "stop-color": "rgb(194,193,139)", "stop-opacity": a }, lg));
    el("rect", { x: X(r.x), y: Y(r.y), width: r.w, height: r.h, fill: `url(#${gid})` }, inner);
  }
  el("rect", { x: X(r.x), y: Y(r.y), width: r.w, height: r.h, fill: "var(--power)" }, inner);
}

/** Owners charts, drawn from the Figma frames (geometry in data.js).
 *  "owners" = beat 19 (counts only); "owners-paired" = beats 20–23 (power axis + legend); "owners-bars" = the power bars.
 *  The squares themselves are canvas squares (squares.js), so they can fly in. */
function ownersChart(svg, defs) {
  const GREY = "#c7c7c7", LIGHT = "#e6e6e6", WHITE = "#fffdf3"; // = --ink
  const st = (size, weight, fill) => `font-size:${size}px;font-weight:${weight};fill:${fill}`;
  // Figma gives the top of each text box (line-height 1.2); this puts the baseline in the same place
  const t = (parent, x, top, size, str, weight, fill, anchor = "start") =>
    el("text", { x, y: top + size * 0.98, "text-anchor": anchor, style: st(size, weight, fill) }, parent, str);
  const tl = (parent, x, top, size, strs, weight, fill, anchor) => {
    const n = el("text", { x, y: top + size * 0.98, "text-anchor": anchor, style: st(size, weight, fill) }, parent);
    strs.forEach((line, i) => el("tspan", { x, dy: i ? size * 1.2 : 0 }, n, line));
    return n;
  };
  const unit = (g, x, y, size) =>
    el("image", { href: "darcy/assets/img/unit/u00.jpg", x, y, width: size, height: size, preserveAspectRatio: "xMidYMax slice" }, g);
  const FOOT = "The 7 other companies are CoreWeave, Oracle, Softbank, Core42, AI XPV Platform, Nebius and Cipher Mining.";
  const SOURCE = "Source: Epoch AI, AI Data Centers database, accessed Oct. 2026.";

  function frame(name, L, withPower) {
    const g = layer(svg, name);
    const X = (v) => L.x0 + v, Y = (v) => L.y0 + v;
    t(g, L.title.x, L.title.top, L.title.size, "Large AI Data Center Hardware Owners US Sites", 700, WHITE);
    for (let k = 0; k <= 7; k++) {
      const y = Y(L.base - k * L.per5);
      el("line", { x1: X(L.gridX), x2: X(L.gridX + L.gridW), y1: y, y2: y, stroke: "rgba(255,255,255,.32)", "stroke-width": 0.84 }, g);
      t(g, X(L.tickX), y - L.tickSize * 0.45, L.tickSize, String(k * 5), 400, GREY);
      // Power ticks are tagged so 19 → 20 can raise them from the baseline (data-rise = px down to the baseline)
      if (withPower) {
        const n = t(g, X(L.powerTickRight), y - L.tickSize * 0.45, L.tickSize, String(k * 500), 400, GREY, "end");
        n.setAttribute("class", "pw pw-tick"); n.dataset.rise = k * L.per5;
      }
    }
    const ct = L.countTitle;
    tl(g, X(ct.right), Y(ct.top), ct.size, ct.lines, 700, GREY, "end");
    const sq = L.sqLegend;
    unit(g, X(sq.x), Y(sq.y), sq.size);
    t(g, X(sq.textX), Y(sq.textTop), sq.textSize, "Data centers · 1 square = 1 · right axis", 400, LIGHT);
    if (withPower) {
      // Power-only pieces (class "pw-legend"): faded in on 19 → 20 while everything else holds still
      const pl = L.powerLegend, pg = el("g", { class: "pw pw-legend" }, g);
      el("image", { href: "darcy/assets/img/power-texture.jpg", x: X(pl.x), y: Y(pl.y), width: pl.size, height: pl.size, preserveAspectRatio: "xMidYMid slice" }, pg);
      el("rect", { x: X(pl.x), y: Y(pl.y), width: pl.size, height: pl.size, fill: "var(--power)" }, pg);
      t(pg, X(pl.textX), Y(pl.textTop), pl.textSize, "Power (MW) · left axis", 400, LIGHT);
      t(pg, X(L.powerTitle.x), Y(L.powerTitle.top), L.powerTitle.size, "POWER (MW)", 700, GREY);
    }
    // Beat 19 lists the companies by sites, 20–23 by power. Paired-frame labels are tagged so 19 → 20 can slide them.
    (withPower ? ownersByPower : ownersBySites).forEach((d, k) => {
      const n = tl(g, X(L.labelCX + k * L.step), Y(L.labelTop), L.labelSize, d.label, 700, WHITE, "middle");
      if (withPower) { n.setAttribute("class", "pw pw-label"); n.dataset.slide = (ownersBySites.indexOf(d) - k) * L.step; }
    });
    // Same note on both frames, so it doesn't change on 19 → 20; the power version adds a sentence at the end
    const note = t(g, X(L.note.x), Y(L.note.top), L.note.size, "Data centers: right axis. One satellite square represents one data center.", 400, GREY);
    if (withPower) el("tspan", { class: "pw pw-legend" }, note, " Power (MW): left axis.");
    t(g, X(L.note.x), Y(L.foot.top), L.foot.size, FOOT, 400, GREY);
    t(g, L.source.x, L.source.top, 12, SOURCE, 400, "var(--credit)");
  }
  frame("owners", ownersCounts, false);
  frame("owners-paired", ownersPaired, true);

  // ── Power bars (beats 20–23): power texture clipped to the bars, under a yellow wash. Origin = baseline. ──
  const L = ownersPaired, X = (v) => L.x0 + v, Y = (v) => L.y0 + v;
  const pxPerMW = (L.per5 * 7) / 3500;
  const clip = el("clipPath", { id: "owners-clip" }, defs);
  ownersByPower.forEach((d, k) => el("rect", { x: X(L.barX + k * L.step), y: Y(L.base - d.mw * pxPerMW), width: L.barW, height: d.mw * pxPerMW }, clip));
  const bars = layer(svg, "owners-bars", `0 ${Y(L.base)}`);
  const inner = el("g", { "clip-path": "url(#owners-clip)" }, bars);
  const top = Y(L.base - L.per5 * 7), h = L.per5 * 7;
  el("image", { href: "darcy/assets/img/power-texture.jpg", x: X(L.gridX), y: top, width: L.gridW, height: h, preserveAspectRatio: "xMidYMid slice" }, inner);
  el("rect", { x: X(L.gridX), y: top, width: L.gridW, height: h, fill: "var(--power)" }, inner);
}

function lineChart(svg) {
  const xOf = (yr) => LL.x2010 + (yr - 2010) * LL.xStep;
  const yOf = (v) => LL.yAt1200 - (v - 1200) * ((LL.yAt1200 - LL.yAt1550) / 350);

  const base = layer(svg, "line");
  text(base, 951, 27, 26, "US Commercial Electricity Use, 2010–2025", "c-title");
  text(base, 951, 99, 13, "TERAWATT-HOURS PER YEAR", "c-axis-title");
  for (let v = 1200; v <= 1550; v += 50) {
    el("line", { x1: LL.gridX, x2: LL.gridX + LL.gridW, y1: yOf(v), y2: yOf(v), class: "grid" }, base);
    text(base, 1000, yOf(v) - 9, 14, String(v), "c-tick", "end");
  }
  // 2010 reference
  el("line", { x1: LL.gridX, x2: LL.gridX + LL.gridW, y1: yOf(1330.2), y2: yOf(1330.2), stroke: "rgba(255,255,255,.55)", "stroke-width": 1, "stroke-dasharray": "3 4" }, base);
  text(base, 1040, 585.33, 11.3, "2010 level", "c-annot");
  commercialTWh.forEach(([yr]) => {
    const strong = yr === 2010 || yr === 2021 || yr === 2025;
    text(base, xOf(yr), 928, 13, String(yr), "c-tick", "middle", strong ? { style: "fill:var(--ink);font-weight:700" } : { style: "font-weight:400" });
  });
  lines(base, 1571, 647, 14, ["Rising every year", "since 2021"], "c-annot", "start");
  text(base, 1468.5, 732.72, 14, "2020: pandemic dip", "c-annot");
  text(base, 982, 976, 12, "Commercial sector: retail sales to businesses, offices, stores, schools, hospitals and data centers billed as commercial customers. Annual totals are the", "c-note");
  text(base, 982, 990.4, 12, "sum of monthly sales. Y-axis does not start at zero.", "c-note");
  text(base, 979, 1022, 12, "Source: U.S. Energy Information Administration, Electric Power Monthly, Table 5.1 (retail sales to commercial customers), accessed Oct. 2026.", "c-source");
  text(base, 979, 1036.4, 12, "Since 2023, part of the change reflects improved reporting of data center and crypto-mining sales.", "c-source");

  // Grey line across all years (draw-on ready: layer "line-path" has a DrawSVG-able path)
  const lp = layer(svg, "line-path");
  const d = commercialTWh.map(([yr, v], i) => `${i ? "L" : "M"}${xOf(yr)},${yOf(v)}`).join("");
  el("path", { d, fill: "none", stroke: "var(--line-grey)", "stroke-width": 2, "stroke-linejoin": "round", class: "draw" }, lp);
  commercialTWh.forEach(([yr, v]) => el("circle", { cx: xOf(yr), cy: yOf(v), r: 3.5, fill: "var(--line-grey)" }, lp));

  // Highlight: rising 2021–2025 in yellow + end value
  const hi = layer(svg, "line-hi");
  const rise = commercialTWh.filter(([yr]) => yr >= 2021);
  el("path", { d: rise.map(([yr, v], i) => `${i ? "L" : "M"}${xOf(yr)},${yOf(v)}`).join(""), fill: "none", stroke: "var(--accent)", "stroke-width": 3.5, "stroke-linejoin": "round", class: "draw" }, hi);
  rise.forEach(([yr, v]) => el("circle", { cx: xOf(yr), cy: yOf(v), r: 5, fill: "var(--accent)" }, hi));
  text(hi, 1750, 177.54, 16, "1,503 TWh", "c-title", "end");
  text(hi, 1750, 199.54, 13, "+13% vs. 2010", "c-annot", "end", { style: "fill:var(--accent)" });
}

export function buildCharts(svg) {
  const defs = el("defs", {}, svg);

  ownersChart(svg, defs);

  pairedChart(svg, defs, "users", UL, usersBySites, {
    barData: usersByPower,
    title: { x: 1049.63, y: 44, size: 22.2, text: "Large AI Data Center Users · US Sites" },
    labelSize: 13.5,
    rightTickX: 778.66, rightTitleX: 786.74, leftTitleX: 29.04, axisTitleY: 12.3, legendY: 5.6,
    pwLegendX: 199.03, sqLegendX: 375.84,
    powerLegend: "Facility power (MW) · left axis", powerTitle: "FACILITY POWER (MW)",
    scale: { x: 25.82, y: 813.64,
      count: "Sites: right axis. One satellite square represents one listed US data-center site.",
      power: "Power: left axis. Sites: right axis. One satellite square represents one listed US data-center site." },
    footnotes: [
      { x: 25.82, y: 838.81, size: 11.1, text: "Bars sum Current power (MW) for each user’s associated facilities—not the user’s measured consumption or allocated share. Shared facilities appear" },
      { x: 25.82, y: 855, size: 11.1, text: "under multiple users, so totals are not additive. Site counts include listed sites with zero current power." },
    ],
    source: { x: 1044, y: 1004 },
    photo: { href: "darcy/assets/img/satellite-indiana.jpg", x: -110.26, y: 135.44, w: 1011.55, h: 643.94 },
    photoGradient: true,
  });

  lineChart(svg);
}
