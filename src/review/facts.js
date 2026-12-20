// Dates, money and the small sums the calm page shows. Pure functions, no React.
import { dayMinutes, mergeBlocks } from "./blocks.js";
import { rangeLabel, weekDates } from "./week.js";

const TZ = "America/Chicago";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const parse = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

export const addDays = (iso, n) => new Date(parse(iso).getTime() + n * 86400000).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);

function central(date, opts) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: TZ, ...opts }).formatToParts(date);
  return Object.fromEntries(parts.map((p) => [p.type, p.value]));
}

// Today's date where the bot lives (Central), as YYYY-MM-DD.
export function todayCentral(now = new Date()) {
  const p = central(now, { year: "numeric", month: "2-digit", day: "2-digit" });
  return `${p.year}-${p.month}-${p.day}`;
}

// "Tue 12/22, 11 AM" (or "11:30 AM") for an ISO time with an offset, shown in Central.
export function centralLabel(date) {
  const p = central(date, { weekday: "short", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
  const time = p.minute === "00" ? p.hour : `${p.hour}:${p.minute}`;
  return `${p.weekday} ${p.month}/${p.day}, ${time} ${p.dayPeriod.toUpperCase()}`;
}

export const shortDate = (iso) => `${MONTHS[parse(iso).getUTCMonth()]} ${parse(iso).getUTCDate()}`; // Dec 31
export const dowDate = (iso) => `${DAYS[parse(iso).getUTCDay()]} ${shortDate(iso)}`; // Thu Dec 31
export const md = (iso) => `${parse(iso).getUTCMonth() + 1}/${parse(iso).getUTCDate()}`; // 12/31
export const weekRange = (ws) => rangeLabel(weekDates(ws)); // Dec 12 – 18

// 1520.39 -> "$1,520" (whole dollars, like the design).
export const money0 = (x) => `$${Math.round(x).toLocaleString("en-US")}`;

// Hours as people read them: 11 -> "11", 26.5 -> "26.5", 1309.66 -> "1,310" (rounded when big).
export function num(x, digits = 2) {
  const n = Number(x) || 0;
  if (Math.abs(n) >= 100) return Math.round(n).toLocaleString("en-US");
  return String(Number(n.toFixed(digits)));
}

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// "Sent before Tue 12/22, 11 AM, it likely joins your Dec 31 check." Once that cutoff has passed:
// "It likely joins the next check after Dec 31." Null without pay facts.
export function cutLine(pay, now = new Date()) {
  if (!pay?.cut || !pay?.cut_d) return null;
  const cut = new Date(pay.cut);
  if (Number.isNaN(cut.getTime())) return null;
  const likely = pay.assumed === false ? "" : "likely ";
  if (now > cut) return `It ${likely}joins the next check after ${shortDate(pay.cut_d)}.`;
  return `Sent before ${centralLabel(cut)}, it ${likely}joins your ${shortDate(pay.cut_d)} check.`;
}

// Gross for N hours: straight time to 40, overtime past it.
export function grossFor(minutes, pay) {
  const h = minutes / 60;
  return Math.min(h, 40) * (pay.r || 0) + Math.max(0, h - 40) * (pay.or || pay.r || 0);
}

// "Where this week went": topics from this week's lines. A day's hours are split evenly across its
// lines, and each line's full share counts for every topic word in it (so topics can overlap: the
// screen says "hours on lines that mention it"). Words of 3+ letters minus stop words, past-tense
// verbs (-ed) and common irregular verbs, so "Built" or "Sent" never shows as a topic.
const STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "but", "in", "on", "at", "to", "for", "of", "with",
  "i", "my", "we", "our", "is", "was", "were", "are", "be", "been", "have", "had",
  "did", "do", "does", "will", "would", "could", "should", "it", "its", "this", "that",
  "from", "by", "up", "as", "so", "if", "not", "all", "also", "into", "about", "than",
  "more", "over", "after", "before", "some", "out", "then", "there", "no", "new", "just",
  "has", "their", "them", "they", "he", "she", "his", "her", "worked", "work",
  "working", "created", "added", "updated", "fixed", "made", "got", "set", "put", "use",
  "built", "sent", "ran", "wrote", "gave", "took", "went", "met", "began", "found", "held",
  "kept", "led", "read", "told", "brought", "each", "back", "extra", "two",
  "three", "full", "daily", "separate", "how", "what", "when", "where", "which", "who", "why",
]);
const isVerb = (w) => w.length > 4 && w.endsWith("ed");

export function topics(days, n = 6) {
  const cats = {};
  for (const day of Object.values(days)) {
    const lines = (day.t || []).map((s) => s.trim()).filter(Boolean);
    if (!lines.length) continue;
    const perLine = dayMinutes(mergeBlocks(day.b || [])) / 60 / lines.length;
    for (const line of lines) {
      const words = line.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/)
        .filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && !isVerb(w));
      const keys = new Set(words.map((raw) => (raw.endsWith("s") && !raw.endsWith("ss") && raw.length > 3 ? raw.slice(0, -1) : raw)));
      for (const key of keys) {
        cats[key] ??= { name: key[0].toUpperCase() + key.slice(1), count: 0, hours: 0 };
        cats[key].count += 1;
        cats[key].hours += perLine;
      }
    }
  }
  return Object.values(cats)
    .filter((c) => c.hours > 0)
    .sort((a, b) => b.hours - a.hours || b.count - a.count)
    .slice(0, n);
}

// History rows by week start: {ws, h, ot, sent, ok} from hist.w.
export function histWeeks(hist) {
  return Object.fromEntries((hist?.w || []).map(([ws, h, ot, sent, ok]) => [ws, { ws, h, ot, sent, ok }]));
}

// Ten columns, oldest left: the nine weeks before this one, then this week's draft.
export function weekBars(hist, ws, draftMinutes) {
  const byWs = histWeeks(hist);
  const cols = Array.from({ length: 10 }, (_, i) => addDays(ws, (i - 9) * 7));
  return cols.map((w) => (w === ws
    ? { ws: w, h: draftMinutes / 60, draft: true }
    : { ws: w, h: byWs[w]?.h || 0, draft: false }));
}

// One line of the History list for a sent week.
export function sentStatus(row) {
  const lead = row.ot > 0 ? `${num(row.ot)} h overtime` : row.sent ? `Sent ${shortDate(row.sent)}` : "Sent";
  return row.ok ? `${lead} · confirmed ${shortDate(row.ok)}` : `${lead} · no reply yet`;
}

// The week list: this week's draft, then each week in the history window, newest first.
export function weekRows(hist, ws, draftMinutes) {
  const byWs = histWeeks(hist);
  const all = new Set([...Object.keys(byWs), ...(hist?.gap || [])]);
  all.delete(ws);
  const rows = [{ ws, kind: "open", hours: num(draftMinutes / 60), status: "Not sent yet" }];
  for (const w of [...all].sort().reverse()) {
    const r = byWs[w];
    if (!r) rows.push({ ws: w, kind: "none", hours: "", status: "No sheet found" });
    else rows.push({ ws: w, kind: r.ok ? "ok" : "wait", hours: num(r.h), status: sentStatus(r) });
  }
  return rows;
}

// The newest sent week that is not this one, for the line under the days.
export function lastSent(hist, ws) {
  const row = (hist?.w || []).map(([w, h, ot, sent, ok]) => ({ ws: w, h, ot, sent, ok })).find((r) => r.ws !== ws);
  if (!row) return null;
  const who = addDays(ws, -7) === row.ws ? "Last week" : weekRange(row.ws);
  return {
    ok: Boolean(row.ok),
    text: row.ok
      ? `${who}, ${num(row.h)} h: Naharu confirmed ${shortDate(row.ok)}`
      : `${who}, ${num(row.h)} h: ${row.sent ? `sent ${shortDate(row.sent)}` : "sent"}, no reply yet`,
  };
}

// The day strip runs 6 AM (360) to 2 AM (1560). Positions are percentages of that span.
export const STRIP_FROM = 360;
export const STRIP_TO = 1560;
const STRIP_SPAN = STRIP_TO - STRIP_FROM;
export const stripAt = (min) => `${((min - STRIP_FROM) / STRIP_SPAN) * 100}%`;
export function stripSpan([s, e]) {
  const a = Math.max(s, STRIP_FROM);
  const b = Math.min(e, STRIP_TO);
  return b > a ? { left: stripAt(a), width: `${((b - a) / STRIP_SPAN) * 100}%` } : null;
}

// The day a question is about, if it names one: "Sat 12/12", "Friday team meeting". Null if none.
const DAY_WORDS = [
  ["sunday", "sun"], ["monday", "mon"], ["tuesday", "tue"], ["wednesday", "wed"],
  ["thursday", "thu"], ["friday", "fri"], ["saturday", "sat"],
];
export function dayInText(text, dates) {
  const s = String(text || "").toLowerCase();
  let best = null;
  for (const iso of dates) {
    const dow = parse(iso).getUTCDay();
    const pats = [new RegExp(`\\b${md(iso)}\\b`), ...DAY_WORDS[dow].map((w) => new RegExp(`\\b${w}\\b`))];
    for (const re of pats) {
      const m = re.exec(s);
      if (m && (!best || m.index < best.at)) best = { iso, at: m.index };
    }
  }
  return best?.iso || null;
}
