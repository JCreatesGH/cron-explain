import { CronFields, parseCron } from "./parse.js";

function matches(f: CronFields, d: Date): boolean {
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

const MAX_ITERS = 366 * 24 * 60 + 10;   // up to ~1 year of minutes

export function nextRuns(expression: string, count = 5, from: Date = new Date()): Date[] {
  const f = parseCron(expression);
  const out: Date[] = [];
  // start at the next whole minute
  const d = new Date(from);
  d.setUTCSeconds(0, 0);
  d.setUTCMinutes(d.getUTCMinutes() + 1);
  let guard = 0;
  while (out.length < count && guard < MAX_ITERS) {
    if (matches(f, d)) out.push(new Date(d));
    d.setUTCMinutes(d.getUTCMinutes() + 1);
    guard++;
  }
  return out;
}

/** The most recent `count` run times strictly before `from`, newest first. */
export function prevRuns(expression: string, count = 5, from: Date = new Date()): Date[] {
  const f = parseCron(expression);
  const out: Date[] = [];
  // start at the previous whole minute
  const d = new Date(from);
  d.setUTCSeconds(0, 0);
  d.setUTCMilliseconds(0);
  d.setUTCMinutes(d.getUTCMinutes() - 1);
  let guard = 0;
  while (out.length < count && guard < MAX_ITERS) {
    if (matches(f, d)) out.push(new Date(d));
    d.setUTCMinutes(d.getUTCMinutes() - 1);
    guard++;
  }
  return out;
}
