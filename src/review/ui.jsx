// Small pieces every calm screen uses: icons (from the design files), the auto-growing line box,
// the glass time button over a native time input, and the bottom sheet.
import React, { useEffect, useLayoutEffect, useRef } from "react";
import { fmtClock, toInput } from "./blocks.js";

const stroke = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" };

export const Icon = {
  gear: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" {...stroke} strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  ),
  question: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" {...stroke} stroke="#6a4bc4" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="10" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01" />
    </svg>
  ),
  check: ({ size = 20, label } = {}) => (
    <svg width={size} height={size} viewBox="0 0 24 24" {...stroke} stroke="#2f7d4f" strokeWidth="2"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": "true" })}>
      <circle cx="12" cy="12" r="10" /><path d="M8 12.5l2.5 2.5L16 9.5" />
    </svg>
  ),
  clock: ({ size = 20, label, color = "#625e70" } = {}) => (
    <svg width={size} height={size} viewBox="0 0 24 24" {...stroke} stroke={color} strokeWidth="2"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": "true" })}>
      <circle cx="12" cy="12" r="10" /><path d="M12 7v5l3 2" />
    </svg>
  ),
  open: ({ label } = {}) => (
    <svg width="22" height="22" viewBox="0 0 24 24" role="img" aria-label={label}><circle cx="12" cy="12" r="5" fill="#8f74e0" /></svg>
  ),
  none: ({ label } = {}) => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#9693a3" strokeWidth="2" strokeLinecap="round" role="img" aria-label={label}><path d="M7 12h10" /></svg>
  ),
  back: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" {...stroke} strokeWidth="2" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
  ),
  left: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" {...stroke} strokeWidth="2" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
  ),
  right: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" {...stroke} strokeWidth="2" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
  ),
  down: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" {...stroke} strokeWidth="2" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
  ),
  up: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" {...stroke} strokeWidth="2" aria-hidden="true"><path d="M18 15l-6-6-6 6" /></svg>
  ),
  week: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" {...stroke} strokeWidth="2" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="3" /><path d="M3 9h18M8 2v4M16 2v4" /></svg>
  ),
  pay: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" {...stroke} strokeWidth="2" aria-hidden="true"><path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>
  ),
  plus: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
  ),
  history: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" {...stroke} strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
  ),
  send: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" {...stroke} strokeWidth="2" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>
  ),
};

// Enter never makes a new line (the bot keeps one line per bullet): it moves to the next box beside
// this one, or leaves the last.
function nextBoxOnEnter(ev) {
  if (ev.key !== "Enter" || ev.nativeEvent?.isComposing) return;
  ev.preventDefault();
  const el = ev.currentTarget;
  const boxes = [...(el.parentElement?.querySelectorAll("textarea") || [])];
  const next = boxes[boxes.indexOf(el) + 1];
  if (next) next.focus();
  else el.blur();
}

// A text box that is always tall enough for all of its text (no inner scrolling on a phone).
export function LineBox({
  value, label, onChange, className = "tc-line", maxLength = 160, placeholder, autoFocus, enterKeyHint = "next",
}) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 1}px`;
  }, [value]);
  return (
    <textarea ref={ref} className={className} rows={1} maxLength={maxLength} value={value} aria-label={label}
      placeholder={placeholder} autoFocus={autoFocus} enterKeyHint={enterKeyHint} onKeyDown={nextBoxOnEnter}
      onChange={(ev) => onChange(ev.target.value)} />
  );
}

// Shown in an action sheet while the week has unsaved edits: every send closes Time Card, so the
// week is saved first. The sheet's own form stays as it is.
export function SaveFirst({ onSave }) {
  return (
    <div className="tc-notice" role="status">
      <p>Save your week changes first. Time Card closes after each send.</p>
      <button type="button" className="tc-pill tc-pill-accent" onClick={onSave}>Save week</button>
    </div>
  );
}

// A glass button that shows a time; the native time input sits on top (invisible) so a tap opens
// the phone's own picker.
export function TimeButton({ minutes, label, onPick, text }) {
  const ref = useRef(null);
  return (
    <span className="tc-timebtn">
      <span aria-hidden="true">{text ?? fmtClock(minutes)}</span>
      <input ref={ref} type="time" step="900" aria-label={label} value={toInput(minutes)}
        onClick={() => { try { ref.current?.showPicker?.(); } catch { /* not allowed here: the input still works */ } }}
        onChange={(ev) => ev.target.value && onPick(ev.target.value)} />
    </span>
  );
}

// A sheet that slides up over the page. Tapping the dimmed page behind it closes it.
export function Sheet({ label, onClose, children, tall = false }) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);
  return (
    <>
      <div className="tc-scrim" onClick={onClose} aria-hidden="true" />
      <section className={`tc-sheet${tall ? " tc-sheet-tall" : ""}`} role="dialog" aria-modal="true" aria-label={label}>
        <div className="tc-handle" aria-hidden="true" />
        {children}
      </section>
    </>
  );
}
