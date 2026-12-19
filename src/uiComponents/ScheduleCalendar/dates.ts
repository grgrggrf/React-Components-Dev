export function localDay(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function shiftDay(day: string, mode: string, step: number) {
  const date = new Date(day + "T12:00:00");
  if (mode === "月") date.setMonth(date.getMonth() + step, 1);
  else date.setDate(date.getDate() + step * (mode === "周" ? 7 : 1));
  return localDay(date);
}
export function calendarDays(day: string, mode: string) {
  const first = mode === "月" ? day.slice(0, 8) + "01" : day;
  const offset = (new Date(first + "T12:00:00").getDay() + 6) % 7;
  return Array.from({ length: mode === "月" ? 42 : 7 }, (_, i) => shiftDay(first, "日", i - offset));
}
