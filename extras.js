// Adds the evolving flame and the year heatmap on top of content.js
const SVG = "http://www.w3.org/2000/svg";
const FLAME = "M50 5C60 30 85 45 85 75C85 100 69 115 50 115S15 100 15 75C15 55 28 45 35 32C38 45 43 50 48 52C44 35 45 20 50 5Z";
const CORE = "M50 60C58 74 68 80 68 95C68 106 60 113 50 113S32 106 32 95C32 82 44 76 50 60Z";
// [outer, inner] colors, one pair per rank
const COLORS = [["#f59e0b", "#fde68a"], ["#f97316", "#fdba74"], ["#ef4444", "#fbbf24"],
  ["#f59e0b", "#fef9c3"], ["#06b6d4", "#cffafe"], ["#6366f1", "#c7d2fe"], ["#d946ef", "#fff"]];

const shiftDate = (date, n) =>
  new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);

function makeFlame() {
  const svg = document.createElementNS(SVG, "svg");
  svg.id = "yf-flame";
  svg.setAttribute("viewBox", "-20 0 140 120");
  const shapes = [
    ["wing", FLAME, "translate(-18 55) scale(.52)"],
    ["wing", FLAME, "translate(66 55) scale(.52)"],
    ["outer", FLAME, ""],
    ["core", CORE, ""],
  ];
  for (const [name, d, transform] of shapes) {
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("class", name);
    path.setAttribute("d", d);
    path.setAttribute("transform", transform);
    svg.append(path);
  }
  return svg;
}

function drawFlame(panel, streak, over) {
  let svg = panel.querySelector("#yf-flame");
  if (!svg) panel.prepend((svg = makeFlame()));

  const level = RANKS.filter(([days]) => streak >= days).length - 1;
  const [outer, inner] = over ? ["#777", "#aaa"] : COLORS[level];
  svg.style.width = `${70 + level * 20}px`;
  svg.style.color = outer;
  svg.querySelector(".outer").style.fill = outer;
  svg.querySelector(".core").style.fill = inner;
  svg.querySelector(".core").style.display = level >= 1 ? "" : "none";
  for (const wing of svg.querySelectorAll(".wing")) {
    wing.style.fill = outer;
    wing.style.display = level >= 3 && !over ? "" : "none";
  }
}

function drawHeatmap(panel, { log, logStart, today, limit }, over) {
  let map = panel.querySelector("#yf-map");
  if (!map) {
    map = document.createElement("div");
    map.id = "yf-map";
    panel.querySelector("#yf-limits").before(map);
  }

  // Rebuild only when something visible changes
  const key = `${today}|${over}|${logStart}`;
  if (map.dataset.key === key) return;
  map.dataset.key = key;
  map.replaceChildren();

  const weekday = new Date(Date.parse(today)).getUTCDay();
  for (let date = shiftDate(today, -364 - weekday); date <= today; date = shiftDate(date, 1)) {
    const cell = document.createElement("i");
    const entry = log[date];
    let state = "none", note = "no data";

    if (date === today) {
      state = over ? "lost today" : "today";
      note = over ? "over the limit" : "in progress";
    } else if (date >= logStart) {
      const won = entry ? entry.won : true; // no entry means YouTube stayed closed
      const minutes = entry ? entry.ms && Math.round(entry.ms / 60000) : 0;
      state = !won ? "lost" : minutes === 0 || minutes < limit / 2 ? "great" : "won";
      note = (won ? "win" : "over the limit") + (minutes == null ? "" : `, ${minutes}m`);
    }
    cell.className = state;
    cell.title = `${date}: ${note}`;
    map.append(cell);
  }
  requestAnimationFrame(() => (map.scrollLeft = map.scrollWidth));
}

const baseRender = render;
render = function (data) {
  baseRender(data);
  const panel = getPanel();
  if (!panel) return;
  const over = data.ms > data.limit * 60000;
  const streak = over ? 0 : data.streak;
  panel.querySelector("#yf-streak").textContent = `${streak}-day streak`;
  drawFlame(panel, streak, over);
  drawHeatmap(panel, data, over);
};