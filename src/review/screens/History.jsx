import React from "react";
import { md, num, plural, shortDate, topics, weekBars, weekRange, weekRows } from "../facts.js";
import { Icon } from "../ui.jsx";

const TOPIC_COLORS = ["#8f74e0", "#bfaef0", "#46424f", "#6f9fc4", "#9cbfa6", "#b5b0c2"];
const BAR_MAX_PX = 92;

function Mark({ kind }) {
  if (kind === "ok") return <Icon.check size={22} label="Confirmed" />;
  if (kind === "wait") return <Icon.clock size={22} label="Waiting for a reply" />;
  if (kind === "open") return <Icon.open label="Not sent" />;
  return <Icon.none label="No sheet" />;
}

// CalmHistory.dc.html: every week sent, this week's draft, and where this week's time went.
export default function History({ hist, ws, days, totalMinutes }) {
  const where = topics(days);
  const whereBlock = (
    <div className="tc-stack tc-gap-12">
      <div className="tc-section-head">
        <h2>Where this week went</h2>
        <div className="tc-section-note">hours on lines that mention it</div>
      </div>
      {where.length ? (
        <>
          <div className="tc-split" aria-hidden="true">
            {where.map((t, i) => <span key={t.name} style={{ flex: t.hours, background: TOPIC_COLORS[i] }} />)}
          </div>
          <div className="tc-topics">
            {where.map((t, i) => (
              <div key={t.name} className="tc-topic">
                <span className="tc-topic-name"><span className="tc-swatch" style={{ background: TOPIC_COLORS[i] }} />{t.name}</span>
                <span className="tc-num">{num(t.hours, 1)} h</span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="tc-sub">No lines with hours yet this week.</div>
      )}
    </div>
  );

  if (!hist) {
    return (
      <div className="tc-screen tc-gap-22">
        <div className="tc-head tc-head-44"><div className="tc-head-title">History</div></div>
        <p className="tc-missing">History is not in this link. Open Time Card again from 5ivebot, or ask the bot /history.</p>
        {whereBlock}
      </div>
    );
  }

  const waiting = Math.max(0, (hist.n || 0) - (hist.ok || 0));
  const bars = weekBars(hist, ws, totalMinutes);
  const top = Math.max(1, ...bars.map((b) => b.h));
  const rows = weekRows(hist, ws, totalMinutes);

  return (
    <div className="tc-screen tc-gap-22">
      <div className="tc-head tc-head-44">
        <div className="tc-head-title">History</div>
        {hist.since && <div className="tc-head-note">since {shortDate(hist.since)}</div>}
      </div>

      <div className="tc-stack tc-gap-4">
        <h1 className="tc-h1-44">{plural(hist.n || 0, "week sent", "weeks sent")}</h1>
        <div className="tc-sub-15">{num(hist.ok || 0)} confirmed by Naharu{waiting ? ` \u00b7 ${waiting} waiting` : ""}</div>
        <div className="tc-stats">
          <div><span className="tc-stat">{num(hist.h || 0)} h</span><span className="tc-stat-label">sent in all</span></div>
          <div><span className="tc-stat">{plural(hist.run || 0, "week", "weeks")}</span><span className="tc-stat-label">sent in a row</span></div>
        </div>
      </div>

      <div className="tc-stack tc-gap-8">
        <h2 className="tc-h2">Hours per week</h2>
        <div className="tc-cols" data-testid="week-bars">
          {bars.map((b) => (
            <div key={b.ws} className="tc-col" title={weekRange(b.ws)}>
              <span className="tc-col-label">{b.h ? num(b.h, 1) : "\u2013"}</span>
              <span className={`tc-col-bar${b.draft ? " is-draft" : ""}`}
                style={{ height: `${Math.max(3, Math.round((b.h / top) * BAR_MAX_PX))}px` }} />
            </div>
          ))}
        </div>
        <div className="tc-cols tc-cols-axis" aria-hidden="true">
          {bars.map((b) => <span key={b.ws}>{md(b.ws)}</span>)}
        </div>
      </div>

      {whereBlock}

      <div className="tc-stack tc-gap-16">
        {rows.map((r) => (
          <div key={r.ws} className="tc-histrow">
            <Mark kind={r.kind} />
            <div className="tc-stack tc-gap-2 tc-minw0">
              <span className="tc-histrow-range">{weekRange(r.ws)}</span>
              <span className="tc-histrow-status">{r.status}</span>
            </div>
            <span className="tc-histrow-hours">{r.hours}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
