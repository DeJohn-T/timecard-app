import React, { useState } from "react";
import { fmtClock } from "../blocks.js";
import { num } from "../facts.js";
import { Icon, Sheet, TimeButton } from "../ui.jsx";

export const MAX_PASTE = 2000;

const hhmmToMin = (s) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
const minToHhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

function Row({ k, v, onClick }) {
  if (!onClick) {
    return <div className="tc-row"><span>{k}</span><span className="tc-row-v">{v}</span></div>;
  }
  return (
    <button type="button" className="tc-row tc-row-btn" onClick={onClick}>
      <span>{k}</span><span className="tc-row-v">{v}</span><span className="tc-row-go" aria-hidden="true">{"\u203a"}</span>
    </button>
  );
}

// CalmSettings.dc.html, without "Send without asking" and "A screenshot" (neither is built).
export default function Settings({ set, pay, cl, back, onBack, onLastLine, onReminder, onPaste }) {
  const rem = hhmmToMin(set?.rem);
  const accounts = (pay?.sp || [])
    .slice().sort((a, b) => (a[1] == null ? -1 : 0) - (b[1] == null ? -1 : 0))
    .map(([name]) => String(name).split(" ")[0]);
  return (
    <div className="tc-page tc-gap-22">
      <button type="button" className="tc-back" onClick={onBack}><Icon.back />{back}</button>
      <h1 className="tc-h1-34">Settings</h1>

      <section className="tc-list">
        <h2 className="tc-list-head">The email</h2>
        {set ? (
          <>
            <Row k="Your name" v={set.me} />
            <Row k="Goes to" v={set.to} />
            <Row k="Time zone" v={set.tz} />
          </>
        ) : <p className="tc-missing tc-list-missing">Name, who it goes to and time zone are not in this link.</p>}
        <Row k="Last line" v={(cl || "").trim() ? "Your pick" : "By the day you send"} onClick={onLastLine} />
      </section>

      <section className="tc-list">
        <h2 className="tc-list-head">Pay</h2>
        {pay ? (
          <>
            <Row k="Rate" v={`$${num(pay.r)}${pay.or ? ` \u00b7 OT $${num(pay.or)} past 40` : ""}`} />
            {accounts.length > 0 && <Row k="Where it goes" v={accounts.join(", ")} />}
            <Row k="Paychecks logged" v={num(pay.logged || 0)} />
          </>
        ) : <p className="tc-missing tc-list-missing">Pay is not in this link.</p>}
      </section>

      <section className="tc-list">
        <h2 className="tc-list-head">The bot</h2>
        <Row k="Reminder" v={rem != null ? `${fmtClock(rem)}, once a day` : "Not in this link"} onClick={onReminder} />
        <div className="tc-row tc-row-tall">
          <span className="tc-row-text">
            <span>Tell me when Naharu confirms</span>
            <span className="tc-row-note">A message in the chat, and a check in History</span>
          </span>
          <span className="tc-switch is-on" role="img" aria-label="On"><span /></span>
        </div>
      </section>

      <section className="tc-stack tc-gap-10">
        <h2 className="tc-list-head tc-list-head-flat">Add hours from somewhere else</h2>
        <button type="button" className="tc-glass-btn" onClick={onPaste}>Paste text</button>
        <div className="tc-foot">Or just send it to the bot in the chat. It reads it the same way.</div>
      </section>
    </div>
  );
}

// The reminder time, same as /remind HH:MM.
export function RemSheet({ set, notice, onClose, onSave }) {
  const [m, setM] = useState(hhmmToMin(set?.rem) ?? 19 * 60);
  return (
    <Sheet label="Reminder" onClose={onClose}>
      <div className="tc-stack tc-gap-4">
        <h1 className="tc-sheet-title">Reminder</h1>
        <div className="tc-sub">Once a day, at this time.</div>
      </div>
      <div className="tc-remrow">
        <TimeButton minutes={m} label="Reminder time" onPick={(v) => setM(hhmmToMin(v))} />
      </div>
      {notice}
      <button type="button" className="tc-primary" onClick={() => onSave(minToHhmm(m))}>Save reminder</button>
    </Sheet>
  );
}

// Paste hours from somewhere else: the bot reads it like a typed message.
export function PasteSheet({ notice, onClose, onSend }) {
  const [text, setText] = useState("");
  const [err, setErr] = useState(null);
  const send = () => {
    const t = text.trim();
    if (!t) setErr("Paste something first.");
    else if (t.length > MAX_PASTE) setErr(`That is ${t.length} characters. The bot takes ${MAX_PASTE} at a time.`);
    else { setErr(null); onSend(t); }
  };
  return (
    <Sheet label="Paste hours" onClose={onClose}>
      <div className="tc-stack tc-gap-4">
        <h1 className="tc-sheet-title">Paste hours</h1>
        <div className="tc-sub">A note, a calendar export, a message. The bot reads it like something you typed.</div>
      </div>
      <textarea className="tc-paste" aria-label="Pasted hours" value={text} maxLength={MAX_PASTE}
        placeholder="Tue 10 AM to 2 PM, fixed the crawler numbers" onChange={(e) => setText(e.target.value)} />
      <div className="tc-foot tc-right">{text.trim().length} / {MAX_PASTE}</div>
      {err && <div className="tc-problem" role="alert">{err}</div>}
      {notice}
      <button type="button" className="tc-primary" onClick={send}>Send to the bot</button>
    </Sheet>
  );
}
