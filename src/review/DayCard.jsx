import React, { useLayoutEffect, useRef } from "react";
import { dayMinutes, endFromInput, fmtClock, fmtHours, MAX_MIN, startFromInput, toInput } from "./blocks.js";
import { dayLabel } from "./week.js";
import TimeStrip from "./TimeStrip.jsx";

// A line about the day, always tall enough to show all of its text (no inner scrolling on a phone).
function LineBox({ value, label, onChange }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  return (
    <textarea ref={ref} rows={1} maxLength={160} value={value} aria-label={label}
      onChange={(ev) => onChange(ev.target.value)} />
  );
}

export default function DayCard({ iso, day, evidence, suggestions, onChange }) {
  const { name, md } = dayLabel(iso);
  const minutes = dayMinutes(day.b);
  const setBlock = (i, block) => onChange((d) => ({ ...d, b: d.b.map((x, j) => (j === i ? block : x)) }));
  const addBlock = (block) => onChange((d) => ({ ...d, b: [...d.b, block] }));
  const nextFree = () => {
    const end = day.b.reduce((m, [, e]) => Math.max(m, e), 9 * 60);
    return [end, Math.min(end + 60, MAX_MIN)];
  };
  const unused = suggestions.filter(([s, e]) => !day.b.some(([bs, be]) => bs <= s && e <= be));
  const needsLine = minutes > 0 && !day.t.some((t) => t.trim());

  return (
    <section className={`tc-card tc-day${minutes ? "" : " tc-day-off"}`}>
      <div className="tc-day-head">
        <h2>{name}<span className="tc-md">{md}</span></h2>
        <span className="tc-day-hours">{minutes ? `${fmtHours(minutes)} h` : "off"}</span>
      </div>
      <TimeStrip blocks={day.b} evidence={evidence} suggestions={suggestions} />
      {day.b.map(([s, e], i) => (
        <div className="tc-block" key={i}>
          <input type="time" step="900" aria-label={`${name} start ${i + 1}`} value={toInput(s)}
            onChange={(ev) => {
              if (!ev.target.value) return;
              const ns = startFromInput(ev.target.value);
              setBlock(i, [ns, Math.max(e, ns + 15)]);
            }} />
          <span className="tc-dash">to</span>
          <input type="time" step="900" aria-label={`${name} end ${i + 1}`} value={toInput(e)}
            onChange={(ev) => ev.target.value && setBlock(i, [s, endFromInput(s, ev.target.value)])} />
          <button type="button" className="tc-x" aria-label={`Remove ${name} ${fmtClock(s)}`}
            onClick={() => onChange((d) => ({ ...d, b: d.b.filter((_, j) => j !== i) }))}>×</button>
        </div>
      ))}
      <div className="tc-row">
        <button type="button" className="tc-add" onClick={() => addBlock(nextFree())}>+ Add time</button>
        {unused.map(([s, e, title]) => (
          <button type="button" className="tc-suggest" key={`${s}-${title}`} onClick={() => addBlock([s, e])}>
            + {title} {fmtClock(s)}–{fmtClock(e)}
          </button>
        ))}
      </div>
      <div className="tc-bullets">
        {day.t.map((t, i) => (
          <div className="tc-bullet" key={i}>
            <LineBox value={t} label={`${name} line ${i + 1}`}
              onChange={(v) => onChange((d) => ({ ...d, t: d.t.map((x, j) => (j === i ? v : x)) }))} />
            <button type="button" className="tc-x" aria-label={`Remove ${name} line ${i + 1}`}
              onClick={() => onChange((d) => ({ ...d, t: d.t.filter((_, j) => j !== i) }))}>×</button>
          </div>
        ))}
        {day.t.length < 6 && (
          <button type="button" className="tc-add" onClick={() => onChange((d) => ({ ...d, t: [...d.t, ""] }))}>
            + Add a line
          </button>
        )}
        {needsLine && <p className="tc-need">Needs one line about what you did before it can send.</p>}
      </div>
    </section>
  );
}
