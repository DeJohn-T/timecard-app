import React, { useEffect, useMemo, useState } from "react";
import { MAX_SEND_BYTES, pack, unpack } from "./payload.js";
import { checkBlocks, dayMinutes, mergeBlocks } from "./blocks.js";
import { dayLabel, weekDates } from "./week.js";
import { dayInText, todayCentral } from "./facts.js";
import Dock from "./Dock.jsx";
import Week from "./screens/Week.jsx";
import DaySheet from "./screens/DaySheet.jsx";
import Pay, { PaidSheet } from "./screens/Pay.jsx";
import History from "./screens/History.jsx";
import Send from "./screens/Send.jsx";
import Settings, { PasteSheet, RemSheet } from "./screens/Settings.jsx";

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
    b: (week.days?.[iso]?.b || []).map((x) => [...x]),
    t: [...(week.days?.[iso]?.t || [])],
  }]));
}

// What goes back to the bot for each day: merged blocks, trimmed lines, empty lines dropped.
function cleanDays(dates, days) {
  return Object.fromEntries(dates.map((iso) => [iso, {
    b: mergeBlocks(days[iso]?.b || []),
    t: (days[iso]?.t || []).map((s) => s.trim()).filter(Boolean),
  }]));
}

const TAB_NAMES = { week: "Week", pay: "Pay", history: "History" };

export default function ReviewApp({ search = window.location.search, tg = window.Telegram?.WebApp, now: nowProp }) {
  const loaded = useMemo(() => readWeek(search), [search]);
  const week = loaded.week;
  const [now] = useState(() => nowProp || new Date());
  const [days, setDays] = useState(() => (week ? startDays(week) : {}));
  const [closingLine, setClosingLine] = useState(week?.cl || "");
  const [questions, setQuestions] = useState(week?.q || []);
  const [tab, setTab] = useState("week");
  const [page, setPage] = useState(null); // "send" | "settings"
  const [sheet, setSheet] = useState(null); // {kind: "day", iso} | {kind: "paid" | "rem" | "paste"}
  const [problem, setProblem] = useState(null);
  const [devOut, setDevOut] = useState(null);
  const inTelegram = Boolean(tg?.initData);

  useEffect(() => {
    if (!inTelegram) return;
    try {
      tg.ready?.();
      tg.expand?.();
      tg.setHeaderColor?.("#f4f2f8");
      tg.setBackgroundColor?.("#f4f2f8");
    } catch { /* an old Telegram client: the page still works */ }
  }, [inTelegram, tg]);

  useEffect(() => { window.scrollTo?.(0, 0); }, [tab, page]);

  if (loaded.error) {
    return <main className="tc-app"><div className="tc-ground tc-ground-week" /><p className="tc-empty">{loaded.error}</p></main>;
  }

  const dates = weekDates(week.ws);
  const today = todayCentral(now);
  const totalMinutes = dates.reduce((t, iso) => t + dayMinutes(mergeBlocks(days[iso].b)), 0);
  const reply = { v: 1, ver: week.ver, ws: week.ws, days: cleanDays(dates, days), n: (week.n || "").trim(), cl: closingLine.trim(), q: questions };
  const original = { v: 1, ver: week.ver, ws: week.ws, days: cleanDays(dates, startDays(week)), n: (week.n || "").trim(), cl: (week.cl || "").trim(), q: week.q || [] };
  const edited = JSON.stringify(reply) !== JSON.stringify(original);

  // Inside Telegram the reply goes to the bot (and the page closes). Outside, it is shown instead.
  function deliver(obj) {
    const s = pack(obj);
    if (new TextEncoder().encode(s).length > MAX_SEND_BYTES) {
      setProblem("Too much text to send back at once. Shorten a few lines.");
      return false;
    }
    setProblem(null);
    if (inTelegram) tg.sendData(s);
    else setDevOut(s);
    return true;
  }

  function submitWeek(send) {
    for (const iso of dates) {
      const err = checkBlocks(days[iso].b);
      if (err) {
        setProblem(`${dayLabel(iso).name}: ${err}`);
        return;
      }
    }
    if (send) {
      const missing = dates.filter((iso) => reply.days[iso].b.length && !reply.days[iso].t.length).map((iso) => dayLabel(iso).name);
      if (missing.length) {
        setProblem(`${missing.join(", ")} ${missing.length === 1 ? "needs" : "need"} a line about what you did before it can send.`);
        return;
      }
    }
    deliver({ ...reply, send }); // a week reply: C1's shape, no "k" (missing k means week)
  }

  function act(fields) {
    if (deliver({ v: 1, k: "act", ...fields })) setSheet(null);
  }

  const openDay = (iso) => { setProblem(null); setSheet({ kind: "day", iso }); };
  const defaultDay = () => {
    if (dates.includes(today)) return today;
    const worked = dates.filter((iso) => days[iso].b.length);
    return worked[worked.length - 1] || dates[dates.length - 1];
  };
  const goTab = (id) => { setPage(null); setSheet(null); setProblem(null); setTab(id); };
  const openPage = (id) => { setSheet(null); setProblem(null); setPage(id); };
  const back = TAB_NAMES[tab];
  const ground = page || tab;

  let body;
  if (page === "send") {
    body = (
      <Send reply={reply} cl={closingLine} today={today} to={week.set?.to || "Naharu"} back={back} problem={problem}
        onBack={() => goTab(tab)} onClosing={setClosingLine}
        onSend={() => submitWeek(true)} onSave={() => submitWeek(false)} />
    );
  } else if (page === "settings") {
    body = (
      <Settings set={week.set} pay={week.pay} cl={closingLine} back={back} onBack={() => goTab(tab)}
        onLastLine={() => openPage("send")} onReminder={() => setSheet({ kind: "rem" })}
        onPaste={() => setSheet({ kind: "paste" })} />
    );
  } else if (tab === "pay") {
    body = (
      <Pay pay={week.pay} hist={week.hist} totalMinutes={totalMinutes} now={now}
        onSend={() => openPage("send")} onLogPaycheck={() => setSheet({ kind: "paid" })} />
    );
  } else if (tab === "history") {
    body = <History hist={week.hist} ws={week.ws} days={days} totalMinutes={totalMinutes} />;
  } else {
    body = (
      <Week ws={week.ws} dates={dates} days={days} questions={questions} totalMinutes={totalMinutes} edited={edited}
        pay={week.pay} hist={week.hist} now={now}
        onDrop={(q) => setQuestions((qs) => qs.filter((x) => x !== q))}
        onAddTime={(q) => openDay(dayInText(q, dates) || defaultDay())}
        onOpenDay={openDay} onSettings={() => openPage("settings")}
        onSave={() => submitWeek(false)} onReview={() => openPage("send")} />
    );
  }

  return (
    <main className={`tc-app${page ? " is-page" : ""}`}>
      <div className={`tc-ground tc-ground-${ground}`} aria-hidden="true" />
      {body}
      {!page && <Dock tab={tab} onTab={goTab} onAdd={() => openDay(defaultDay())} onSend={() => openPage("send")} />}

      {sheet?.kind === "day" && (
        <DaySheet iso={sheet.iso} dates={dates} day={days[sheet.iso]} evidence={week.ev?.[sheet.iso] || []}
          suggestions={week.sg?.[sheet.iso] || []}
          onChange={(fn) => setDays((all) => ({ ...all, [sheet.iso]: fn(all[sheet.iso]) }))}
          onGo={(iso) => setSheet({ kind: "day", iso })} onClose={() => setSheet(null)} />
      )}
      {sheet?.kind === "paid" && (
        <PaidSheet pay={week.pay} now={now} onClose={() => setSheet(null)} onLog={(paid) => act({ paid })} />
      )}
      {sheet?.kind === "rem" && <RemSheet set={week.set} onClose={() => setSheet(null)} onSave={(rem) => act({ rem })} />}
      {sheet?.kind === "paste" && <PasteSheet onClose={() => setSheet(null)} onSend={(imp) => act({ imp })} />}

      {(problem && page !== "send") || (!inTelegram && devOut) ? (
        <div className={`tc-float${page ? " is-low" : ""}`}>
          {problem && page !== "send" && <div className="tc-float-problem" role="alert">{problem}</div>}
          {!inTelegram && devOut && (
            <div className="tc-dev">
              <div className="tc-dev-head">
                <span>Not inside Telegram. This is what would go to the bot:</span>
                <button type="button" className="tc-x" aria-label="Close" onClick={() => setDevOut(null)}>{"\u00d7"}</button>
              </div>
              <pre data-testid="dev-out">{devOut}</pre>
            </div>
          )}
        </div>
      ) : null}
    </main>
  );
}
