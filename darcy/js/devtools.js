/* global gsap */
// ─────────────────────────────────────────────────────────────────────────────
// DEV PANEL · open the page with ?dev
//   click a beat      → jump straight there (no animation)
//   ← / →             → play the transition to the previous / next beat
//   R or ↺            → replay the transition into the current beat
//   speed             → slow everything down to study a move
//   steps             → outline the scroll spacers
//   ▾ / C             → collapse to a small bar (just the beat name and ← → ↺)
//   H                 → hide the panel completely; H again brings it back
//   variant selects   → switch between alternate versions of a stretch (e.g. Beat 7: photo / black)
// ─────────────────────────────────────────────────────────────────────────────
import { variants } from "./beats.js?v=66";

export function createDevPanel({ beats, engine, jump, step }) {
  const panel = document.createElement("aside");
  panel.id = "dev";
  panel.innerHTML = `
    <header>
      <strong id="dev-now"></strong>
      <button id="dev-collapse" title="Collapse / expand (C) · H hides completely">▾</button>
      <button id="dev-prev" title="Previous beat (←)">←</button>
      <button id="dev-next" title="Next beat (→)">→</button>
      <button id="dev-replay" title="Replay transition into this beat (R)">↺ Replay</button>
      <select id="dev-speed" title="Playback speed">
        <option value="0.1">0.1×</option><option value="0.25">0.25×</option>
        <option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option>
      </select>
      <label><input type="checkbox" id="dev-steps" /> steps</label>
      ${Object.entries(variants).map(([key, v]) => `
        <label class="variant">${v.label}
          <select data-variant="${key}">${Object.entries(v.options).map(([k, t]) =>
            `<option value="${k}"${k === v.value ? " selected" : ""}>${t}</option>`).join("")}</select>
        </label>`).join("")}
    </header>
    <ol>${beats.map((b, i) => `<li data-i="${i}"><span class="n">${b.id}</span><span>${b.name}</span></li>`).join("")}</ol>
    <div class="hint">← → play · R replay · C collapse · H hide</div>`;
  document.body.appendChild(panel);

  const $ = (s) => panel.querySelector(s);
  const items = [...panel.querySelectorAll("li")];
  items.forEach((li) => li.addEventListener("click", () => jump(Number(li.dataset.i))));
  $("#dev-prev").onclick = () => step(engine.current - 1);
  $("#dev-next").onclick = () => step(engine.current + 1);
  $("#dev-replay").onclick = () => engine.replay();
  $("#dev-speed").onchange = (e) => gsap.globalTimeline.timeScale(Number(e.target.value));
  const setCollapsed = (on) => {
    panel.classList.toggle("collapsed", on);
    $("#dev-collapse").textContent = on ? "▴" : "▾";
    localStorage.setItem("dev-collapsed", on ? "1" : "");
  };
  const setHidden = (on) => { panel.hidden = on; localStorage.setItem("dev-hidden", on ? "1" : ""); };
  setCollapsed(!!localStorage.getItem("dev-collapsed"));
  setHidden(!!localStorage.getItem("dev-hidden"));
  $("#dev-collapse").onclick = () => setCollapsed(!panel.classList.contains("collapsed"));
  // Switching a variant reloads the page with ?<variant>=<option>, staying on the same beat
  panel.querySelectorAll("select[data-variant]").forEach((sel) => (sel.onchange = () => {
    const url = new URL(location.href);
    url.searchParams.set(sel.dataset.variant, sel.value);
    location.href = url.toString();
  }));
  $("#dev-steps").onchange = (e) => document.body.classList.toggle("show-steps", e.target.checked);

  addEventListener("keydown", (e) => {
    if (e.target.closest("input, select, textarea")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); step(engine.current + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); step(engine.current - 1); }
    if (e.key === "r" || e.key === "R") engine.replay();
    if (e.key === "c" || e.key === "C") setCollapsed(!panel.classList.contains("collapsed"));
    if (e.key === "h" || e.key === "H") setHidden(!panel.hidden);
  });

  return {
    highlight(i) {
      items.forEach((li, k) => li.classList.toggle("on", k === i));
      items[i]?.scrollIntoView({ block: "nearest" });
      const b = beats[i];
      if (b) $("#dev-now").textContent = `Beat ${b.id} · ${b.name}`;
    },
  };
}
