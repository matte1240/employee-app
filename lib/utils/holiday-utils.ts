/**
 * Italian public holidays, computed locally (fixed dates + Easter-derived).
 *
 * Replaces the `date-holidays` dependency, whose all-countries dataset
 * (hundreds of KB) was shipped to every client just to mark Italian
 * holidays. Covers national public holidays only — observances like
 * Festa della Mamma are deliberately excluded (they never block work).
 */

export type Holiday = {
  /** YYYY-MM-DD (local time) */
  date: string;
  name: string;
};

const FIXED_HOLIDAYS: ReadonlyArray<{ month: number; day: number; name: string }> = [
  { month: 1, day: 1, name: "Capodanno" },
  { month: 1, day: 6, name: "Epifania" },
  { month: 4, day: 25, name: "Festa della Liberazione" },
  { month: 5, day: 1, name: "Festa dei Lavoratori" },
  { month: 6, day: 2, name: "Festa della Repubblica" },
  { month: 8, day: 15, name: "Ferragosto" },
  { month: 11, day: 1, name: "Ognissanti" },
  { month: 12, day: 8, name: "Immacolata Concezione" },
  { month: 12, day: 25, name: "Natale" },
  { month: 12, day: 26, name: "Santo Stefano" },
];

/** Easter Sunday via the Anonymous Gregorian (Meeus/Jones/Butcher) algorithm. */
function easterSunday(year: number): { month: number; day: number } {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { month, day };
}

const yearCache = new Map<number, Map<string, string>>();

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function holidaysByDate(year: number): Map<string, string> {
  let map = yearCache.get(year);
  if (map) return map;

  map = new Map<string, string>();
  for (const h of FIXED_HOLIDAYS) {
    map.set(`${year}-${pad(h.month)}-${pad(h.day)}`, h.name);
  }

  const easter = easterSunday(year);
  map.set(`${year}-${pad(easter.month)}-${pad(easter.day)}`, "Pasqua");
  const easterMonday = new Date(year, easter.month - 1, easter.day + 1);
  map.set(
    `${easterMonday.getFullYear()}-${pad(easterMonday.getMonth() + 1)}-${pad(
      easterMonday.getDate()
    )}`,
    "Lunedì dell'Angelo"
  );

  yearCache.set(year, map);
  return map;
}

/**
 * Format date as YYYY-MM-DD using local time components.
 * Avoids toISOString() shifting local midnight to the previous UTC day.
 */
function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function toDateKey(date: Date | string): string {
  if (typeof date === "string") {
    // Already YYYY-MM-DD (possibly with a time suffix): use the date part as-is
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(date);
    if (match) return match[1];
    return formatDateKey(new Date(date));
  }
  return formatDateKey(date);
}

/** Get all Italian public holidays for a given year. */
export function getHolidays(year: number): Holiday[] {
  return [...holidaysByDate(year)].map(([date, name]) => ({ date, name }));
}

/** Check if a date is an Italian public holiday. */
export function isHoliday(date: Date | string): boolean {
  const key = toDateKey(date);
  return holidaysByDate(Number(key.slice(0, 4))).has(key);
}

/** Get the holiday name for a date, if it is a holiday. */
export function getHolidayName(date: Date | string): string | undefined {
  const key = toDateKey(date);
  return holidaysByDate(Number(key.slice(0, 4))).get(key);
}

/** Clear the per-year cache (kept for API compatibility / tests). */
export function clearHolidayCache(): void {
  yearCache.clear();
}
