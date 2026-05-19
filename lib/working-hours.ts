// Working-hour utilities for Modelo MLT (48 hours, Sundays + public holidays excluded).
// Hypernova MLT is plain calendar days, so it does not use this module.

const PUBLIC_HOLIDAYS_ISO = new Set<string>([
  // 2026 China public holidays — sample. Adjust as needed.
  "2026-01-01",
  "2026-02-16",
  "2026-02-17",
  "2026-02-18",
  "2026-04-06",
  "2026-05-01",
  "2026-06-19",
  "2026-09-25",
  "2026-10-01",
  "2026-10-02",
  "2026-10-05",
]);

function isoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function isWorkingDay(d: Date) {
  if (d.getUTCDay() === 0) return false; // Sunday
  if (PUBLIC_HOLIDAYS_ISO.has(isoDate(d))) return false;
  return true;
}

/**
 * Returns elapsed working hours between `start` and `end`.
 * "Working" = anything that is NOT a Sunday or a listed public holiday.
 * Holidays remove the full 24h block; partial days at the boundaries are pro-rated.
 */
export function workingHoursBetween(start: Date, end: Date) {
  if (end <= start) return 0;
  let total = 0;
  const cursor = new Date(start);
  while (cursor < end) {
    const dayStart = new Date(
      Date.UTC(
        cursor.getUTCFullYear(),
        cursor.getUTCMonth(),
        cursor.getUTCDate()
      )
    );
    const dayEnd = new Date(dayStart);
    dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);
    const sliceStart = cursor > dayStart ? cursor : dayStart;
    const sliceEnd = end < dayEnd ? end : dayEnd;
    if (isWorkingDay(cursor)) {
      total += (sliceEnd.getTime() - sliceStart.getTime()) / 3_600_000;
    }
    cursor.setTime(dayEnd.getTime());
  }
  return total;
}

/** target in working hours = 48 for Modelo */
export function mltAchieved(
  start: Date,
  end: Date,
  targetWorkingHours: number
) {
  return workingHoursBetween(start, end) <= targetWorkingHours;
}

/** Plain calendar-day elapsed (used by Hypernova). */
export function calendarDaysBetween(start: Date, end: Date) {
  return (end.getTime() - start.getTime()) / 86_400_000;
}
