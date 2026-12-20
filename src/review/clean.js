// What the bot keeps of a typed line: a port of tsbot/edits.py _clean_text (and _strip_invisible),
// so the page sends, checks and shows exactly the text the bot will put in the email.
//   1. emoji are removed (the bot's _EMOJI ranges),
//   2. every kind of whitespace (Python's str.isspace) becomes a space,
//   3. other control and format characters (Cc, Cf) and symbols (So) are removed,
//   4. runs of spaces become one space and the ends are trimmed.
// A line that ends up empty is dropped; the bot refuses a line over 160 characters (code points).
import { mergeBlocks } from "./blocks.js";
import { weekDates } from "./week.js";

export const MAX_LINE = 160; // tsbot/edits.py MAX_BULLET

const EMOJI = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF\uFE0F]/gu;
// Python's str.isspace(), which is not the same set as JavaScript's \s.
const SPACE = /[\t\n\v\f\r\x1c-\x20\x85\xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]/g;
const DROP = /[\p{Cc}\p{Cf}\p{So}]/gu;

export function cleanText(s) {
  return String(s ?? "").replace(EMOJI, "").replace(SPACE, " ").replace(DROP, "")
    .split(" ").filter(Boolean).join(" ");
}

// Length as Python counts it (code points, not UTF-16 units).
export const textLength = (s) => [...s].length;

export const cleanLines = (lines) => (lines || []).map(cleanText).filter(Boolean);

// The number (from 1) of the first line that is too long once cleaned, or 0.
export function longLine(lines) {
  const i = (lines || []).findIndex((t) => textLength(cleanText(t)) > MAX_LINE);
  return i + 1;
}

// What goes back to the bot for the week's text: merged blocks, cleaned lines (empty ones dropped),
// the cleaned note and last line. The Send preview is built from this too, so it is word for word.
export function cleanWeek(ws, days, n, cl) {
  return {
    days: Object.fromEntries(weekDates(ws).map((iso) => [iso, {
      b: mergeBlocks(days?.[iso]?.b || []),
      t: cleanLines(days?.[iso]?.t),
    }])),
    n: cleanText(n),
    cl: cleanText(cl),
  };
}
