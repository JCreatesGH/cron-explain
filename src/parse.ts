// Parse a standard 5-field (or 6-field, seconds-first) cron expression into
// per-field allowed-value sets.
export interface CronFields {
  second: Set<number>;      // 0-59 (always {0} for a 5-field expression)
  minute: Set<number>;
  hour: Set<number>;
  dayOfMonth: Set<number>;
  month: Set<number>;
  dayOfWeek: Set<number>;   // 0-6, Sunday=0
  domRestricted: boolean;
  dowRestricted: boolean;
}

const RANGES: Record<string, [number, number]> = {
  second: [0, 59], minute: [0, 59], hour: [0, 23], dayOfMonth: [1, 31], month: [1, 12], dayOfWeek: [0, 6],
};

const ALIASES: Record<string, string> = {
  "@yearly": "0 0 1 1 *", "@annually": "0 0 1 1 *", "@monthly": "0 0 1 * *",
  "@weekly": "0 0 * * 0", "@daily": "0 0 * * *", "@midnight": "0 0 * * *", "@hourly": "0 * * * *",
};

const MONTHS = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
const DOWS = ["sun","mon","tue","wed","thu","fri","sat"];

function token(t: string, field: keyof typeof RANGES): number {
  const low = t.toLowerCase();
  if (field === "month") { const i = MONTHS.indexOf(low); if (i >= 0) return i + 1; }
  if (field === "dayOfWeek") { const i = DOWS.indexOf(low); if (i >= 0) return i; }
  if (!/^\d+$/.test(t)) throw new Error(`invalid value "${t}" in ${field} field`);
  const n = parseInt(t, 10);
  const [lo, hi] = RANGES[field];
  // day-of-week accepts 7 as an alias for Sunday (normalized to 0 later).
  const max = field === "dayOfWeek" ? 7 : hi;
  if (n < lo || n > max) throw new Error(`value ${n} out of range for ${field} field (${lo}-${hi})`);
  return n;
}

function parseField(spec: string, field: keyof typeof RANGES): Set<number> {
  const [lo, hi] = RANGES[field];
  const out = new Set<number>();
  if (spec === "") throw new Error(`empty ${field} field`);
  for (const part of spec.split(",")) {
    let step = 1;
    let body = part;
    const slash = part.indexOf("/");
    if (slash >= 0) {
      const stepStr = part.slice(slash + 1);
      if (!/^\d+$/.test(stepStr)) throw new Error(`invalid step "/${stepStr}" in ${field} field`);
      step = parseInt(stepStr, 10);
      if (step < 1) throw new Error(`step must be >= 1 in ${field} field, got ${step}`);
      body = part.slice(0, slash);
    }
    let start = lo, end = hi;
    if (body !== "*") {
      if (body.includes("-")) {
        const [a, b] = body.split("-");
        start = token(a, field); end = token(b, field);
        if (start > end) throw new Error(`reversed range ${start}-${end} in ${field} field`);
      } else {
        start = end = token(body, field);
        if (slash >= 0) end = hi;   // "5/10" means "from 5, every 10"
      }
    }
    for (let v = start; v <= end; v += step) out.add(field === "dayOfWeek" && v === 7 ? 0 : v);
  }
  return out;
}

export function parseCron(expression: string): CronFields {
  if (typeof expression !== "string" || expression.trim() === "") {
    throw new Error("empty cron expression");
  }
  const raw = (ALIASES[expression.trim()] ?? expression).trim().split(/\s+/);
  if (raw.length !== 5 && raw.length !== 6) {
    throw new Error(`expected 5 or 6 cron fields, got ${raw.length} ("${expression.trim()}")`);
  }
  // A 6-field expression prepends a seconds field; 5-field defaults seconds to 0.
  const [se, mi, ho, dom0, mo, dow0] = raw.length === 6 ? raw : ["0", ...raw];
  // Quartz `?` in day-of-month / day-of-week means "no specific value" (≡ *).
  const dom = dom0 === "?" ? "*" : dom0;
  const dow = dow0 === "?" ? "*" : dow0;
  return {
    second: parseField(se, "second"),
    minute: parseField(mi, "minute"),
    hour: parseField(ho, "hour"),
    dayOfMonth: parseField(dom, "dayOfMonth"),
    month: parseField(mo, "month"),
    dayOfWeek: parseField(dow, "dayOfWeek"),
    domRestricted: dom !== "*",
    dowRestricted: dow !== "*",
  };
}

/** Returns true if `expression` is a parseable cron expression, false otherwise. */
export function isValidCron(expression: string): boolean {
  try { parseCron(expression); return true; } catch { return false; }
}
