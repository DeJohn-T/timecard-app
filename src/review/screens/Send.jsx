import React, { useState } from "react";
import { fmtHours } from "../blocks.js";
import { cleanText } from "../clean.js";
import { CLOSING_WEEK, CLOSING_WEEKEND, closing, emailParts } from "../emailText.js";
import { plural } from "../facts.js";
import { Icon, LineBox } from "../ui.jsx";

// The automatic last line ends in "week!" or "weekend!": that word is shown in the accent color.
function ClosingLine({ text }) {
  const auto = text === CLOSING_WEEK || text === CLOSING_WEEKEND;
  if (!auto) return <p>{text}</p>;
  const word = text === CLOSING_WEEK ? "week" : "weekend";
  return <p>{text.slice(0, text.lastIndexOf(word))}<span className="tc-email-word">{word}</span>!</p>;
}

// CalmSend.dc.html: the exact email, the last line, and Send to Naharu / Save, send later.
export default function Send({ reply, cl = "", today, to, back, problem, onBack, onClosing, onSend, onSave, onEditDay }) {
  const p = emailParts(reply, today);
  const autoLine = closing("", today);
  const autoWord = autoLine === CLOSING_WEEKEND ? "weekend" : "week";
  const set = cl.trim();
  const isPick = set === CLOSING_WEEK || set === CLOSING_WEEKEND;
  const [own, setOwn] = useState(Boolean(set) && !isPick);
  // While "My own" is open: what is typed, and the line it falls back to while the box is empty or
  // says the same thing ("" = automatic, or the week/weekend pick from before My own was tapped).
  const [text, setText] = useState(own ? cl : "");
  const [base, setBase] = useState(own ? "" : set);
  const picked = own ? "own" : set === CLOSING_WEEK ? "week" : set === CLOSING_WEEKEND ? "weekend" : autoWord;
  const pick = (word) => {
    setOwn(false);
    setText("");
    onClosing(word === autoWord ? "" : word === "week" ? CLOSING_WEEK : CLOSING_WEEKEND);
  };
  // Tapping My own changes nothing yet: cl changes only when a different line is typed.
  const pickOwn = () => {
    if (own) return;
    setOwn(true);
    setBase(set);
    setText("");
  };
  const typeOwn = (v) => {
    setText(v);
    const typed = cleanText(v);
    onClosing(typed && typed !== closing(base, today) ? v : base);
  };
  const workedDays = p.sections.length;
  const hint = own ? (cleanText(text) ? "Your own line, word for word." : "Left empty, the email keeps the line it has now.")
    : set ? "Kept as picked, whatever day it sends."
      : "Picked for you by the day you send.";

  return (
    <div className="tc-page tc-gap-20">
      <button type="button" className="tc-back" onClick={onBack}><Icon.back />{back}</button>

      <div className="tc-stack tc-gap-4">
        <h1 className="tc-h1-34">To {to}</h1>
        <div className="tc-sub-15">
          Word for word. {fmtHours(p.totalMinutes)} {p.totalMinutes === 60 ? "hour" : "hours"} over {plural(workedDays, "day", "days")}.
        </div>
      </div>

      <ol className="tc-steps" aria-label="Where this week is">
        <li aria-current="step"><span className="tc-step-bar is-on" /><span className="tc-step-on">Drafted</span></li>
        <li><span className="tc-step-bar" /><span>Sent</span></li>
        <li><span className="tc-step-bar" /><span>{to} confirms</span></li>
      </ol>

      <article className="tc-email" aria-label="The email" data-testid="email">
        <div className="tc-email-subject">{p.subject}</div>
        <p>{p.greeting}</p>
        <p>{p.intro}</p>
        {p.note && <p>{p.note}</p>}
        <p className="tc-strong">{p.total}</p>
        {p.sections.map((s) => (
          <div key={s.iso}>
            <div className="tc-email-dayhead">
              <div className="tc-strong">{s.head}</div>
              {onEditDay && (
                <button type="button" className="tc-email-edit" onClick={() => onEditDay(s.iso)}
                  aria-label={`Edit ${s.head.split(",")[0]}`}>Edit</button>
              )}
            </div>
            {s.bullets.length > 0 && <div className="tc-email-lines">{s.bullets.map((b) => `  - ${b}`).join("\n")}</div>}
          </div>
        ))}
        <ClosingLine text={p.closing} />
        <p className="tc-preline">{p.signoff}</p>
      </article>

      <div className="tc-stack tc-gap-8">
        <div className="tc-label">Last line</div>
        <div className="tc-choices" role="radiogroup" aria-label="Last line">
          {["week", "weekend"].map((w) => (
            <button key={w} type="button" role="radio" aria-checked={picked === w}
              className={`tc-choice${picked === w ? " is-on" : ""}`} onClick={() => pick(w)}>{w}</button>
          ))}
          <button type="button" role="radio" aria-checked={picked === "own"}
            className={`tc-choice tc-choice-own${picked === "own" ? " is-on" : ""}`}
            onClick={pickOwn}>My own</button>
        </div>
        {own && (
          <LineBox className="tc-field-line" value={text} label="Your own last line" maxLength={160}
            placeholder="Your last line" enterKeyHint="done" onChange={typeOwn} />
        )}
        <div className="tc-foot">{hint}</div>
      </div>

      {problem && <div className="tc-problem" role="alert">{problem}</div>}
      <button type="button" className="tc-primary tc-primary-56" onClick={onSend}>Send to {to}</button>
      <button type="button" className="tc-glass-btn" onClick={onSave}>Save, send later</button>
      <div className="tc-foot tc-center">You confirm once more in the chat. When {to} replies, the Week and History tabs show it.</div>
    </div>
  );
}
