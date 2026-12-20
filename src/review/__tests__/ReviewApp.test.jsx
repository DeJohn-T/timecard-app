import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, it, expect, afterEach } from "vitest";
import ReviewApp, { readWeek } from "../ReviewApp.jsx";
import { MAX_SEND_BYTES, pack, unpack } from "../payload.js";
import { CLOSING_WEEKEND } from "../emailText.js";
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
const telegram = () => {
  const sent = [];
  return { sent, tg: { initData: "query_id=x", sendData: (s) => sent.push(s), ready() {}, expand() {} } };
};

describe("readWeek", () => {
  it("reads the packed week and says where to open it otherwise", () => {
    expect(readWeek(search()).week.ws).toBe("2026-12-12");
    expect(readWeek("").error).toBe("Open Time Card from 5ivebot in Telegram.");
    expect(readWeek("?w=tc1.!!!").error).toMatch(/broken/);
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
