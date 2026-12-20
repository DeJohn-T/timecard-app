import React, { useState } from "react";
import { fmtHours } from "../blocks.js";
import {
  addDays, centralLabel, daysBetween, dowDate, grossFor, histWeeks, money0, num, shortDate, todayCentral, weekRange,
} from "../facts.js";
import { Sheet } from "../ui.jsx";

const SPLIT_COLORS = ["#46424f", "#8f74e0", "#6f9fc4", "#bfaef0", "#9cbfa6", "#b5b0c2"];

function whenText(days) {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days > 1) return `in ${days} days`;
  return days === -1 ? "yesterday" : `${-days} days ago`;
}

// Where the take-home goes: the rest-of-it account (no percent) first, like the design.
function splitRows(sp) {
  const rows = (sp || []).map(([name, pct, amt]) => ({ name, pct, amt }));
  const rest = rows.filter((r) => r.pct == null);
  const set = rows.filter((r) => r.pct != null);
  const fixed = set.reduce((t, r) => t + Number(r.pct || 0), 0);
  return [...rest, ...set].map((r, i) => ({
    ...r,
    color: SPLIT_COLORS[i % SPLIT_COLORS.length],
    flex: r.pct != null ? Number(r.pct) : Math.max(0, 100 - fixed) / Math.max(rest.length, 1),
  }));
}

// CalmPay.dc.html: the next check.
export default function Pay({ pay, hist, totalMinutes, now, onSend, onLogPaycheck }) {
  if (!pay) {
    return (
      <div className="tc-screen tc-gap-22">
        <div className="tc-head tc-head-44"><div className="tc-head-title">Pay</div></div>
        <p className="tc-missing">Pay is not in this link. Open Time Card again from 5ivebot, or ask the bot /pay.</p>
      </div>
    );
  }
  const today = todayCentral(now);
  const hasNet = pay.net != null;
  const wk = pay.wk || [];
  const scale = Math.max(40, ...wk.map(([, h]) => Number(h) || 0),
    ...Object.values(histWeeks(hist)).map((r) => Number(r.h) || 0));
  const joins = pay.cut_d || pay.d;
  const cutPast = pay.cut && now > new Date(pay.cut);
  const rows = splitRows(pay.sp);

  return (
    <div className="tc-screen tc-gap-22">
      <div className="tc-head tc-head-44">
        <div className="tc-head-title">Pay</div>
        {pay.r != null && <div className="tc-head-note">${num(pay.r)} an hour{pay.or ? ` \u00b7 OT $${num(pay.or)}` : ""}</div>}
      </div>

      <div className="tc-stack tc-gap-6">
        <div className="tc-sub">Next check {"\u00b7"} {dowDate(pay.d)} {"\u00b7"} {whenText(daysBetween(today, pay.d))}</div>
        <h1 className="tc-big tc-big-76" data-testid="take-home">{money0(hasNet ? pay.net : pay.g)}</h1>
        <div className="tc-sub-15">
          {hasNet ? `take-home, about ${money0(pay.g)} before taxes` : "before taxes. No take-home model yet."}
        </div>
      </div>

      {wk.length > 0 && (
        <div className="tc-stack tc-gap-12">
          <div className="tc-section-head">
            <h2>On this check</h2>
            <div>{num(pay.h)} hours{pay.ot > 0 ? ` \u00b7 ${num(pay.ot)} h overtime` : ""}</div>
          </div>
          <div className="tc-weekbars">
            {wk.map(([ws, h]) => (
              <React.Fragment key={ws}>
                <span>{weekRange(ws)}</span>
                <span className="tc-meter"><span style={{ width: `${Math.min(100, (Number(h) / scale) * 100)}%` }} /></span>
                <span className="tc-num">{num(h)}</span>
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {totalMinutes > 0 && (
        <button type="button" className="tc-glass tc-cardlink" onClick={onSend}>
          <span className="tc-cardlink-text">
            <span className="tc-cardlink-title">
              {joins === pay.d && !cutPast
                ? `This week's ${fmtHours(totalMinutes)} h could join it`
                : `This week's ${fmtHours(totalMinutes)} h goes on a later check`}
            </span>
            <span className="tc-cardlink-sub">
              About +{money0(grossFor(totalMinutes, pay))} before taxes
              {pay.cut && !cutPast ? ` if sent before ${centralLabel(new Date(pay.cut))}` : ""}
            </span>
          </span>
          <span className="tc-cardlink-go">Send</span>
        </button>
      )}

      {rows.length > 0 && (
        <div className="tc-stack tc-gap-12">
          <h2 className="tc-h2">Where it goes</h2>
          <div className="tc-split" aria-hidden="true">
            {rows.map((r) => <span key={r.name} style={{ flex: r.flex, background: r.color }} />)}
          </div>
          <div className="tc-stack tc-gap-8 tc-split-rows">
            {rows.map((r) => (
              <div key={r.name} className="tc-split-row">
                <span className="tc-split-name"><span className="tc-swatch" style={{ background: r.color }} />{r.name}{r.pct != null ? ` \u00b7 ${num(r.pct)}%` : ""}</span>
                <span className="tc-num">{r.amt != null ? money0(r.amt) : "\u2013"}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <button type="button" className="tc-glass-btn" onClick={onLogPaycheck}>Log a paycheck</button>
      <div className="tc-foot">
        {pay.basis ? `Take-home is modelled from your ${pay.basis}. ` : ""}
        Log the {shortDate(pay.d)} stub and the bot checks it against these hours.
      </div>
    </div>
  );
}

// "Log a paycheck": same as /paid M/D gross G net N in the chat.
export function PaidSheet({ pay, now, notice, onClose, onLog }) {
  const today = todayCentral(now);
  const [d, setD] = useState(pay?.d || today);
  const [g, setG] = useState("");
  const [net, setNet] = useState("");
  const [err, setErr] = useState(null);

  function submit(ev) {
    ev.preventDefault();
    const gross = Number(String(g).replace(/[$,\s]/g, ""));
    const take = Number(String(net).replace(/[$,\s]/g, ""));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Math.abs(daysBetween(today, d)) > 120) {
      setErr("Pick the pay date on the stub (within 120 days of today).");
    } else if (!(gross > 0) || !(take > 0)) {
      setErr("Type the gross and the take-home from the stub.");
    } else if (take > gross) {
      setErr("Take-home can't be more than gross.");
    } else {
      setErr(null);
      onLog({ d, g: Math.round(gross * 100) / 100, net: Math.round(take * 100) / 100 });
    }
  }

  return (
    <Sheet label="Log a paycheck" onClose={onClose}>
      <form className="tc-stack tc-gap-16" onSubmit={submit}>
        <div className="tc-stack tc-gap-4">
          <h1 className="tc-sheet-title">Log a paycheck</h1>
          <div className="tc-sub">From the stub. The bot checks it against the hours you sent.</div>
        </div>
        <label className="tc-field">
          <span>Pay date</span>
          <input type="date" value={d} min={addDays(today, -120)} max={addDays(today, 120)}
            onChange={(e) => setD(e.target.value)} />
        </label>
        <label className="tc-field">
          <span>Gross</span>
          <input inputMode="decimal" value={g} placeholder={pay?.g != null ? `about ${money0(pay.g)}` : "$0.00"}
            onChange={(e) => setG(e.target.value)} />
        </label>
        <label className="tc-field">
          <span>Take-home</span>
          <input inputMode="decimal" value={net} placeholder={pay?.net != null ? `about ${money0(pay.net)}` : "$0.00"}
            onChange={(e) => setNet(e.target.value)} />
        </label>
        {err && <div className="tc-problem" role="alert">{err}</div>}
        {notice}
        <button type="submit" className="tc-primary">Log it</button>
      </form>
    </Sheet>
  );
}
