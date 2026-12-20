import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, it, expect, afterEach } from "vitest";
import ReviewApp from "../ReviewApp.jsx";
import { pack, unpack } from "../payload.js";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const WEEK = {
  v: 1, ver: "a1b2c3d4e5f6", ws: "2026-12-12",
  days: { "2026-12-15": { b: [[600, 1440]], t: ["Sent Bryan an update."] } },
  n: "", cl: "", q: ["Any Figma time?"],
  ev: { "2026-12-15": [[10, "c"], [11, "bc"]] },
  sg: { "2026-12-16": [[660, 690, "Weekly sync"]] },
};
const SEARCH = "?w=" + pack(WEEK);

let container;
function render(ui) {
  container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(ui));
  return container;
}
const button = (el, text) => [...el.querySelectorAll("button")].find((b) => b.textContent.includes(text));

afterEach(() => container?.remove());

describe("ReviewApp", () => {
  it("shows the total and all seven days", () => {
    const el = render(<ReviewApp search={SEARCH} tg={undefined} />);
    expect(el.querySelector(".tc-total-num").textContent).toBe("14");
    expect(el.querySelectorAll(".tc-day").length).toBe(7);
    expect(el.textContent).toContain("Dec 12 – 18");
  });

  it("a calendar suggestion adds its time", () => {
    const el = render(<ReviewApp search={SEARCH} tg={undefined} />);
    act(() => button(el, "Weekly sync").click());
    expect(el.querySelector(".tc-total-num").textContent).toBe("14.5");
  });

  it("Save outside Telegram shows the reply, which the bot can read", () => {
    const el = render(<ReviewApp search={SEARCH} tg={undefined} />);
    act(() => button(el, "Done").click());
    act(() => el.querySelector(".tc-save").click());
    const out = unpack(el.querySelector("[data-testid=dev-out]").textContent);
    expect(out.q).toEqual([]);
    expect(out.send).toBe(false);
    expect(out.ver).toBe("a1b2c3d4e5f6");
    expect(out.days["2026-12-15"]).toEqual({ b: [[600, 1440]], t: ["Sent Bryan an update."] });
    expect(Object.keys(out.days).length).toBe(7);
  });

  it("inside Telegram, Save and send hands the reply to sendData", () => {
    const sent = [];
    const tg = { platform: "ios", sendData: (s) => sent.push(s) };
    const el = render(<ReviewApp search={SEARCH} tg={tg} />);
    act(() => el.querySelector(".tc-send").click());
    expect(unpack(sent[0]).send).toBe(true);
  });

  it("without a week it says where to open it", () => {
    const el = render(<ReviewApp search="" tg={undefined} />);
    expect(el.textContent).toContain("Open Time Card from 5ivebot in Telegram.");
  });
});
