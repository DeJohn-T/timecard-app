import React, { useState } from "react";
import { dayMinutes, fmtHours, mergeBlocks } from "../blocks.js";
import { dayLabel } from "../week.js";
import { cutLine, lastSent, stripSpan, weekRange } from "../facts.js";
import { Icon } from "../ui.jsx";

const answerLabel = (q) => (/\bright\?\s*$/i.test(q) ? "Right" : "No");

// CalmWeek.dc.html: the week at a glance.
export default function Week({
  ws, dates, days, questions, totalMinutes, edited, pay, hist, now,
  onDrop, onAddTime, onOpenDay, onSettings, onSave, onReview,
}) {
  const [open, setOpen] = useState(false);
  const cut = cutLine(pay, now);
  const last = lastSent(hist, ws);
  const n = questions.length;
  const showList = open && n > 0;

  return (
    <div className="tc-screen tc-gap-16">
      <div className="tc-head">
        <div className="tc-head-title">{weekRange(ws)}</div>
        <button type="button" className="tc-round" aria-label="Settings" onClick={onSettings}><Icon.gear /></button>
      </div>

      <div className="tc-stack tc-gap-6">
        <div className="tc-total-row">
          <h1 className="tc-big tc-total-num">{fmtHours(totalMinutes)}</h1>
          <div className="tc-total-unit">{totalMinutes === 60 ? "hour" : "hours"}</div>
        </div>
        <div className="tc-status"><span className="tc-status-dot" aria-hidden="true" />Not sent yet</div>
        {cut && <div className="tc-sub" data-testid="cut-line">{cut}</div>}
      </div>

      <button type="button" className="tc-glass tc-check" aria-expanded={showList} disabled={!n}
        onClick={() => setOpen((o) => !o)}>
        {n ? <Icon.question /> : <Icon.check />}
        <span className="tc-check-label">
          {n ? `${n} ${n === 1 ? "thing" : "things"} the bot isn\u2019t sure about` : "Nothing left to check"}
        </span>
        {n > 0 && <span className="tc-chevron" aria-hidden="true">{open ? <Icon.up /> : <Icon.down />}</span>}
      </button>
      {showList && (
        <div className="tc-questions">
          {questions.map((q) => (
            <div className="tc-q" key={q}>
              <div className="tc-q-text">{q}</div>
              <div className="tc-q-actions">
                <button type="button" className="tc-pill tc-pill-accent" onClick={() => onAddTime(q)}>Add time</button>
                <button type="button" className="tc-pill tc-pill-quiet" onClick={() => onDrop(q)}>{answerLabel(q)}</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="tc-stack tc-gap-6">
        {dates.map((iso) => {
          const blocks = mergeBlocks(days[iso].b);
          const mins = dayMinutes(blocks);
          const { short, md, name } = dayLabel(iso);
          return (
            <button type="button" key={iso} className={`tc-dayrow${mins ? "" : " is-off"}`}
              aria-label={`${name} ${md}, ${mins ? `${fmtHours(mins)} hours` : "no hours"}`} onClick={() => onOpenDay(iso)}>
              <span className="tc-dayrow-name"><span className="tc-dayrow-dow">{short}</span><span className="tc-dayrow-md">{md}</span></span>
              <span className="tc-track">
                {blocks.map((b) => stripSpan(b)).filter(Boolean).map((p, i) => (
                  <span key={i} className="tc-track-bar" style={p} />
                ))}
              </span>
              <span className="tc-dayrow-hours">{mins ? fmtHours(mins) : "\u2013"}</span>
            </button>
          );
        })}
        <div className="tc-dayrow tc-axis" aria-hidden="true">
          <span />
          <span className="tc-axis-labels">
            <span style={{ left: "0%" }}>6a</span>
            <span className="tc-mid" style={{ left: "30%" }}>noon</span>
            <span className="tc-mid" style={{ left: "60%" }}>6p</span>
            <span className="tc-mid" style={{ left: "90%" }}>mid</span>
          </span>
          <span />
        </div>
      </div>

      {last && (
        <div className="tc-last">
          {last.ok ? <Icon.check /> : <Icon.clock />}
          <span>{last.text}</span>
        </div>
      )}

      {edited && <button type="button" className="tc-glass-btn tc-save" onClick={onSave}>Save changes</button>}
      <button type="button" className="tc-primary" onClick={onReview}>Review and send</button>
    </div>
  );
}
