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

export function nextRuns(expression: string, count = 5, from: Date = new Date()): Date[] {
  const f = parseCron(expression);
  const out: Date[] = [];
  // start at the next whole minute
  const d = new Date(from);
  d.setUTCSeconds(0, 0);
  d.setUTCMinutes(d.getUTCMinutes() + 1);
  let guard = 0;
  const maxIters = 366 * 24 * 60 + 10;   // up to ~1 year of minutes
  while (out.length < count && guard < maxIters) {
    if (matches(f, d)) out.push(new Date(d));
    d.setUTCMinutes(d.getUTCMinutes() + 1);
    guard++;
  }
  return out;
}
