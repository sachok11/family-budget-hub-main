export const monthStartISO = (d: Date = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;

export const monthEndISO = (d: Date = new Date()) => {
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  return `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}-${String(end.getDate()).padStart(2, "0")}`;
};

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const formatMonthYear = (d: Date = new Date(), locale = "en-US") =>
  d.toLocaleDateString(locale, { month: "long", year: "numeric" });

export const daysInMonth = (d: Date = new Date()) =>
  new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();

export const dateForDay = (day: number, d: Date = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

export const formatDate = (iso: string, locale = "en-US") => {
  const [y, m, day] = iso.split("-").map(Number);
  return new Date(y, m - 1, day).toLocaleDateString(locale);
};

export const formatShortDate = (iso: string, locale = "en-US") => {
  const [y, m, day] = iso.split("-").map(Number);
  return new Date(y, m - 1, day).toLocaleDateString(locale, { day: "numeric", month: "short" });
};

export const parseISO = (iso: string) => {
  const [y, m, day] = iso.split("-").map(Number);
  return new Date(y, m - 1, day);
};

export const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const addDays = (iso: string, n: number) => {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
};

/** Inclusive list of ISO dates between start and end (local). */
export const eachDayISO = (startISO: string, endISO: string): string[] => {
  const out: string[] = [];
  const start = parseISO(startISO);
  const end = parseISO(endISO);
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    out.push(toISO(d));
  }
  return out;
};

export const diffDays = (startISO: string, endISO: string) => {
  const ms = parseISO(endISO).getTime() - parseISO(startISO).getTime();
  return Math.round(ms / 86400000) + 1;
};
