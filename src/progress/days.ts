/** A calendar day in the browser's own time zone, written "2026-12-06". Days, not hours, are what review dates and streaks count. */
export type Day = string;

const pad = (n: number) => String(n).padStart(2, '0');

export const dayOf = (moment: Date): Day => `${moment.getFullYear()}-${pad(moment.getMonth() + 1)}-${pad(moment.getDate())}`;

export const isDay = (value: unknown): value is Day => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

/** The day `n` days on from `day`, counted on the calendar (so a clock change in between does not matter). */
export function addDays(day: Day, n: number): Day {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  return dayOf(new Date(year, month - 1, date + n));
}
