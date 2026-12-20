import { describe, it, expect } from "vitest";
import { pack, unpack } from "../payload.js";

const SAMPLE = {
  v: 1, ver: "a1b2c3d4e5f6", ws: "2026-12-12",
  days: {
    "2026-12-15": { b: [[600, 1440]], t: ["Sent Bryan an update on the 200k store goal."] },
    "2026-12-16": { b: [[660, 1140], [1380, 1440]], t: ["Pulled 80 extra niches into Tastebook."] },
  },
  n: "", cl: "", q: ["Any Claude Design or Figma time this week?"], send: false,
};
// SAMPLE packed by the bot (tsbot/webapp.py pack, Python zlib); the bot's test decodes the fflate-made string.
const PY_SAMPLE =
  "tc1.XY_BasMwDIZfRejsDjtNQ8lldCs7D7ZbyMGJ1dTEtTfbaRdK330KOwQGAqEP9OnXHa9YK4FXilijVl3Rb01Ju1OFAm-JWSGLaqMKLiZGz8zu" +
  "K9wtU4d101RSClWWsm0FZgb4QT7DS5y1B67py-hMEDzkM0Eh5Qgph0gwBO2esH2IVVqt0oqliqWiUdv9vwPvk3NkYC-BfnLU4G1_pgTW5wCf" +
  "OmXqQhgXNbs9f8L5e_fXv5f9g5_h1enJEBwp2cFDiPBmh4uGbC_EQW2CG9H4jHwykTdYn7RL9PgF";

describe("payload", () => {
  it("reads what the bot packs", () => {
    expect(unpack(PY_SAMPLE)).toEqual(SAMPLE);
  });
  it("round-trips", () => {
    expect(unpack(pack(SAMPLE))).toEqual(SAMPLE);
  });
  it("refuses anything else", () => {
    expect(() => unpack("hello")).toThrow();
    expect(() => unpack("tc1.!!!!")).toThrow();
  });
});
