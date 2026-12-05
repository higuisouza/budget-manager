/**
 * `yyyy-MM` key arithmetic only, shared by every screen that steps through
 * months — the dashboard and the budget page stepped through the same keys with
 * their own copies of this, which is one copy too many for something two pages
 * have to agree on. Turning a key into words is `useI18n().formatMonthString`,
 * so a month heading reads in the app's language rather than the browser's.
 */
export function currentMonth() {
  const now = new Date();

  return `${now.getFullYear()}-${`${now.getMonth() + 1}`.padStart(2, "0")}`;
}

export function shiftMonth(month: string, delta: number) {
  const [year, index] = month.split("-");
  const date = new Date(Number(year), Number(index) - 1 + delta, 1);

  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, "0")}`;
}

export function monthParts(month: string) {
  const [year, index] = month.split("-");

  return { year: Number(year), monthIndex: Number(index) - 1 };
}

export function toMonthKey(year: number, monthIndex: number) {
  return `${year}-${`${monthIndex + 1}`.padStart(2, "0")}`;
}

/**
 * What can still be spent each day for the rest of a month: the remaining figure
 * spread over the days left, today included. Only the month in progress and the
 * ones ahead have days left to spread over; a past month, or nothing remaining,
 * has no pace to keep.
 */
export function dailyAllowance(
  remainingCents: number,
  month: string,
  today = new Date(),
): { cents: number; days: number } | null {
  if (remainingCents <= 0) return null;

  const { year, monthIndex } = monthParts(month);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const current = toMonthKey(today.getFullYear(), today.getMonth());

  if (month < current) return null;

  const days = month === current ? daysInMonth - today.getDate() + 1 : daysInMonth;

  return { cents: Math.floor(remainingCents / days), days };
}
