import React from "react";
import { checkBlocks, dayMinutes, endFromInput, fmtClock, fmtHours, MAX_MIN, mergeBlocks, startFromInput } from "../blocks.js";
import { cleanText, longLine, MAX_LINE } from "../clean.js";
import { dayLabel } from "../week.js";
import { md as mdOf, stripAt, stripSpan, STRIP_FROM, STRIP_TO } from "../facts.js";
import { Icon, LineBox, Sheet, TimeButton } from "../ui.jsx";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September",
  "October", "November", "December"];
const longDate = (iso) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`;
const MAX_LINES = 6;
const DOT = { c: "#8f74e0", b: "#5d93bf" };

// "9:30 – 10 AM", "11:30 AM – 1 PM": the compact range on a suggestion chip.
function shortRange(s, e) {
  const part = (m) => {
    const [hm, ap] = fmtClock(m).split(" ");
    return { t: hm.endsWith(":00") ? hm.slice(0, -3) : hm, ap };
  };
  const a = part(s);
  const b = part(e);
  return a.ap === b.ap ? `${a.t} \u2013 ${b.t} ${b.ap}` : `${a.t} ${a.ap} \u2013 ${b.t} ${b.ap}`;
}

// CalmDay.dc.html: one day, slid up over the week.
export default function DaySheet({ iso, dates, day, evidence = [], suggestions = [], onChange, onGo, onClose }) {
  const { name } = dayLabel(iso);
  const i = dates.indexOf(iso);
  const prev = dates[i - 1];
  const next = dates[i + 1];
  const merged = mergeBlocks(day.b);
  const minutes = dayMinutes(merged);
  const problem = checkBlocks(day.b);
  const unused = suggestions.filter(([s, e]) => !merged.some(([bs, be]) => bs <= s && e <= be));
  const needsLine = minutes > 0 && !day.t.some((t) => cleanText(t));
  const long = longLine(day.t);
  const dots = evidence
    .filter(([h]) => h * 60 >= STRIP_FROM && h * 60 < STRIP_TO)
    .flatMap(([h, kinds]) => [...String(kinds)].filter((k) => DOT[k]).map((k, j) => ({ h, k, j })));
  const kindsSeen = new Set(dots.map((d) => d.k));

  const setBlock = (n, block) => onChange((d) => ({ ...d, b: d.b.map((x, j) => (j === n ? block : x)) }));
  const addBlock = (block) => onChange((d) => ({ ...d, b: [...d.b, block].sort((a, b) => a[0] - b[0]) }));
  // A new start moves the end by the same amount, so the block keeps its length. An end past 6 AM
  // stops there, and the length is kept as a third item so a later start gets it back. Picking an
  // end sets a new length.
  const moveStart = (n, v) => {
    const [s, e, want = e - s] = day.b[n];
    const ns = startFromInput(v);
    const ne = Math.min(ns + want, MAX_MIN);
    setBlock(n, ne - ns === want ? [ns, ne] : [ns, ne, want]);
  };
  // A calendar event off the quarter hour (9:35 to 10:05) is widened to it (9:30 to 10:15).
  const addSuggestion = (s, e) => addBlock([Math.floor(s / 15) * 15, Math.min(Math.ceil(e / 15) * 15, MAX_MIN)]);
  const nextFree = () => {
    const end = Math.min(day.b.reduce((m, [, e]) => Math.max(m, e), 9 * 60), MAX_MIN - 60);
    return [end, end + 60];
  };

  return (
    <Sheet label={`${name} ${mdOf(iso)}`} onClose={onClose} tall>
      <div className="tc-daynav">
        <button type="button" className="tc-pill tc-pill-glass" disabled={!prev} onClick={() => onGo(prev)}
          aria-label={prev ? `Previous day, ${dayLabel(prev).name}` : "No earlier day this week"}>
          <Icon.left />{prev ? `${dayLabel(prev).short} ${mdOf(prev)}` : ""}
        </button>
        <button type="button" className="tc-pill tc-pill-glass" disabled={!next} onClick={() => onGo(next)}
          aria-label={next ? `Next day, ${dayLabel(next).name}` : "No later day this week"}>
          {next ? `${dayLabel(next).short} ${mdOf(next)}` : ""}<Icon.right />
        </button>
      </div>

      <div className="tc-dayhead">
        <div className="tc-stack tc-gap-2">
          <h1 className="tc-dayname">{name}</h1>
          <div className="tc-sub-15">{longDate(iso)}</div>
        </div>
        <div className={`tc-dayhours${minutes ? "" : " is-zero"}`} data-testid="day-hours">{fmtHours(minutes)} h</div>
      </div>

      <div className="tc-stack tc-gap-8">
        <div className="tc-strip" aria-hidden="true">
          <div className="tc-strip-track" />
          {merged.map((b) => stripSpan(b)).filter(Boolean).map((p, n) => (
            <div key={n} className="tc-strip-bar" style={p} />
          ))}
          {dots.map(({ h, k, j }) => (
            <div key={`${h}${k}`} className="tc-strip-dot" style={{ left: stripAt(h * 60 + 30), top: `${4 + j * 8}px`, background: DOT[k] }} />
          ))}
        </div>
        <div className="tc-strip-axis" aria-hidden="true">
          <span style={{ left: "0%" }}>6a</span>
          <span className="tc-mid" style={{ left: "15%" }}>9a</span>
          <span className="tc-mid" style={{ left: "30%" }}>noon</span>
          <span className="tc-mid" style={{ left: "45%" }}>3p</span>
          <span className="tc-mid" style={{ left: "60%" }}>6p</span>
          <span className="tc-mid" style={{ left: "75%" }}>9p</span>
          <span className="tc-mid" style={{ left: "90%" }}>mid</span>
          <span className="tc-end" style={{ left: "100%" }}>2a</span>
        </div>
        {kindsSeen.size > 0 && (
          <div className="tc-legend">
            {kindsSeen.has("c") && <span><i style={{ background: DOT.c }} />Claude</span>}
            {kindsSeen.has("b") && <span><i style={{ background: DOT.b }} />Figma, Docs, Linear</span>}
          </div>
        )}
      </div>

      <div className="tc-stack tc-gap-10">
        {day.b.map(([s, e], n) => (
          <div className="tc-timerow" key={n}>
            <TimeButton minutes={s} label={`${name} start ${n + 1}`}
              onPick={(v) => moveStart(n, v)} />
            <span className="tc-dash" aria-hidden="true">{"\u2013"}</span>
            <TimeButton minutes={e} label={`${name} end ${n + 1}`} onPick={(v) => setBlock(n, [s, endFromInput(s, v)])} />
            <button type="button" className="tc-x" aria-label={`Remove ${fmtClock(s)} to ${fmtClock(e)}`}
              onClick={() => onChange((d) => ({ ...d, b: d.b.filter((_, j) => j !== n) }))}>{"\u00d7"}</button>
          </div>
        ))}
        {problem && <div className="tc-problem" role="alert">{problem}</div>}
        <div className="tc-chips">
          <button type="button" className="tc-chip" onClick={() => addBlock(nextFree())}>+ Add time</button>
          {unused.map(([s, e, title]) => (
            <button type="button" className="tc-chip tc-chip-suggest" key={`${s}-${e}-${title}`} onClick={() => addSuggestion(s, e)}>
              + {title} {shortRange(s, e)}
            </button>
          ))}
        </div>
      </div>

      <div className="tc-stack">
        <div className="tc-label">In the email</div>
        {day.t.map((t, n) => (
          <LineBox key={n} value={t} label={`${name} line ${n + 1}`} placeholder="What you did"
            onChange={(v) => onChange((d) => ({ ...d, t: d.t.map((x, j) => (j === n ? v : x)) }))} />
        ))}
        {day.t.length < MAX_LINES && (
          <button type="button" className="tc-link" onClick={() => onChange((d) => ({ ...d, t: [...d.t, ""] }))}>+ Add a line</button>
        )}
        {long > 0 && <div className="tc-need">Line {long} is longer than {MAX_LINE} characters.</div>}
        {needsLine && <div className="tc-need">Needs one line about what you did before it can send.</div>}
      </div>

      <button type="button" className="tc-primary" onClick={onClose}>Done</button>
    </Sheet>
  );
}
