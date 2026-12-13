// ---- 1. Block Shorts (in-page navigation; rules.json covers direct loads) ----
function blockShorts(path = location.pathname) {
  if (!/^\/shorts(\/|$)/.test(path)) return false;
  location.replace("https://www.youtube.com/");
  return true;
}

// ---- 2. Home page stats panel ----
function formatTime(ms) {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h ? `${h}h ${m}m ${s}s` : `${m}m ${s}s`;
}

const RANKS = [[0, "Rookie"], [3, "Bronze"], [7, "Silver"], [14, "Gold"],
  [30, "Platinum"], [60, "Diamond"], [100, "Legend"]];
const LIMITS = [15, 30, 60, 90];

function add(parent, id, tag = "div") {
  const el = document.createElement(tag);
  if (id) el.id = id;
  parent.append(el);
  return el;
}

function getPanel() {
  const home = document.querySelector('ytd-browse[page-subtype="home"]');
  if (!home) return null;

  let panel = home.querySelector("#yf-panel");
  if (panel) return panel;

  panel = add(home, "yf-panel");
  add(panel, "yf-streak");
  add(panel, "yf-rank");
  add(panel, "yf-week");
  add(panel, "yf-time");
  add(add(panel, "yf-bar"), "yf-fill");
  add(panel, "yf-status");
  const picker = add(panel, "yf-limits");
  add(picker, "", "span").textContent = "Daily limit";
  for (const min of LIMITS) {
    const button = add(picker, "", "button");
    button.textContent = `${min}m`;
    button.dataset.min = min;
    button.addEventListener("click", async () => {
      render(await chrome.runtime.sendMessage({ type: "limit", minutes: min }));
    });
  }
  add(panel, "yf-days");
  return panel;
}

function render({ ms, limit, nextLimit, streak, best, history, days }) {
  const panel = getPanel();
  if (!panel) return;
  const set = (id, text) => (panel.querySelector(id).textContent = text);

  const limitMs = limit * 60000;
  const over = ms > limitMs;
  const current = over ? 0 : streak;
  const rank = [...RANKS].reverse().find(([n]) => current >= n)[1];
  const next = RANKS.find(([n]) => n > current);

  panel.classList.toggle("yf-over", over);
  set("#yf-streak", `🔥 ${current}-day streak`);
  set("#yf-rank",
    `${rank} rank. ` +
    (next ? `${next[0] - current} more days to ${next[1]}. ` : "Top rank reached. ") +
    `Best: ${Math.max(best, current)}.`);

  // Last 6 finished days, then today
  const week = panel.querySelector("#yf-week");
  const marks = [...history.map((won) => (won ? "✅" : "❌")), over ? "❌" : "⏳"];
  week.textContent = marks.join(" ");
  week.title = "Your recent days, today on the right";

  set("#yf-time", `${formatTime(ms)} on YouTube today`);
  panel.querySelector("#yf-fill").style.width = `${Math.min(100, (ms / limitMs) * 100)}%`;
  set("#yf-status", over
    ? "Over the limit, so the streak is broken. A new one starts tomorrow."
    : `${formatTime(limitMs - ms)} left to keep your streak alive`);

  for (const b of panel.querySelectorAll("#yf-limits button")) {
    b.setAttribute("aria-pressed", Number(b.dataset.min) === nextLimit);
  }
  set("#yf-days", `Day ${days} with YouTube Focus` +
    (nextLimit !== limit ? `. New limit of ${nextLimit}m starts tomorrow.` : ""));
}

// ---- Time tracking ----
function isUsingYouTube() {
  const focused = document.visibilityState === "visible" && document.hasFocus();
  const playing = [...document.querySelectorAll("video")].some(
    // offsetParent is null for the hidden previews on the home page
    (v) => !v.paused && !v.ended && v.offsetParent !== null
  );
  return focused || playing;
}

async function tick() {
  if (!chrome.runtime?.id) return clearInterval(timer); // extension was reloaded
  try {
    render(await chrome.runtime.sendMessage({ type: isUsingYouTube() ? "beat" : "get" }));
  } catch {
    // service worker was restarting; the next tick retries
  }
}

// ---- 3. Focus the search bar ----
let focusTimer;
function focusSearch() {
  clearInterval(focusTimer);
  if (location.pathname !== "/") return;

  let tries = 0;
  const stop = () => clearInterval(focusTimer);
  // Never fight the user: stop as soon as they click or type.
  addEventListener("pointerdown", stop, { once: true, capture: true });
  addEventListener("keydown", stop, { once: true, capture: true });

  // YouTube builds the page late and can steal focus, so retry for 3 seconds.
  focusTimer = setInterval(() => {
    const input = document.querySelector('input[name="search_query"]');
    if (input && document.activeElement !== input) input.focus();
    if (++tries >= 30) stop();
  }, 100);
}

// ---- Wiring ----
let timer;
if (!blockShorts()) {
  timer = setInterval(tick, 1000);

  // YouTube is a single-page app, so listen for its own navigation events.
  document.addEventListener("yt-navigate-start", (e) => {
    const url = e.detail?.url;
    if (url) blockShorts(new URL(url, location.origin).pathname);
  });
  document.addEventListener("yt-navigate-finish", () => {
    if (blockShorts()) return;
    tick();
    focusSearch();
  });
  addEventListener("popstate", () => blockShorts());
  document.addEventListener("DOMContentLoaded", () => {
    tick();
    focusSearch();
  });
}