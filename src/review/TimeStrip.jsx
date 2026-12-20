import React from "react";

// 6 AM to 2 AM. Bars: hours on the sheet. Dashed: calendar suggestions. Dots: what the bot saw that hour.
const FROM = 6 * 60;
const TO = 26 * 60;
const SPAN = TO - FROM;
const clamp = (m) => Math.min(Math.max(m, FROM), TO);
const left = (m) => `${((clamp(m) - FROM) / SPAN) * 100}%`;
const width = (s, e) => `${Math.max(0, clamp(e) - clamp(s)) / SPAN * 100}%`;

export default function TimeStrip({ blocks, evidence, suggestions }) {
  return (
    <div className="tc-strip" aria-hidden="true">
      {suggestions.map(([s, e], i) => (
        <div key={`s${i}`} className="tc-strip-suggest" style={{ left: left(s), width: width(s, e) }} />
      ))}
      {blocks.map(([s, e], i) => (
        <div key={`b${i}`} className="tc-strip-block" style={{ left: left(s), width: width(s, e) }} />
      ))}
      {evidence.flatMap(([h, kinds]) => kinds.split("").map((k, j) => (
        <span key={`${h}${k}`} className={`tc-dot tc-dot-${k}`} style={{ left: left(h * 60 + 30), top: `${3 + j * 6}px` }} />
      )))}
      {[9, 12, 15, 18, 21, 24].map((h) => (
        <span key={h} className="tc-tick" style={{ left: left(h * 60) }}>{h % 12 || 12}{h % 24 < 12 ? "a" : "p"}</span>
      ))}
    </div>
  );
}
