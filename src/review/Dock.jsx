import React from "react";
import { Icon } from "./ui.jsx";

// The glass dock: Week, Pay, a round + (add time), History, Send.
export default function Dock({ tab, onTab, onAdd, onSend }) {
  const item = (id, label, icon) => (
    <button type="button" className={`tc-dock-item${tab === id ? " is-on" : ""}`}
      aria-current={tab === id ? "page" : undefined} onClick={() => onTab(id)}>
      {icon}{label}
    </button>
  );
  return (
    <nav className="tc-dock" aria-label="Time Card">
      {item("week", "Week", <Icon.week />)}
      {item("pay", "Pay", <Icon.pay />)}
      <button type="button" className="tc-dock-add" aria-label="Add time" onClick={onAdd}><Icon.plus /></button>
      {item("history", "History", <Icon.history />)}
      <button type="button" className="tc-dock-item" onClick={onSend}><Icon.send />Send</button>
    </nav>
  );
}
