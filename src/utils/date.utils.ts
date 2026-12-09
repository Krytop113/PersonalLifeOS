/**
 * Returns current date as "YYYY-MM-DD" in local time.
 */
export function getTodayDateString(): string {
  const now = new Date();
  return formatDateToYYYYMMDD(now);
}

/**
 * Returns current month as "YYYY-MM" in local time.
 */
export function getCurrentMonthKey(): string {
  return getTodayDateString().slice(0, 7);
}

/**
 * Formats a Date object to "YYYY-MM-DD" in local time.
 */
export function formatDateToYYYYMMDD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats a Date object to "YYYY-MM-DDTHH:mm" in local time.
 */
export function formatDateTimeLocal(date: Date): string {
  const datePart = formatDateToYYYYMMDD(date);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${datePart}T${hours}:${minutes}`;
}

/**
 * Converts JS Date.getDay() (0=Sunday..6=Saturday) to 1 (Senin)..7 (Minggu).
 */
export function getIsoDayOfWeek(date: Date): number {
  const day = date.getDay();
  return day === 0 ? 7 : day;
}

/**
 * Parses "HH:mm" into { hour, minute } integers.
 */
export function parseTimeHHmm(timeStr: string): { hour: number; minute: number } {
  const [h, m] = timeStr.split(':').map((part) => parseInt(part, 10));
  return {
    hour: Number.isFinite(h) ? h : 0,
    minute: Number.isFinite(m) ? m : 0,
  };
}

/**
 * Returns the Monday ("YYYY-MM-DD") of the week containing the given date.
 */
export function getWeekStartMonday(date: Date = new Date()): string {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const isoDay = getIsoDayOfWeek(copy);
  copy.setDate(copy.getDate() - (isoDay - 1));
  return formatDateToYYYYMMDD(copy);
}
