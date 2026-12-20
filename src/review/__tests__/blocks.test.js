import { describe, it, expect } from "vitest";
import {
  fmtClock, fmtHours, dayMinutes, toInput, startFromInput, endFromInput, mergeBlocks, checkBlocks,
} from "../blocks.js";
import { weekDates, dayLabel, rangeLabel } from "../week.js";

describe("blocks", () => {
  it("formats like the email", () => {
    expect(fmtClock(540)).toBe("9:00 AM");
    expect(fmtClock(720)).toBe("12:00 PM");
    expect(fmtClock(1440)).toBe("12:00 AM");
    expect(fmtClock(1455)).toBe("12:15 AM");
    expect(fmtHours(150)).toBe("2.5");
    expect(fmtHours(600)).toBe("10");
    expect(fmtHours(345)).toBe("5.75");
  });
  it("reads time inputs across midnight, on the quarter hour", () => {
    expect(startFromInput("22:00")).toBe(1320);
    expect(startFromInput("00:30")).toBe(1470);
    expect(endFromInput(1320, "00:15")).toBe(1455);
    expect(endFromInput(600, "14:07")).toBe(840);
    expect(toInput(1455)).toBe("00:15");
  });
  it("merges overlaps and flags bad ranges", () => {
    expect(mergeBlocks([[720, 840], [600, 720], [1335, 1440]])).toEqual([[600, 840], [1335, 1440]]);
    expect(dayMinutes([[600, 840], [1335, 1440]])).toBe(345);
    expect(checkBlocks([[600, 840]])).toBeNull();
    expect(checkBlocks([[600, 1920]])).toMatch(/after 6:00 AM/);
  });
});

describe("week", () => {
  it("lists the seven days and labels them", () => {
    expect(weekDates("2026-12-12")).toEqual(
      ["2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18"]);
    expect(dayLabel("2026-12-15")).toEqual({ name: "Tuesday", short: "Tue", md: "12/15" });
    expect(rangeLabel(weekDates("2026-12-12"))).toBe("Dec 12 – 18");
    expect(rangeLabel(weekDates("2026-11-28"))).toBe("Nov 28 – Dec 4");
  });
});
