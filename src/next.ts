import { CronFields, parseCron } from "./parse.js";

// Wall-clock parts of an instant, in whatever zone the clock evaluates.
interface Parts { s: number; mi: number; h: number; dom: number; mo: number; dow: number; }
type Clock = (d: Date) => Parts;

const utcClock: Clock = (d) => ({
  s: d.getUTCSeconds(), mi: d.getUTCMinutes(), h: d.getUTCHours(),
  dom: d.getUTCDate(), mo: d.getUTCMonth() + 1, dow: d.getUTCDay(),
});

const DOW_INDEX: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** A clock that reports an instant's wall-clock parts in an IANA time zone,
 *  using the built-in Intl database (DST-aware, zero dependencies). */
function tzClock(tz: string): Clock {
  let fmt: Intl.DateTimeFormat;
  try {
    fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23",
      year: "numeric", month: "numeric", day: "numeric",
      hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short",
    });
  } catch {
    throw new Error(`unknown time zone "${tz}"`);
  }
  return (d) => {
    const p: Record<string, string> = {};
    for (const part of fmt.formatToParts(d)) p[part.type] = part.value;
    return {
      s: +p.second, mi: +p.minute, h: +p.hour % 24,   // h23 yields 00–23; guard 24→0
      dom: +p.day, mo: +p.month, dow: DOW_INDEX[p.weekday],
    };
  };
}

function matches(f: CronFields, p: Parts): boolean {
  if (!f.second.has(p.s)) return false;
  if (!f.minute.has(p.mi)) return false;
  if (!f.hour.has(p.h)) return false;
  if (!f.month.has(p.mo)) return false;
  const dom = f.dayOfMonth.has(p.dom);
  const dow = f.dayOfWeek.has(p.dow);
  // Vixie-cron rule: if both DOM and DOW are restricted, match either.
  if (f.domRestricted && f.dowRestricted) return dom || dow;
  if (f.domRestricted) return dom;
  if (f.dowRestricted) return dow;
  return true;
}

// True when the expression cares about seconds (a 6-field expr with non-{0} seconds);
// such schedules must be scanned second-by-second rather than minute-by-minute.
function subMinute(f: CronFields): boolean {
  return !(f.second.size === 1 && f.second.has(0));
}

const MAX_MINUTES = 366 * 24 * 60 + 10;        // up to ~1 year of minutes
const MAX_SECONDS = 366 * 24 * 60 * 60 + 10;   // …or seconds, for sub-minute schedules

function scan(expression: string, count: number, from: Date, dir: 1 | -1, tz?: string): Date[] {
  const f = parseCron(expression);
  const clock = tz ? tzClock(tz) : utcClock;
  const bySecond = subMinute(f);
  const out: Date[] = [];
  const d = new Date(from);
  d.setUTCMilliseconds(0);
  if (bySecond) {
    d.setUTCSeconds(d.getUTCSeconds() + dir);
  } else {
    d.setUTCSeconds(0);
    d.setUTCMinutes(d.getUTCMinutes() + dir);
  }
  const stepUnit = bySecond ? 1000 : 60_000;
  const max = bySecond ? MAX_SECONDS : MAX_MINUTES;
  let guard = 0;
  while (out.length < count && guard < max) {
    if (matches(f, clock(d))) out.push(new Date(d));
    d.setTime(d.getTime() + dir * stepUnit);
    guard++;
  }
  return out;
}

/** The next `count` run times strictly after `from`. Pass an IANA `tz`
 *  (e.g. "America/New_York") to evaluate the schedule in that zone, DST and all;
 *  omit it to evaluate in UTC. Returned values are always absolute `Date` instants. */
export function nextRuns(expression: string, count = 5, from: Date = new Date(), tz?: string): Date[] {
  return scan(expression, count, from, 1, tz);
}

/** The most recent `count` run times strictly before `from`, newest first. */
export function prevRuns(expression: string, count = 5, from: Date = new Date(), tz?: string): Date[] {
  return scan(expression, count, from, -1, tz);
}
