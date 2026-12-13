// All tabs report here, so time is never counted twice.
const MAX_CREDIT_MS = 1500;
const DEFAULT_LIMIT = 60; // minutes

// Local date, so "today" resets at your midnight (not UTC).
function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

async function handle(msg) {
  const s = await chrome.storage.local.get(null);
  const now = today();
  s.firstDay ||= now;
  s.day ||= now;
  s.ms ||= 0;
  s.limit ||= DEFAULT_LIMIT;
  s.nextLimit ||= s.limit;
  s.streak ||= 0;
  s.best ||= 0;
  s.history ||= []; // true = stayed under the limit, newest last
    // Heatmap log: one entry per finished day
  if (!s.log) {
    const shift = (n) => new Date(Date.parse(s.day) + n * 86400000).toISOString().slice(0, 10);
    s.log = {};
    s.history.forEach((won, i) => (s.log[shift(i - s.history.length)] = { won }));
    s.logStart = shift(-s.history.length);
  }

  // New day: score the last one. Days you never opened YouTube are wins.
  const gap = daysBetween(s.day, now);
  if (gap > 0) {
    const won = s.ms <= s.limit * 60000;
    s.log[s.day] = { won, ms: s.ms };
    const skipped = gap - 1;
    s.streak = (won ? s.streak + 1 : 0) + skipped;
    s.history = [...s.history, won, ...Array(Math.min(skipped, 6)).fill(true)].slice(-6);
    s.best = Math.max(s.best, s.streak);
    s.day = now;
    s.ms = 0;
    s.limit = s.nextLimit;
  }

  if (msg.type === "beat") {
    const t = Date.now();
    s.ms += Math.max(0, Math.min(t - (s.lastBeat || 0), MAX_CREDIT_MS));
    s.lastBeat = t;
  }

  if (msg.type === "limit") {
    s.nextLimit = msg.minutes;
    // Changes wait until tomorrow (except on day 1), so you can't rescue a streak.
    if (s.firstDay === now) s.limit = msg.minutes;
  }

  await chrome.storage.local.set(s);
  
  return {
    ms: s.ms, limit: s.limit, nextLimit: s.nextLimit,
    streak: s.streak, best: s.best, history: s.history,
    days: daysBetween(s.firstDay, now) + 1,
    log: s.log, logStart: s.logStart, today: now
  };

}

// Run updates one at a time so simultaneous tabs don't overwrite each other.
let queue = Promise.resolve();
function enqueue(msg) {
  const result = queue.then(() => handle(msg));
  queue = result.catch(() => {});
  return result;
}

chrome.runtime.onInstalled.addListener(() => enqueue({ type: "get" }));

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  enqueue(msg).then(sendResponse);
  return true;
});