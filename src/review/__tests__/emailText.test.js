import { describe, it, expect } from "vitest";
import golden from "./email_golden.json";
import { CLOSING_WEEK, CLOSING_WEEKEND, closing, emailBody, monthDayRange } from "../emailText.js";
import { cleanWeek } from "../clean.js";

describe("emailText", () => {
  it.each(golden.cases.map((c) => [c.name, c]))("matches the bot byte for byte: %s", (_, c) => {
    expect(emailBody(c.payload, c.today)).toBe(c.text);
  });

  // Typed text as the page holds it: the page cleans it (as it does for the reply and the Send
  // preview), and the email must match what the bot makes from the same lines after its own cleaning.
  it.each(golden.messy_cases.map((c) => [c.name, c]))("cleans like the bot, then matches it: %s", (_, c) => {
    const p = c.payload;
    const page = { ...p, ...cleanWeek(p.ws, p.days, p.n, p.cl) };
    expect(emailBody(page, c.today)).toBe(c.text);
    expect(emailBody(p, c.today)).not.toBe(c.text); // the raw text really is messy
  });

  it("picks the last line by the day it sends", () => {
    expect(closing("", "2026-12-17")).toBe(CLOSING_WEEK); // Thursday
    expect(closing("", "2026-12-18")).toBe(CLOSING_WEEKEND); // Friday
    expect(closing("", "2026-12-19")).toBe(CLOSING_WEEKEND); // Saturday
    expect(closing("", "2026-12-21")).toBe(CLOSING_WEEK); // Monday
    expect(closing("  Thanks!  ", "2026-12-18")).toBe("Thanks!");
    expect(closing("", undefined)).toBe(CLOSING_WEEKEND);
  });

  it("names the week like the subject line", () => {
    expect(monthDayRange("2026-12-12")).toBe("December 12 to 18");
    expect(monthDayRange("2026-09-26")).toBe("September 26 to October 2");
  });
});
