/* global gsap, ScrollTrigger, ScrollToPlugin, DrawSVGPlugin */
import { beats } from "./beats.js?v=66";
import { transitions, timing } from "./transitions.js?v=66";
import { createEngine } from "./engine.js?v=66";
import { createSquares } from "./squares.js?v=66";
import { createHouses } from "./houses.js?v=66";
import { buildCharts } from "./charts.js?v=66";
import { loadJSON } from "./data.js?v=66";
import { createDevPanel } from "./devtools.js?v=66";
import { createCloudPixels } from "./cloudpixels.js?v=66";
import { createRipple } from "./ripple.js?v=66";

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, DrawSVGPlugin);
history.scrollRestoration = "manual"; // a reload stays on the #beat-N in the URL

const stage = document.getElementById("dz-stage");
const stepsEl = document.getElementById("dz-steps");

// The squares cut their tiles from the Madison County photo, so wait for it.
const photo = new Image();
photo.src = "darcy/assets/img/satellite-madison.jpg";

const [frame4Cells, frame13Homes] = await Promise.all([
  loadJSON("darcy/data/frame04-tiles.json"),
  loadJSON("darcy/data/frame13-homes.json"),
  // Wait for the photo to load, but never hang the page on it (decode() can stall in some browsers)
  new Promise((res) => {
    if (photo.complete && photo.naturalWidth) return res();
    photo.addEventListener("load", res, { once: true });
    photo.addEventListener("error", res, { once: true });
    setTimeout(res, 3000);
  }),
]);

buildCharts(document.getElementById("charts"));
createRipple(document.getElementById("title-ripple"));
createCloudPixels(document.getElementById("title-pixels"));
const squares = createSquares(document.getElementById("squares"), photo, frame4Cells);
const houses = createHouses(document.getElementById("houses"), frame13Homes);

// ── Fit the 1920×1080 stage to the window ──
function fit() {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.style.transform = `scale(${s})`;
  squares.resize(s);
}
addEventListener("resize", fit);
fit();

// ── Scroll spacers, one per beat ──
beats.forEach((b, i) => {
  const step = document.createElement("section");
  step.className = "step";
  step.style.height = `${b.hold ?? 100}vh`;
  step.dataset.label = `${b.id} · ${b.name}`;
  step.setAttribute("aria-label", b.name);
  stepsEl.appendChild(step);
});

let dev = null;
const engine = createEngine({
  stage, beats, transitions, timing, squares, houses,
  onChange: (i) => {
    dev?.highlight(i);
    history.replaceState(null, "", `#beat-${beats[i].id}`);
  },
});

const steps = [...stepsEl.children];
steps.forEach((step, i) => {
  ScrollTrigger.create({
    trigger: step, start: "top 50%", end: "bottom 50%",
    onToggle: (self) => self.isActive && engine.goTo(i),
  });
});

/** Scroll the page to beat i without the scroll itself re-triggering a transition. */
function scrollToBeat(i) {
  const y = steps[i].offsetTop - innerHeight * 0.5 + 2;
  gsap.set(window, { scrollTo: Math.max(0, y) });
}

// ── Start position: #beat-N in the URL, else the top ──
const start = (location.hash.match(/beat-(\w+)/) || [])[1];
const startIdx = beats.findIndex((b) => String(b.id) === start);
if (startIdx >= 0) { engine.goTo(startIdx, { instant: true }); scrollToBeat(startIdx); }
else engine.goTo(0, { instant: true });
ScrollTrigger.refresh();
// The browser (or ScrollTrigger's refresh) can snap the page back to the top while it settles,
// which would land on beat 1. Re-apply the starting beat once things have settled.
if (startIdx >= 0) {
  const settle = () => { if (scrollY < 10 && startIdx > 0) { scrollToBeat(startIdx); engine.goTo(startIdx, { instant: true }); } };
  requestAnimationFrame(settle);
  setTimeout(settle, 150);
  setTimeout(settle, 600);
}

// ── Dev panel (add ?dev to the URL) ──
if (new URLSearchParams(location.search).has("dev")) {
  dev = createDevPanel({
    beats, engine,
    jump: (i) => { engine.goTo(i, { instant: true }); scrollToBeat(i); },
    step: (i) => { engine.goTo(i); scrollToBeat(i); },
  });
  dev.highlight(engine.current);
}

window.story = { engine, beats, squares, houses }; // handy in the browser console
