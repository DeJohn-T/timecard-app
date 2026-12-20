const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const parse = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

export function weekDates(ws) {
  const start = parse(ws).getTime();
  return Array.from({ length: 7 }, (_, i) => new Date(start + i * 86400000).toISOString().slice(0, 10));
}

export function dayLabel(iso) {
  const d = parse(iso);
  const name = DAYS[d.getUTCDay()];
  return { name, short: name.slice(0, 3), md: `${d.getUTCMonth() + 1}/${d.getUTCDate()}` };
}

export function rangeLabel(dates) {
  const a = parse(dates[0]);
  const b = parse(dates[dates.length - 1]);
  const left = `${MONTHS[a.getUTCMonth()]} ${a.getUTCDate()}`;
  return a.getUTCMonth() === b.getUTCMonth()
    ? `${left} – ${b.getUTCDate()}`
    : `${left} – ${MONTHS[b.getUTCMonth()]} ${b.getUTCDate()}`;
}
