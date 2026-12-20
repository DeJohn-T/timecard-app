import React, { useMemo, useState } from "react";
import { MAX_SEND_BYTES, pack, unpack } from "./payload.js";
import { checkBlocks, dayMinutes, fmtHours, mergeBlocks } from "./blocks.js";
import { dayLabel, rangeLabel, weekDates } from "./week.js";
import DayCard from "./DayCard.jsx";

export function readWeek(search) {
  const w = new URLSearchParams(search).get("w");
  if (!w) return { error: "Open Time Card from 5ivebot in Telegram." };
  try {
    return { week: unpack(w) };
  } catch {
    return { error: "This link is broken. Open Time Card again from 5ivebot." };
  }
}

function startDays(week) {
  return Object.fromEntries(weekDates(week.ws).map((iso) => [iso, {
    b: (week.days[iso]?.b || []).map((x) => [...x]),
    t: [...(week.days[iso]?.t || [])],
  }]));
}

export default function ReviewApp({ search = window.location.search, tg = window.Telegram?.WebApp }) {
  const loaded = useMemo(() => readWeek(search), [search]);
  const week = loaded.week;
  const [days, setDays] = useState(() => (week ? startDays(week) : {}));
  const [note, setNote] = useState(week?.n || "");
  const [closing, setClosing] = useState(week?.cl || "");
  const [questions, setQuestions] = useState(week?.q || []);
  const [problem, setProblem] = useState(null);
  const [devOut, setDevOut] = useState(null);
  const inTelegram = Boolean(tg && tg.platform && tg.platform !== "unknown");

  if (loaded.error) {
    return <main className="tc-review"><p className="tc-empty">{loaded.error}</p></main>;
  }

  const dates = weekDates(week.ws);
  const was = dates.reduce((t, iso) => t + dayMinutes(week.days[iso]?.b || []), 0);
  const total = dates.reduce((t, iso) => t + dayMinutes(mergeBlocks(days[iso].b)), 0);

  function submit(send) {
    for (const iso of dates) {
      const err = checkBlocks(days[iso].b);
      if (err) {
        setProblem(`${dayLabel(iso).name}: ${err}`);
        return;
      }
    }
    const reply = {
      v: 1, ver: week.ver, ws: week.ws,
      days: Object.fromEntries(dates.map((iso) => [iso, {
        b: mergeBlocks(days[iso].b),
        t: days[iso].t.map((s) => s.trim()).filter(Boolean),
      }])),
      n: note.trim(), cl: closing.trim(), q: questions, send,
    };
    const s = pack(reply);
    if (new TextEncoder().encode(s).length > MAX_SEND_BYTES) {
      setProblem("Too much text to send back at once. Shorten a few lines.");
      return;
    }
    setProblem(null);
    if (inTelegram) tg.sendData(s);
    else setDevOut(s);
  }

  return (
    <main className="tc-review">
      <header className="tc-head">
        <div className="tc-brand">Time Card</div>
        <div className="tc-week">{rangeLabel(dates)}</div>
        <div className="tc-total"><span className="tc-total-num">{fmtHours(total)}</span>hours</div>
        {total !== was && <div className="tc-was">the bot had {fmtHours(was)}</div>}
      </header>
      <div className="tc-legend">
        <span><i className="tc-dot tc-dot-c" /> Claude</span>
        <span><i className="tc-dot tc-dot-b" /> web</span>
        <span><i className="tc-legend-suggest" /> calendar</span>
      </div>
      {questions.length > 0 && (
        <section className="tc-card tc-questions">
          <h2>Still open</h2>
          {questions.map((q) => (
            <div className="tc-q" key={q}>
              <span>{q}</span>
              <button type="button" onClick={() => setQuestions((qs) => qs.filter((x) => x !== q))}>Done</button>
            </div>
          ))}
        </section>
      )}
      {dates.map((iso) => (
        <DayCard key={iso} iso={iso} day={days[iso]} evidence={week.ev?.[iso] || []}
          suggestions={week.sg?.[iso] || []}
          onChange={(fn) => setDays((all) => ({ ...all, [iso]: fn(all[iso]) }))} />
      ))}
      <section className="tc-card">
        <label className="tc-field">Note above the total
          <input value={note} maxLength={160} placeholder="Optional" onChange={(e) => setNote(e.target.value)} />
        </label>
        <label className="tc-field">Last line of the email
          <input value={closing} maxLength={160} placeholder="Automatic: week or weekend, by the day you send"
            onChange={(e) => setClosing(e.target.value)} />
        </label>
      </section>
      {problem && <p className="tc-problem" role="alert">{problem}</p>}
      {!inTelegram && <p className="tc-hint">Not inside Telegram: Save shows what would go to the bot.</p>}
      {!inTelegram && devOut && <pre className="tc-dev" data-testid="dev-out">{devOut}</pre>}
      <footer className="tc-actions">
        <button type="button" className="tc-save" onClick={() => submit(false)}>Save</button>
        <button type="button" className="tc-send" onClick={() => submit(true)}>Save and send</button>
      </footer>
    </main>
  );
}
