// Parse a standard 5-field cron expression into per-field allowed-value sets.
export interface CronFields {
  minute: Set<number>;
  hour: Set<number>;
  dayOfMonth: Set<number>;
  month: Set<number>;
  dayOfWeek: Set<number>;   // 0-6, Sunday=0
  domRestricted: boolean;
  dowRestricted: boolean;
}

const RANGES: Record<string, [number, number]> = {
  minute: [0, 59], hour: [0, 23], dayOfMonth: [1, 31], month: [1, 12], dayOfWeek: [0, 6],
};

const ALIASES: Record<string, string> = {
  "@yearly": "0 0 1 1 *", "@annually": "0 0 1 1 *", "@monthly": "0 0 1 * *",
  "@weekly": "0 0 * * 0", "@daily": "0 0 * * *", "@midnight": "0 0 * * *", "@hourly": "0 * * * *",
};

const MONTHS = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
const DOWS = ["sun","mon","tue","wed","thu","fri","sat"];

function token(t: string, field: string): number {
  const low = t.toLowerCase();
  if (field === "month") { const i = MONTHS.indexOf(low); if (i >= 0) return i + 1; }
  if (field === "dayOfWeek") { const i = DOWS.indexOf(low); if (i >= 0) return i; }
  const n = parseInt(t, 10);
  if (Number.isNaN(n)) throw new Error(`invalid token "${t}" in ${field}`);
  return n;
}

function parseField(spec: string, field: keyof typeof RANGES): Set<number> {
  const [lo, hi] = RANGES[field];
  const out = new Set<number>();
  for (const part of spec.split(",")) {
    let step = 1;
    let body = part;
    const slash = part.indexOf("/");
    if (slash >= 0) { step = parseInt(part.slice(slash + 1), 10); body = part.slice(0, slash); }
    let start = lo, end = hi;
    if (body !== "*" ) {
      if (body.includes("-")) { const [a, b] = body.split("-"); start = token(a, field); end = token(b, field); }
      else { start = end = token(body, field); if (slash >= 0) end = hi; }
    }
    for (let v = start; v <= end; v += step) out.add(field === "dayOfWeek" && v === 7 ? 0 : v);
  }
  return out;
}

export function parseCron(expression: string): CronFields {
  const expr = (ALIASES[expression.trim()] ?? expression).trim().split(/\s+/);
  if (expr.length !== 5) throw new Error("expected 5 cron fields");
  const [mi, ho, dom, mo, dow] = expr;
  return {
    minute: parseField(mi, "minute"),
    hour: parseField(ho, "hour"),
    dayOfMonth: parseField(dom, "dayOfMonth"),
    month: parseField(mo, "month"),
    dayOfWeek: parseField(dow, "dayOfWeek"),
    domRestricted: dom !== "*",
    dowRestricted: dow !== "*",
  };
}
