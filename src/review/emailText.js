// The email body, word for word: a port of tsbot/emailfmt.py (body, closing, day_line) and the
// timeutil helpers it calls (fmt_clock, fmt_hours, hours_word, month_day_range).
// src/review/__tests__/email_golden.json holds texts the Python made; the test checks them byte for byte.
import { dayMinutes, fmtClock, fmtHours } from "./blocks.js";
import { weekDates } from "./week.js";

const EM = "\u2014";
const EN = "\u2013";

export const CLOSING_WEEKEND = "Please let me know if you need anything from me. Have a great weekend!";
export const CLOSING_WEEK = "Please let me know if you need anything from me. Have a great week!";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September",
  "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const parse = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

export const hoursWord = (minutes) => (minutes === 60 ? "hour" : "hours");

// "September 19 to 25" within a month, "September 26 to October 2" across.
export function monthDayRange(ws) {
  const a = parse(ws);
  const b = new Date(a.getTime() + 6 * 86400000);
  const left = `${MONTHS[a.getUTCMonth()]} ${a.getUTCDate()}`;
  return a.getUTCMonth() === b.getUTCMonth()
    ? `${left} to ${b.getUTCDate()}`
    : `${left} to ${MONTHS[b.getUTCMonth()]} ${b.getUTCDate()}`;
}

export const subject = (ws) => `Work Summary for ${monthDayRange(ws)}`;

// Deej's own line if he set one. Otherwise "weekend" on a Friday or Saturday and "week" on any other
// day. No day given: the weekend line (emailfmt.closing).
export function closing(cl, today) {
  const own = (cl || "").trim();
  if (own) return own;
  if (!today) return CLOSING_WEEKEND;
  const dow = parse(today).getUTCDay();
  return dow === 5 || dow === 6 ? CLOSING_WEEKEND : CLOSING_WEEK;
}

export function dayLine(iso, blocks) {
  const d = parse(iso);
  const minutes = dayMinutes(blocks);
  const ranges = blocks.map(([s, e]) => `${fmtClock(s)}${EN}${fmtClock(e)}`).join(", ");
  return `${DAYS[d.getUTCDay()]}, ${d.getUTCMonth() + 1}/${d.getUTCDate()} ${EM} `
    + `${fmtHours(minutes)} ${hoursWord(minutes)} (${ranges})`;
}

// The pieces of the email, for the page to lay out. week: {ws, days: {iso: {b, t}}, n, cl}.
// today: "YYYY-MM-DD" in Central time (picks week or weekend when cl is empty).
export function emailParts(week, today) {
  const dates = weekDates(week.ws);
  const total = dates.reduce((t, iso) => t + dayMinutes(week.days[iso]?.b || []), 0);
  const sections = dates
    .filter((iso) => (week.days[iso]?.b || []).length)
    .map((iso) => ({ iso, head: dayLine(iso, week.days[iso].b), bullets: [...(week.days[iso].t || [])] }));
  return {
    subject: subject(week.ws),
    greeting: "Hi Naharu,",
    intro: `Here is my work summary for ${monthDayRange(week.ws)}. All times are in Central Time.`,
    note: (week.n || "").trim(),
    total: `Total: ${fmtHours(total)} ${hoursWord(total)}`,
    totalMinutes: total,
    sections,
    closing: closing(week.cl, today),
    signoff: "Best regards,\nDeJohn",
  };
}

export const sectionText = (s) => s.head + (s.bullets.length ? "\n\n" + s.bullets.map((b) => `  - ${b}`).join("\n") : "");

export function emailBody(week, today) {
  const p = emailParts(week, today);
  const parts = [p.greeting, p.intro];
  if (p.note) parts.push(p.note);
  parts.push(p.total, ...p.sections.map(sectionText), p.closing, p.signoff);
  return parts.join("\n\n");
}
