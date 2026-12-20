import { describe, it, expect } from "vitest";
import {
  centralLabel, cutLine, dayInText, grossFor, lastSent, num, todayCentral, topics, weekBars, weekRows,
} from "../facts.js";
import { DEV_WEEK } from "./devWeek.js";

describe("facts", () => {
  it("shows times in Central, whatever the offset they came with", () => {
    expect(centralLabel(new Date("2026-12-22T09:00:00-08:00"))).toBe("Tue 12/22, 11 AM");
    expect(centralLabel(new Date("2026-12-22T15:30:00Z"))).toBe("Tue 12/22, 9:30 AM");
    expect(todayCentral(new Date("2026-12-21T04:30:00Z"))).toBe("2026-12-20"); // 10:30 PM Sunday in Central
  });

  it("builds the cutoff line, and leaves it out without pay", () => {
    const before = new Date("2026-12-20T18:00:00Z");
    expect(cutLine(DEV_WEEK.pay, before)).toBe("Sent before Tue 12/22, 11 AM, it likely joins your Dec 31 check.");
    expect(cutLine({ ...DEV_WEEK.pay, assumed: false }, before)).toBe("Sent before Tue 12/22, 11 AM, it joins your Dec 31 check.");
    expect(cutLine(undefined, before)).toBeNull();
    const after = new Date("2026-12-22T17:00:01Z"); // a second past 11 AM Central
    expect(cutLine(DEV_WEEK.pay, after)).toBe("It likely joins the next check after Dec 31.");
    expect(cutLine({ ...DEV_WEEK.pay, assumed: false }, after)).toBe("It joins the next check after Dec 31.");
    expect(cutLine({ ...DEV_WEEK.pay, cut_d: null }, after)).toBeNull();
  });

  it("pays overtime past 40", () => {
    expect(grossFor(32 * 60, DEV_WEEK.pay)).toBe(960);
    expect(grossFor(44 * 60, DEV_WEEK.pay)).toBe(40 * 30 + 4 * 45);
  });

  it("finds where the week went: a line's hours count for every topic word in it", () => {
    const t = topics({
      a: { b: [[600, 720]], t: ["Built the lineage page.", "Lineage tags, reworked tags."] }, // 2 h over 2 lines
      b: { b: [], t: ["No hours, so no weight."] },
    });
    expect(t[0]).toMatchObject({ name: "Lineage", count: 2 });
    expect(t[0].hours).toBeCloseTo(2); // 1 h per line, both lines mention it
    expect(t.map((x) => x.name)).toEqual(["Lineage", "Page", "Tag"]); // no "Built", no "Reworked", "tags" once per line
    expect(t[2].hours).toBeCloseTo(1);
    expect(topics(DEV_WEEK.days).length).toBe(6);
  });

  it("lays out ten weeks and the week list from history", () => {
    const bars = weekBars(DEV_WEEK.hist, "2026-12-12", 32 * 60);
    expect(bars.map((b) => b.ws)[0]).toBe("2026-10-10");
    expect(bars[9]).toEqual({ ws: "2026-12-12", h: 32, draft: true });
    expect(bars.find((b) => b.ws === "2026-11-14").h).toBe(0);
    const rows = weekRows(DEV_WEEK.hist, "2026-12-12", 32 * 60);
    expect(rows.slice(0, 5).map((r) => [r.kind, r.status])).toEqual([
      ["open", "Not sent yet"],
      ["ok", "Sent Dec 15 · confirmed Dec 16"],
      ["wait", "Sent Dec 7 · no reply yet"],
      ["ok", "Sent Dec 7 · confirmed Dec 8"],
      ["none", "No sheet found"],
    ]);
    expect(lastSent(DEV_WEEK.hist, "2026-12-12")).toEqual({ ok: true, text: "Last week, 11 h: Naharu confirmed Dec 16" });
    expect(lastSent({ w: [["2026-11-28", 30, 0, "2026-12-07", null]] }, "2026-12-12").text)
      .toBe("Nov 28 – Dec 4, 30 h: sent Dec 7, no reply yet");
  });

  it("finds the day a question names", () => {
    const dates = ["2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18"];
    expect(dayInText("Did you work Sat 12/12, Sun 12/13 or Mon 12/14?", dates)).toBe("2026-12-12");
    expect(dayInText("Wednesday engineering meeting: did you go?", dates)).toBe("2026-12-16");
    expect(dayInText("Any Claude Design or Figma time this week?", dates)).toBeNull();
    expect(num(1309.66)).toBe("1,310");
    expect(num(26.5)).toBe("26.5");
  });
});
