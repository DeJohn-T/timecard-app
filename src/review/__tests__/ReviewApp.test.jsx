import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, it, expect, afterEach, vi } from "vitest";
import ReviewApp, { readWeek } from "../ReviewApp.jsx";
import { MAX_SEND_BYTES, pack, unpack } from "../payload.js";
import { CLOSING_WEEK, CLOSING_WEEKEND } from "../emailText.js";
import { DEV_WEEK } from "./devWeek.js";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
window.scrollTo = () => {}; // jsdom has no scrolling

const NOW = new Date("2026-12-20T18:00:00Z"); // Sunday Dec 20, noon in Central
const search = (week = DEV_WEEK) => "?w=" + pack(week);
const without = (...keys) => Object.fromEntries(Object.entries(DEV_WEEK).filter(([k]) => !keys.includes(k)));

let container;
let root;
function render(props = {}) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root.render(<ReviewApp search={search()} tg={undefined} now={NOW} {...props} />));
  return container;
}
afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  document.body.style.overflow = "";
});

const buttons = (el) => [...el.querySelectorAll("button")];
const button = (el, text) => buttons(el).find((b) => b.textContent.trim() === text)
  || buttons(el).find((b) => b.textContent.includes(text) || b.getAttribute("aria-label") === text);
const click = (el, text) => {
  const b = typeof text === "string" ? button(el, text) : text;
  if (!b) throw new Error(`no button "${text}"`);
  act(() => b.click());
};
const typeInto = (input, value) => {
  const proto = input.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  act(() => {
    Object.getOwnPropertyDescriptor(proto, "value").set.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
};
const devOut = (el) => unpack(el.querySelector("[data-testid=dev-out]").textContent);
// A keyboard-button launch, the only way the bot opens Time Card: Telegram gives no initData there
// (core.telegram.org/bots/webapps, WebAppInitData), only the platform.
const telegram = (platform = "ios") => {
  const sent = [];
  const calls = { ready: 0, expand: 0 };
  return {
    sent, calls,
    tg: { initData: "", platform, sendData: (s) => sent.push(s), ready: () => { calls.ready += 1; }, expand: () => { calls.expand += 1; } },
  };
};
const withDay = (iso, day, extra = {}) => search({ ...DEV_WEEK, days: { ...DEV_WEEK.days, [iso]: day }, ...extra });
const openFriday = (el) => act(() => el.querySelectorAll(".tc-dayrow")[6].click()); // Fri 12/18
const keyDown = (target, key, opts = {}) => {
  let ev;
  act(() => {
    ev = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...opts });
    target.dispatchEvent(ev);
  });
  return ev;
};

describe("readWeek", () => {
  it("reads the packed week and says where to open it otherwise", () => {
    expect(readWeek(search()).week.ws).toBe("2026-12-12");
    expect(readWeek("").error).toBe("Open Time Card from 5ivebot in Telegram.");
    expect(readWeek("?w=tc1.!!!").error).toMatch(/broken/);
  });

  it("also reads w from the fragment, past Telegram's own tgWebApp params; the query wins", () => {
    const w = pack(DEV_WEEK);
    const other = pack({ ...DEV_WEEK, ws: "2026-12-05" });
    expect(readWeek("", `#w=${w}`).week.ws).toBe("2026-12-12");
    expect(readWeek("", `#w=${w}&tgWebAppData=&tgWebAppVersion=8.0&tgWebAppPlatform=ios`).week.ws).toBe("2026-12-12");
    expect(readWeek("", `#tgWebAppVersion=8.0&w=${w}&tgWebAppThemeParams=%7B%7D`).week.ws).toBe("2026-12-12");
    expect(readWeek(`?w=${other}`, `#w=${w}`).week.ws).toBe("2026-12-05");
    expect(readWeek("", "#tgWebAppVersion=8.0&tgWebAppPlatform=ios").error).toBe("Open Time Card from 5ivebot in Telegram.");
    expect(readWeek("", `#w=${w}#tgWebAppData=&tgWebAppPlatform=ios`).week.ws).toBe("2026-12-12");
    expect(readWeek("", "#w=tc1.!!!").error).toMatch(/broken/);
  });

  it("the page reads the fragment when the query has no w", () => {
    const el = render({ search: "", hash: `#w=${pack(DEV_WEEK)}&tgWebAppPlatform=ios` });
    expect(el.querySelector(".tc-total-num").textContent).toBe("32");
  });
});

describe("Telegram", () => {
  it("a keyboard-button launch (no initData, a real platform) is inside Telegram", () => {
    const { sent, calls, tg } = telegram();
    const el = render({ tg });
    expect(calls).toEqual({ ready: 1, expand: 1 });
    click(el, "Settings");
    click(el, "Reminder");
    click(el, "Save reminder");
    expect(unpack(sent[0])).toEqual({ v: 1, k: "act", rem: "19:00" });
    expect(el.querySelector("[data-testid=dev-out]")).toBeNull();
  });

  it("a plain browser, or Telegram's script with platform unknown, shows the reply instead", () => {
    for (const tg of [undefined, telegram("unknown").tg]) {
      const el = render({ tg });
      click(el, "Settings");
      click(el, "Reminder");
      click(el, "Save reminder");
      expect(el.textContent).toContain("Not inside Telegram");
      expect(devOut(el)).toEqual({ v: 1, k: "act", rem: "19:00" });
      act(() => root.unmount());
      container.remove();
    }
    const { sent, calls, tg } = telegram("unknown");
    render({ tg });
    expect(sent.length).toBe(0);
    expect(calls).toEqual({ ready: 0, expand: 0 });
  });
});

describe("Week", () => {
  it("shows the total, seven days, the cutoff in Central time and last week", () => {
    const el = render();
    expect(el.querySelector(".tc-total-num").textContent).toBe("32");
    expect(el.querySelectorAll(".tc-dayrow:not(.tc-axis)").length).toBe(7);
    expect(el.textContent).toContain("Dec 12 – 18");
    expect(el.querySelector("[data-testid=cut-line]").textContent)
      .toBe("Sent before Tue 12/22, 11 AM, it likely joins your Dec 31 check.");
    expect(el.textContent).toContain("Last week, 11 h: Naharu confirmed Dec 16");
    expect(button(el, "Save changes")).toBeUndefined();
  });

  it("the cutoff line follows the clock: once the cutoff passes it says the next check", () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    try {
      vi.setSystemTime(new Date("2026-12-22T16:59:30Z")); // 10:59:30 AM Central, cutoff 11 AM
      const el = render({ now: undefined });
      const line = () => el.querySelector("[data-testid=cut-line]").textContent;
      expect(line()).toBe("Sent before Tue 12/22, 11 AM, it likely joins your Dec 31 check.");
      act(() => { vi.advanceTimersByTime(60_000); });
      expect(line()).toBe("It likely joins the next check after Dec 31.");
      act(() => root.unmount());
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("drops a question with No, and the edit sends send:false without it", () => {
    const el = render();
    click(el, "5 things the bot isn\u2019t sure about");
    const q = el.querySelectorAll(".tc-q")[3];
    expect(q.textContent).toContain("Any Claude Design or Figma time this week?");
    act(() => q.querySelectorAll("button")[1].click());
    expect(el.textContent).toContain("4 things the bot isn\u2019t sure about");
    click(el, "Save changes");
    const out = devOut(el);
    expect(out.send).toBe(false);
    expect(out.ver).toBe(DEV_WEEK.ver);
    expect(out.q).toEqual(DEV_WEEK.q.filter((x) => x !== "Any Claude Design or Figma time this week?"));
    expect(Object.keys(out.days).length).toBe(7);
    expect(out.days["2026-12-16"]).toEqual(DEV_WEEK.days["2026-12-16"]);
    expect(out).not.toHaveProperty("pay");
    expect(out).not.toHaveProperty("ev");
  });

  it("the last question answers Right, and Add time opens the day it names", () => {
    const el = render();
    click(el, "5 things the bot isn\u2019t sure about");
    expect(button(el, "Right")).toBeDefined();
    act(() => el.querySelectorAll(".tc-q")[1].querySelector("button").click()); // Friday team meeting
    expect(el.querySelector(".tc-sheet").getAttribute("aria-label")).toBe("Friday 12/18");
  });
});

describe("Day sheet", () => {
  it("opens from a day row, moves between days, and a suggestion adds its time", () => {
    const el = render();
    act(() => el.querySelectorAll(".tc-dayrow")[3].click()); // Tue 12/15
    const sheet = () => el.querySelector(".tc-sheet");
    expect(sheet().getAttribute("aria-label")).toBe("Tuesday 12/15");
    expect(el.querySelector("[data-testid=day-hours]").textContent).toBe("14 h");
    click(sheet(), "+ Standup 9:30 \u2013 10 AM");
    expect(el.querySelector("[data-testid=day-hours]").textContent).toBe("14.5 h");
    click(sheet(), "Next day, Wednesday");
    expect(sheet().getAttribute("aria-label")).toBe("Wednesday 12/16");
    click(sheet(), "Done");
    expect(el.querySelector(".tc-total-num").textContent).toBe("32.5");
    click(el, "Save changes");
    expect(devOut(el).days["2026-12-15"].b).toEqual([[570, 1440]]);
  });

  it("an edited time and a new line go back merged and trimmed", () => {
    const el = render();
    click(el, "Add time"); // the dock's +: today (Sun 12/20) is not in the week, so the last day with hours
    const sheet = el.querySelector(".tc-sheet");
    expect(sheet.getAttribute("aria-label")).toBe("Friday 12/18");
    typeInto(sheet.querySelector("input[aria-label='Friday end 1']"), "19:00");
    click(sheet, "+ Add a line");
    typeInto(sheet.querySelector("textarea[aria-label='Friday line 4']"), "  Wrote the gap lab notes.  ");
    click(sheet, "Done");
    click(el, "Save changes");
    const out = devOut(el);
    expect(out.days["2026-12-18"]).toEqual({ b: [[840, 1140]], t: [...DEV_WEEK.days["2026-12-18"].t, "Wrote the gap lab notes."] });
    expect(out.send).toBe(false);
  });
});

describe("Day sheet times", () => {
  it("a new start keeps the block's length, capped at 6 AM, and the length comes back", () => {
    const el = render({ search: withDay("2026-12-18", { b: [[540, 1020]], t: ["Ran the gap lab."] }) });
    openFriday(el);
    const start = () => el.querySelector("input[aria-label='Friday start 1']");
    const end = () => el.querySelector("input[aria-label='Friday end 1']");
    typeInto(start(), "01:00"); // 1 AM after midnight: 8 hours would end at 9 AM, so it stops at 6 AM
    expect([start().value, end().value]).toEqual(["01:00", "06:00"]);
    typeInto(start(), "13:00");
    expect([start().value, end().value]).toEqual(["13:00", "21:00"]);
    expect(el.querySelector("[data-testid=day-hours]").textContent).toBe("8 h");
    click(el.querySelector(".tc-sheet"), "Done");
    click(el, "Save changes");
    expect(devOut(el).days["2026-12-18"].b).toEqual([[780, 1260]]);
  });

  it("a new end sets the length the next start keeps", () => {
    const el = render({ search: withDay("2026-12-18", { b: [[540, 1020]], t: ["Ran the gap lab."] }) });
    openFriday(el);
    typeInto(el.querySelector("input[aria-label='Friday end 1']"), "11:00");
    typeInto(el.querySelector("input[aria-label='Friday start 1']"), "14:00");
    expect(el.querySelector("input[aria-label='Friday end 1']").value).toBe("16:00");
  });

  it("a calendar suggestion off the quarter hour is widened to it", () => {
    const el = render({ search: search({ ...DEV_WEEK, sg: { "2026-12-18": [[575, 605, "Call"]] } }) });
    openFriday(el);
    click(el.querySelector(".tc-sheet"), "+ Call 9:35 \u2013 10:05 AM");
    expect(el.querySelector(".tc-problem")).toBeNull();
    expect(el.querySelector("[data-testid=day-hours]").textContent).toBe("4.75 h");
    expect(button(el.querySelector(".tc-sheet"), "+ Call 9:35 \u2013 10:05 AM")).toBeUndefined();
    click(el.querySelector(".tc-sheet"), "Done");
    click(el, "Save changes");
    expect(devOut(el).days["2026-12-18"].b).toEqual([[570, 615], [840, 1080]]);
  });
});

describe("lines", () => {
  it("go back cleaned like the bot cleans them, and a line left empty is dropped", () => {
    const el = render();
    openFriday(el);
    const sheet = el.querySelector(".tc-sheet");
    const line1 = sheet.querySelector("textarea[aria-label='Friday line 1']");
    typeInto(line1, "Ran the full gap lab  and the search check. \u{1F680}\n"); // the same line, messier
    click(sheet, "+ Add a line");
    typeInto(sheet.querySelector("textarea[aria-label='Friday line 4']"), "\u{1F389}");
    click(sheet, "Done");
    expect(button(el, "Save changes")).toBeUndefined(); // what the bot would keep has not changed
    openFriday(el);
    typeInto(el.querySelector("textarea[aria-label='Friday line 1']"), "Ran the full gap lab  twice. \u{1F680}\n");
    click(el.querySelector(".tc-sheet"), "Done");
    click(el, "Save changes");
    expect(devOut(el).days["2026-12-18"].t).toEqual(["Ran the full gap lab twice.", ...DEV_WEEK.days["2026-12-18"].t.slice(1)]);
  });

  it("the Send preview shows the cleaned text, word for word", () => {
    const el = render();
    openFriday(el);
    typeInto(el.querySelector("textarea[aria-label='Friday line 1']"), "Ran  the gap lab \u2705 twice.\n");
    click(el.querySelector(".tc-sheet"), "Done");
    click(el, "Review and send");
    const email = el.querySelector("[data-testid=email]").textContent;
    expect(email).toContain("  - Ran the gap lab twice.\n");
    expect(email).not.toContain("\u2705");
    expect(email).not.toContain("  - Ran  the");
  });

  it("a line over 160 characters once cleaned stops Save and Send", () => {
    const long = "Reviewed the crawler numbers ".repeat(6).trim(); // 173 characters
    const { sent, tg } = telegram();
    const el = render({ tg, search: withDay("2026-12-18", { b: [[840, 1080]], t: ["Ran the gap lab.", long] }) });
    openFriday(el);
    expect(el.querySelector(".tc-sheet").textContent).toContain("Line 2 is longer than 160 characters.");
    click(el.querySelector(".tc-sheet"), "Done");
    click(el, "Review and send");
    click(el, "Send to Naharu");
    click(el, "Save, send later");
    expect(sent.length).toBe(0);
    expect(el.querySelector(".tc-problem").textContent).toBe("Friday: line 2 is longer than 160 characters");
  });

  it("Enter moves to the next line, and leaves the last one, without a newline", () => {
    const el = render();
    openFriday(el);
    const line = (n) => el.querySelector(`textarea[aria-label='Friday line ${n}']`);
    act(() => line(1).focus());
    expect(keyDown(line(1), "Enter").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(line(2));
    act(() => line(3).focus());
    expect(keyDown(line(3), "Enter").defaultPrevented).toBe(true);
    expect(document.activeElement).not.toBe(line(3));
    expect(keyDown(line(2), "a").defaultPrevented).toBe(false);
  });
});

describe("tabs", () => {
  it("the dock switches between Week, Pay and History", () => {
    const el = render();
    click(el, "Pay");
    expect(el.querySelector("[data-testid=take-home]").textContent).toBe("$1,520");
    expect(el.textContent).toContain("Next check · Thu Dec 31 · in 11 days");
    expect(el.textContent).toContain("This week's 32 h could join it");
    expect(el.textContent).toContain("About +$960 before taxes if sent before Tue 12/22, 11 AM");
    click(el, "History");
    expect(el.textContent).toContain("34 weeks sent");
    expect(el.textContent).toContain("33 confirmed by Naharu · 1 waiting");
    expect(el.textContent).toContain("1,310 h");
    expect(el.querySelectorAll("[data-testid=week-bars] .tc-col").length).toBe(10);
    expect(el.querySelectorAll(".tc-col-bar.is-draft").length).toBe(1);
    expect(el.textContent).toContain("Where this week went");
    expect(el.textContent).toContain("No sheet found");
    expect(el.textContent).toContain("7 h overtime · confirmed Nov 16");
    click(el, "Week");
    expect(el.querySelector(".tc-total-num").textContent).toBe("32");
  });

  it("Pay without a take-home model shows gross and no split", () => {
    const pay = { ...DEV_WEEK.pay, net: null, sp: [], basis: null };
    const el = render({ search: search({ ...DEV_WEEK, pay }) });
    click(el, "Pay");
    expect(el.querySelector("[data-testid=take-home]").textContent).toBe("$1,890");
    expect(el.textContent).toContain("before taxes. No take-home model yet.");
    expect(el.textContent).not.toContain("Where it goes");
    expect(el.textContent).not.toContain("modelled from");
  });

  it("Pay and History say so when their facts are not in the link", () => {
    const el = render({ search: search(without("pay", "hist", "set")) });
    click(el, "Pay");
    expect(el.textContent).toContain("not in this link");
    click(el, "History");
    expect(el.textContent).toContain("not in this link");
    click(el, "Week");
    expect(el.querySelector("[data-testid=cut-line]")).toBeNull();
  });
});

describe("Send", () => {
  it("each day in the email has an Edit link that opens that day", () => {
    const el = render();
    click(el, "Review and send");
    click(el, "Edit Tuesday");
    expect(el.querySelector(".tc-sheet").getAttribute("aria-label")).toBe("Tuesday 12/15");
    click(el.querySelector(".tc-sheet"), "Done");
    expect(el.querySelector("[data-testid=email]")).not.toBeNull(); // back on the email, not the week
  });

  it("shows the exact email and Send to Naharu sends send:true", () => {
    const { sent, tg } = telegram();
    const el = render({ tg });
    click(el, "Review and send");
    const email = el.querySelector("[data-testid=email]").textContent;
    expect(email).toContain("Work Summary for December 12 to 18");
    expect(email).toContain("Tuesday, 12/15 \u2014 14 hours (10:00 AM\u201312:00 AM)");
    expect(email).toContain("  - Set a daily spend cap on the gap lab.");
    expect(email).toContain("Have a great week!"); // Sunday: week
    expect(el.textContent).toContain("Word for word. 32 hours over 4 days.");
    click(el, "Send to Naharu");
    expect(sent.length).toBe(1);
    const out = unpack(sent[0]);
    expect(out.send).toBe(true);
    expect(out.cl).toBe("");
    expect(out.q).toEqual(DEV_WEEK.q);
  });

  it("the last-line choice sets cl, and Save, send later sends send:false", () => {
    const { sent, tg } = telegram();
    const el = render({ tg });
    click(el, "Review and send");
    click(el, "weekend");
    expect(el.querySelector("[data-testid=email]").textContent).toContain("Have a great weekend!");
    click(el, "Save, send later");
    expect(unpack(sent[0])).toMatchObject({ send: false, cl: CLOSING_WEEKEND });
    click(el, "My own");
    typeInto(el.querySelector("textarea[aria-label='Your own last line']"), "Thanks, and happy holidays!");
    expect(el.querySelector("[data-testid=email]").textContent).toContain("Thanks, and happy holidays!");
    click(el, "Send to Naharu");
    expect(unpack(sent[1])).toMatchObject({ send: true, cl: "Thanks, and happy holidays!" });
  });

  it("My own changes nothing until a different line is typed; left empty, the line stays automatic", () => {
    const el = render();
    click(el, "Review and send");
    click(el, "My own");
    const box = () => el.querySelector("textarea[aria-label='Your own last line']");
    expect(box().value).toBe("");
    expect(el.querySelector("[data-testid=email]").textContent).toContain(CLOSING_WEEK);
    click(el, "Week"); // back
    expect(button(el, "Save changes")).toBeUndefined();
    click(el, "Review and send");
    click(el, "My own");
    typeInto(box(), CLOSING_WEEK); // the same line as the automatic one is not a change
    click(el, "Week");
    expect(button(el, "Save changes")).toBeUndefined();
    click(el, "Review and send");
    click(el, "My own");
    typeInto(box(), "Thanks, and happy holidays!");
    click(el, "Save, send later");
    expect(devOut(el).cl).toBe("Thanks, and happy holidays!");
    typeInto(box(), "");
    expect(el.querySelector("[data-testid=email]").textContent).toContain(CLOSING_WEEK);
    click(el, "Save, send later");
    expect(devOut(el).cl).toBe("");
  });

  it("refuses to send a worked day with no line", () => {
    const { sent, tg } = telegram();
    const el = render({ tg, search: search({ ...DEV_WEEK, days: { ...DEV_WEEK.days, "2026-12-18": { b: [[840, 1080]], t: [] } } }) });
    click(el, "Review and send");
    click(el, "Send to Naharu");
    expect(sent.length).toBe(0);
    expect(el.textContent).toContain("Friday needs a line about what you did before it can send.");
  });
});

describe("actions", () => {
  const actOf = (s) => {
    expect(new TextEncoder().encode(s).length).toBeLessThanOrEqual(MAX_SEND_BYTES);
    return unpack(s);
  };

  it("Settings: the reminder sends a rem action", () => {
    const { sent, tg } = telegram();
    const el = render({ tg });
    click(el, "Settings");
    expect(el.textContent).toContain("7:00 PM, once a day");
    expect(el.textContent).not.toContain("Send without asking");
    expect(el.textContent).not.toContain("A screenshot");
    click(el, "Reminder");
    typeInto(el.querySelector("input[aria-label='Reminder time']"), "20:00");
    click(el, "Save reminder");
    expect(actOf(sent[0])).toEqual({ v: 1, k: "act", rem: "20:00" });
  });

  it("Settings: Paste hours sends an imp action, up to 2000 characters", () => {
    const { sent, tg } = telegram();
    const el = render({ tg });
    click(el, "Settings");
    click(el, "Paste text");
    const text = ("Tue 12/15 10 AM to 2 PM: reviewed the crawler numbers with Bryan and wrote next steps. ").repeat(30).slice(0, 2000).trim();
    typeInto(el.querySelector("textarea[aria-label='Pasted hours']"), text);
    click(el, "Send to the bot");
    expect(actOf(sent[0])).toEqual({ v: 1, k: "act", imp: text });
  });

  it("Pay: Log a paycheck sends a paid action", () => {
    const { sent, tg } = telegram();
    const el = render({ tg });
    click(el, "Pay");
    click(el, "Log a paycheck");
    const inputs = el.querySelectorAll(".tc-sheet input");
    expect(inputs[0].value).toBe("2026-12-31");
    typeInto(inputs[1], "1,890");
    typeInto(inputs[2], "2000");
    click(el, "Log it");
    expect(sent.length).toBe(0);
    expect(el.textContent).toContain("Take-home can't be more than gross.");
    typeInto(inputs[2], "1520.39");
    click(el, "Log it");
    expect(actOf(sent[0])).toEqual({ v: 1, k: "act", paid: { d: "2026-12-31", g: 1890, net: 1520.39 } });
  });

  it("with unsaved week edits an action does not send: it asks to save the week first", () => {
    const { sent, tg } = telegram();
    const el = render({ tg });
    click(el, "5 things the bot isn\u2019t sure about");
    act(() => el.querySelectorAll(".tc-q")[3].querySelectorAll("button")[1].click()); // an edit
    click(el, "Settings");
    click(el, "Reminder");
    const sheet = () => el.querySelector(".tc-sheet");
    typeInto(sheet().querySelector("input[aria-label='Reminder time']"), "20:00");
    click(sheet(), "Save reminder");
    expect(sent.length).toBe(0);
    expect(sheet().textContent).toContain("Save your week changes first. Time Card closes after each send.");
    expect(sheet().querySelector("input[aria-label='Reminder time']").value).toBe("20:00"); // the form is kept
    click(sheet(), "Save week");
    expect(sent.length).toBe(1);
    const out = unpack(sent[0]);
    expect(out).not.toHaveProperty("k");
    expect(out.send).toBe(false);
    expect(out.q.length).toBe(4);
  });

  it("the paste and paycheck sheets keep their text when an edit blocks them", () => {
    const { sent, tg } = telegram();
    const el = render({ tg });
    click(el, "5 things the bot isn\u2019t sure about");
    act(() => el.querySelectorAll(".tc-q")[0].querySelectorAll("button")[1].click());
    click(el, "Settings");
    click(el, "Paste text");
    typeInto(el.querySelector("textarea[aria-label='Pasted hours']"), "Tue 10 AM to 2 PM");
    click(el, "Send to the bot");
    expect(sent.length).toBe(0);
    expect(el.querySelector(".tc-sheet").textContent).toContain("Save your week changes first.");
    expect(el.querySelector("textarea[aria-label='Pasted hours']").value).toBe("Tue 10 AM to 2 PM");
    act(() => el.querySelector(".tc-scrim").click());
    click(el, "Week"); // back to the Week tab
    click(el, "Pay");
    click(el, "Log a paycheck");
    const inputs = el.querySelectorAll(".tc-sheet input");
    typeInto(inputs[1], "1890");
    typeInto(inputs[2], "1520.39");
    click(el, "Log it");
    expect(sent.length).toBe(0);
    expect(el.querySelector(".tc-sheet").textContent).toContain("Save your week changes first.");
    expect(inputs[2].value).toBe("1520.39");
  });

  it("outside Telegram the reply is shown instead of sent", () => {
    const el = render();
    click(el, "Settings");
    click(el, "Reminder");
    click(el, "Save reminder");
    expect(el.textContent).toContain("Not inside Telegram");
    expect(devOut(el)).toEqual({ v: 1, k: "act", rem: "19:00" });
  });
});

describe("without a week", () => {
  it("says where to open it", () => {
    const el = render({ search: "" });
    expect(el.textContent).toContain("Open Time Card from 5ivebot in Telegram.");
  });
});
