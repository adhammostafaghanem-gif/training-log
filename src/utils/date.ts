export function formatLocalDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayStr(): string {
  return formatLocalDateStr(new Date());
}

export function parseDateStr(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(dateStr: string, delta: number): string {
  const dt = parseDateStr(dateStr);
  dt.setDate(dt.getDate() + delta);
  return formatLocalDateStr(dt);
}

export function getWeekday(dateStr: string): number {
  return parseDateStr(dateStr).getDay(); // 0=Sun..6=Sat
}

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const WEEKDAY_SINGLE = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

export function formatReadableDate(dateStr: string): string {
  const dt = parseDateStr(dateStr);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(dateStr: string): string {
  const dt = parseDateStr(dateStr);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatMonthYear(year: number, monthIndex: number): string {
  const dt = new Date(year, monthIndex, 1, 12, 0, 0, 0);
  return dt.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function getRecentDates(count: number, endDateStr = getTodayStr()): string[] {
  const result: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    result.push(addDays(endDateStr, -i));
  }
  return result;
}

export function getStartOfWeekStr(dateStr = getTodayStr()): string {
  // Monday-based week start
  const dt = parseDateStr(dateStr);
  const day = dt.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diff);
  return formatLocalDateStr(dt);
}

export function getDatesInRange(startStr: string, endStr: string): string[] {
  const dates: string[] = [];
  if (startStr > endStr) return dates;
  let curr = startStr;
  let safety = 0;
  while (curr <= endStr && safety < 3650) {
    dates.push(curr);
    curr = addDays(curr, 1);
    safety++;
  }
  return dates;
}

export function getMonthCalendarCells(year: number, monthIndex: number): (string | null)[] {
  const firstDay = new Date(year, monthIndex, 1, 12, 0, 0, 0);
  const lastDay = new Date(year, monthIndex + 1, 0, 12, 0, 0, 0);
  const leadingEmpty = (firstDay.getDay() + 6) % 7; // Monday-first grid (0..6)
  const cells: (string | null)[] = [];
  for (let i = 0; i < leadingEmpty; i++) {
    cells.push(null);
  }
  for (let d = 1; d <= lastDay.getDate(); d++) {
    const dt = new Date(year, monthIndex, d, 12, 0, 0, 0);
    cells.push(formatLocalDateStr(dt));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

export function isFutureDate(dateStr: string): boolean {
  return dateStr > getTodayStr();
}

export function formatMinutesAsHours(totalMinutes: number): string {
  const hrs = Math.floor(totalMinutes / 60);
  const mins = Math.round(totalMinutes % 60);
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}
