// Minutes after midnight of the work day, on the quarter hour, up to 30:00 (6 AM the next morning).
// Same rules as the bot (tsbot/draft.py validate_blocks).
export const MAX_MIN = 30 * 60;
const DAY_START = 5 * 60; // a start before 5 AM belongs to the night before

export function fmtClock(min) {
  const h24 = Math.floor(min / 60) % 24;
  const h12 = h24 % 12 || 12;
  return `${h12}:${String(min % 60).padStart(2, "0")} ${h24 < 12 ? "AM" : "PM"}`;
}

export function fmtHours(min) {
  return `${Math.floor(min / 60)}${{ 0: "", 15: ".25", 30: ".5", 45: ".75" }[min % 60] ?? ""}`;
}

export const dayMinutes = (blocks) => blocks.reduce((t, [s, e]) => t + (e - s), 0);

export function toInput(min) {
  return `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

const snap = (min) => Math.round(min / 15) * 15;
const fromInput = (value) => {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
};

export function startFromInput(value) {
  const s = snap(fromInput(value));
  return s < DAY_START ? s + 1440 : s;
}

export function endFromInput(start, value) {
  const e = snap(fromInput(value));
  return e <= start ? e + 1440 : e;
}

export function mergeBlocks(blocks) {
  const out = [];
  const sorted = blocks.map((b) => [...b]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const [s, e] of sorted) {
    const last = out[out.length - 1];
    if (last && s <= last[1]) last[1] = Math.max(last[1], e);
    else out.push([s, e]);
  }
  return out;
}

export function checkBlocks(blocks) {
  for (const [s, e] of blocks) {
    if (s % 15 || e % 15) return "times must be on the quarter hour";
    if (!(s >= 0 && s < e)) return `${fmtClock(s)} to ${fmtClock(e)} goes backwards`;
    if (e > MAX_MIN) return `${fmtClock(s)} to ${fmtClock(e)} ends after 6:00 AM the next morning`;
  }
  return null;
}
