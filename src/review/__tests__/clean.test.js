import { describe, it, expect } from "vitest";
import { cleanLines, cleanText, cleanWeek, longLine, MAX_LINE, textLength } from "../clean.js";

// Each right-hand side is what tsbot/edits.py _clean_text returned for the left (Python 3.15, Unicode 17).
// The same check over every code point ("a" + c + "b") matched the bot with no differences on 2026-12-20.
const BOT = [
  ["Fixed  the crawler numbers.\n", "Fixed the crawler numbers."],
  ["Shipped the gap lab \u{1F680}", "Shipped the gap lab"],
  ["   ", ""],
  ["\u{1F389}", ""],
  ["a\u200bb", "ab"],
  ["x\u200d\u{1F468}\u200d\u{1F469}y", "xy"],
  ["Met\u00a0with  Bryan\tand\r\nEvan.", "Met with Bryan and Evan."],
  ["\ufeffBOM start", "BOM start"],
  ["1\ufe0f\u20e3 keycap", "1\u20e3 keycap"],
  ["Thumbs \u{1F44D}\u{1F3FD} up", "Thumbs up"],
  ["\u2014 dash \u2013 ok", "\u2014 dash \u2013 ok"],
  ["caf\u00e9 \u00a9 2026 \u2122", "caf\u00e9 2026"],
  ["line\u2028sep\u2029para", "line sep para"],
  ["\x07bell\x00null", "bellnull"],
  ["a\x1cb\x85c", "a b c"],
  ["rtl \u202eoverride\u202c done", "rtl override done"],
];

describe("clean", () => {
  it.each(BOT)("keeps what the bot keeps: %j", (raw, kept) => {
    expect(cleanText(raw)).toBe(kept);
  });

  it("drops lines that end up empty and counts length like Python", () => {
    expect(cleanLines(["  One.  ", "\u{1F389}", "", "Two\n"])).toEqual(["One.", "Two"]);
    expect(textLength("\u{1D400}bc")).toBe(3); // one code point, two UTF-16 units
    expect(longLine(["ok", "x".repeat(MAX_LINE) + "  \u{1F680}", "y".repeat(MAX_LINE + 1)])).toBe(3);
    expect(longLine(["ok"])).toBe(0);
  });

  it("cleans a week's text the way the reply carries it", () => {
    const out = cleanWeek("2026-12-12", { "2026-12-18": { b: [[900, 960], [840, 900]], t: ["Ran  it.\n", "\u{1F680}"] } },
      " Out  Monday.\n", "Thanks!\u{1F384}");
    expect(out.days["2026-12-18"]).toEqual({ b: [[840, 960]], t: ["Ran it."] });
    expect(out.days["2026-12-12"]).toEqual({ b: [], t: [] });
    expect(out.n).toBe("Out Monday.");
    expect(out.cl).toBe("Thanks!");
  });
});
