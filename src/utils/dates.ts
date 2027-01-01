export function day(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function shift(date: string, days: number) {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + days);
  return day(d);
}
export function datesEnding(end: string, count: number) {
  return Array.from({ length: count }, (_, i) => shift(end, i - count + 1));
}
export function niceDate(date: string) {
  return new Date(date + "T12:00:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
export function weekday(date: string) {
  return new Date(date + "T12:00:00").toLocaleDateString("en-IN", {
    weekday: "short",
  });
}
export function monthDays(month: string) {
  const d = new Date(month + "-01T12:00:00");
  const n = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return Array.from(
    { length: n },
    (_, i) => month + "-" + String(i + 1).padStart(2, "0"),
  );
}
export function monthLabel(month: string) {
  return new Date(month + "-01T12:00:00").toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}
export function id() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
}
