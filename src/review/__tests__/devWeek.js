// A full outbound payload for development and tests: the week of Dec 12 as the bot drafted it,
// with the pay, history and settings facts (Part C2 contract). pay, set and the newest hist rows are
// the bot's real page_facts output on Dec 20; older hist rows fill out the ten-week window.
// Open it with:  node scripts/review-link.mjs
export const DEV_WEEK = {
  v: 1,
  ver: "5f0c2a9e1b7d",
  ws: "2026-12-12",
  days: {
    "2026-12-12": { b: [], t: [] },
    "2026-12-13": { b: [], t: [] },
    "2026-12-14": { b: [], t: [] },
    "2026-12-15": { b: [[600, 1440]], t: [
      "Sent Bryan an update on the 200k store goal and crawl pace.",
      "Pulled 80 extra niches into Tastebook and flagged their sources.",
      "Finished 20 social post headlines in two directions and shared them with Slater and Evan.",
      "Worked on the S3 hub and built niche search on a separate copy of Lineage.",
    ] },
    "2026-12-16": { b: [[660, 1140], [1380, 1440]], t: [
      "Put the niche search live on Lineage.",
      "Worked on the S3 hub and pushed the changes to GitHub.",
      "Built the Lineage and brand page.",
      "Reworked the social post headlines from Slater and Evan's notes and sent Slater a rough budget for the eBay items.",
    ] },
    "2026-12-17": { b: [[480, 600], [660, 720], [780, 900]], t: [
      "Set up a daily sourcer post in the content gaps channel and linked each gap back to Lineage.",
      "Set up the webhook for the gap posts.",
      "Asked Manveer how the gap boost works in the new score.",
      "Updated the social post page from Slater and Evan's notes.",
    ] },
    "2026-12-18": { b: [[840, 1080]], t: [
      "Ran the full gap lab and the search check.",
      "Built a watch feature for the gap lab on a branch.",
      "Set a daily spend cap on the gap lab.",
    ] },
  },
  n: "",
  cl: "",
  q: [
    "Did you work Sat 12/12, Sun 12/13 or Mon 12/14? Any meetings?",
    "Friday team meeting: did you go? What time?",
    "Wednesday engineering meeting: did you go? What time?",
    "Any Claude Design or Figma time this week?",
    "Fri 3 to 5 PM looked personal, so it is left off. Right?",
  ],
  ev: {
    "2026-12-15": [[10, "c"], [11, "b"], [12, "c"], [14, "c"], [15, "b"], [17, "c"], [19, "c"], [21, "b"], [23, "c"]],
    "2026-12-16": [[11, "c"], [12, "bc"], [14, "c"], [16, "b"], [18, "c"], [23, "c"]],
    "2026-12-17": [[8, "c"], [9, "c"], [11, "b"], [13, "c"], [14, "c"]],
    "2026-12-18": [[14, "c"], [15, "c"], [16, "b"], [17, "c"]],
  },
  sg: {
    "2026-12-15": [[570, 600, "Standup"]],
    "2026-12-16": [[900, 960, "Engineering sync"]],
    "2026-12-18": [[660, 720, "Team meeting"]],
  },
  pay: {
    d: "2026-12-31", g: 1890.0, net: 1520.39, h: 63.0, ot: 0.0, r: 30.0, or: 45.0,
    wk: [["2026-11-21", 22.0], ["2026-11-28", 30.0], ["2026-12-05", 11.0]],
    sp: [["Marcus high-yield savings", 10, 152.04], ["Fidelity", 5, 76.02], ["Checking", null, 1292.33]],
    basis: "7/31-9/30 stubs",
    cut: "2026-12-22T09:00:00-08:00",
    cut_d: "2026-12-31",
    assumed: true,
    logged: 10,
  },
  hist: {
    n: 34, ok: 33, h: 1309.67, run: 3, since: "2026-04-03",
    w: [
      ["2026-12-05", 11.0, 0.0, "2026-12-15", "2026-12-16"],
      ["2026-11-28", 30.0, 0.0, "2026-12-07", null],
      ["2026-11-21", 22.0, 0.0, "2026-12-07", "2026-12-08"],
      ["2026-11-07", 47.0, 7.0, "2026-11-14", "2026-11-16"],
      ["2026-10-31", 52.0, 12.0, "2026-11-07", "2026-11-13"],
      ["2026-10-24", 40.0, 0.0, "2026-11-02", "2026-11-02"],
      ["2026-10-17", 26.0, 0.0, "2026-10-24", "2026-10-26"],
      ["2026-10-10", 25.0, 0.0, "2026-10-17", "2026-10-19"],
      ["2026-10-03", 38.0, 0.0, "2026-10-10", "2026-10-12"],
      ["2026-09-26", 50.5, 10.5, "2026-10-03", "2026-10-05"],
    ],
    gap: ["2026-11-14"],
  },
  set: { me: "DeJohn", to: "Naharu", tz: "Central", rem: "19:00" },
};
