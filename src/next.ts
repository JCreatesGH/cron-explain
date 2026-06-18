import { CronFields, parseCron } from "./parse.js";

function matches(f: CronFields, d: Date): boolean {
  if (!f.second.has(d.getUTCSeconds())) return false;
  if (!f.minute.has(d.getUTCMinutes())) return false;
  if (!f.hour.has(d.getUTCHours())) return false;
  if (!f.month.has(d.getUTCMonth() + 1)) return false;
  const dom = f.dayOfMonth.has(d.getUTCDate());
  const dow = f.dayOfWeek.has(d.getUTCDay());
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

function scan(expression: string, count: number, from: Date, dir: 1 | -1): Date[] {
  const f = parseCron(expression);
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
    if (matches(f, d)) out.push(new Date(d));
    d.setTime(d.getTime() + dir * stepUnit);
    guard++;
  }
  return out;
}

export function nextRuns(expression: string, count = 5, from: Date = new Date()): Date[] {
  return scan(expression, count, from, 1);
}

/** The most recent `count` run times strictly before `from`, newest first. */
export function prevRuns(expression: string, count = 5, from: Date = new Date()): Date[] {
  return scan(expression, count, from, -1);
}
