// Particle fire. Loads after extras.js and replaces its drawFlame().
const PREVIEW_LEVEL = null; // set 0-6 to preview a rank, then back to null

// [core, middle, edge] for each rank
const FIRE = [
  ["#ffe8a3", "#ff9d2e", "#b33a00"], // Rookie
  ["#fff1b8", "#ff7a18", "#c11d00"], // Bronze
  ["#fff6d5", "#ff4d2e", "#a0003c"], // Silver
  ["#ffffff", "#ffc21a", "#e85d00"], // Gold
  ["#ffffff", "#22d3ee", "#1d4ed8"], // Platinum
  ["#ffffff", "#818cf8", "#6d28d9"], // Diamond
  ["#ffffff", "#f472b6", "#7c3aed"], // Legend
];
const ASH = ["#999999", "#666666", "#333333"];
const W = 320, H = 340, BASE = 280;
// Flame height for each rank, Rookie to Legend
const HEIGHT = [0.8, 1, 1.2, 1.4, 1.6, 1.9, 3];

const fire = { level: 0, over: false, parts: [], boost: 0 };
const sprites = {};
const rand = (min, max) => min + Math.random() * (max - min);

// A soft glowing dot, drawn once per color and reused
function sprite(color) {
  if (sprites[color]) return sprites[color];
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const glow = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, color);
  glow.addColorStop(0.4, color + "aa");
  glow.addColorStop(1, color + "00");
  g.fillStyle = glow;
  g.fillRect(0, 0, 64, 64);
  return (sprites[color] = c);
}


function spawn(spark, burst) {
  const tall = HEIGHT[fire.level];
  const power = 1 + fire.level * 0.12;
  const angle = rand(0, Math.PI * 2), speed = rand(2, 8);
  fire.parts.push({
    x: W / 2 + (burst ? 0 : rand(-35, 35) * power),
    y: burst ? 220 : BASE + rand(-8, 8),
    vx: burst ? Math.cos(angle) * speed : rand(-0.4, 0.4),
    vy: burst ? Math.sin(angle) * speed : -rand(1.2, 2.8) * tall * power * (spark ? 1.8 : 1),
    size: spark || burst ? rand(4, 9) : rand(30, 55) * power,
    life: 1,
    decay: spark || burst ? rand(0.01, 0.025) : rand(0.018, 0.035),
    spark: spark || burst,
  });
}

function paint(g, time) {
  const colors = fire.over ? ASH : FIRE[fire.level];
  g.clearRect(0, 0, W, H);
  g.globalCompositeOperation = "lighter"; // overlapping particles glow

  const amount = fire.over ? 1 : 3 + Math.floor(fire.level / 2) + (fire.boost > 0 ? 4 : 0);
  for (let i = 0; i < amount; i++) spawn(false);
  if (!fire.over && Math.random() < 0.1 + fire.level * 0.08) spawn(true);
  fire.boost--;

  fire.parts = fire.parts.filter((p) => (p.life -= p.decay) > 0);
  for (const p of fire.parts) {
    p.x += p.vx + Math.sin(time / 180 + p.y / 30) * 0.9;
    p.y += p.vy;
    if (!p.spark) p.x += (W / 2 - p.x) * 0.025; // pull into a flame shape
    const color = colors[p.life > 0.72 ? 0 : p.life > 0.38 ? 1 : 2];
    const size = p.spark ? p.size : p.size * p.life;
    g.globalAlpha = p.spark ? p.life : p.life * 0.55;
    g.drawImage(sprite(color), p.x - size / 2, p.y - size / 2, size, size);
  }

  // Orbiting embers: 3 at Platinum, 6 at Diamond, 9 at Legend
  const orbs = fire.over ? 0 : Math.max(0, fire.level - 3) * 3;
  for (let i = 0; i < orbs; i++) {
    const a = time / 700 + (i * Math.PI * 2) / orbs;
    g.globalAlpha = 0.6 + Math.sin(a) * 0.4;
    g.drawImage(sprite(colors[1]), W / 2 + Math.cos(a) * 125 - 11,
      220 + Math.sin(a) * 34 - 11, 22, 22);
  }
  g.globalAlpha = 1;
}

function burst() {
  fire.boost = 90;
  for (let i = 0; i < 120; i++) spawn(false, true);
}

function makeFire(panel) {
  const canvas = document.createElement("canvas");
  canvas.id = "yf-fire";
  const dpr = window.devicePixelRatio || 1;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.cssText = "width:160px;height:170px;flex:none;cursor:pointer;" +
    "transform:translateY(-24px);" +
    "background:radial-gradient(closest-side,#000 55%,transparent)";
  canvas.title = "Poke the fire";
  canvas.addEventListener("click", burst);
  
  const streak = panel.querySelector("#yf-streak");
  const head = document.createElement("div");
  head.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px";
  streak.before(head);
  head.append(canvas, streak);

  const g = canvas.getContext("2d");
  g.scale(dpr, dpr);
  const loop = (time) => {
    if (!canvas.isConnected) return;
    if (canvas.offsetParent) paint(g, time); // rest when not on screen
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function drawFlame(panel, streak, over) {
  if (!panel.querySelector("#yf-fire")) makeFire(panel);
  const real = RANKS.filter(([days]) => streak >= days).length - 1;
  fire.level = PREVIEW_LEVEL ?? real;
  fire.over = over;

  // Explode once, the first time you reach a new rank
  chrome.storage.local.get("seenLevel").then(({ seenLevel = 0 }) => {
    if (real > seenLevel) {
      chrome.storage.local.set({ seenLevel: real });
      burst();
    }
  });
}