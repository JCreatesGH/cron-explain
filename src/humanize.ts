import { CronFields, parseCron } from "./parse.js";

const FULL = { minute: 60, hour: 24 };
const DOW_NAMES = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const MONTH_NAMES = ["","January","February","March","April","May","June","July","August","September","October","November","December"];

function listOrEvery(set: Set<number>, full: number, fmt: (n: number) => string, everyWord: string): string | null {
  if (set.size === full) return null;            // "every"
  const sorted = [...set].sort((a, b) => a - b);
  // detect a regular step
  if (sorted.length > 2) {
    const step = sorted[1] - sorted[0];
    if (step > 1 && sorted.every((v, i) => i === 0 || v - sorted[i - 1] === step)) {
      return `every ${step} ${everyWord}s`;
    }
  }
  return sorted.map(fmt).join(", ");
}

export function humanize(expression: string): string {
  const f = parseCron(expression);
  const pad = (n: number) => String(n).padStart(2, "0");

  // time component
  let time: string;
  if (f.minute.size === 60 && f.hour.size === 24) time = "every minute";
  else if (f.minute.size === 1 && f.hour.size === 24) {
    const m = [...f.minute][0];
    time = `at minute ${m} of every hour`;
  } else if (f.minute.size === 60) {
    const hrs = listOrEvery(f.hour, 24, (h) => `${pad(h)}:00`, "hour");
    time = `every minute past ${hrs ?? "every hour"}`;
  } else {
    const times: string[] = [];
    const mins = [...f.minute].sort((a, b) => a - b);
    const hrs = [...f.hour].sort((a, b) => a - b);
    const everyMin = listOrEvery(f.minute, 60, (m) => `:${pad(m)}`, "minute");
    if (everyMin && everyMin.startsWith("every")) {
      time = `${everyMin} past ${listOrEvery(f.hour, 24, (h) => pad(h) + ":00", "hour") ?? "every hour"}`;
    } else {
      for (const h of hrs) for (const m of mins) times.push(`${pad(h)}:${pad(m)}`);
      time = times.length <= 6 ? `at ${times.join(", ")}` : `at ${times.length} times a day`;
    }
  }

  // day component
  const parts: string[] = [time];
  if (f.dowRestricted) {
    const days = listOrEvery(f.dayOfWeek, 7, (d) => DOW_NAMES[d], "day");
    if (days) parts.push(`on ${days}`);
  }
  if (f.domRestricted) {
    const dom = listOrEvery(f.dayOfMonth, 31, (d) => `the ${ordinal(d)}`, "day");
    if (dom) parts.push(`on ${dom}`);
  }
  if (f.month.size !== 12) {
    const months = listOrEvery(f.month, 12, (m) => MONTH_NAMES[m], "month");
    if (months) parts.push(`in ${months}`);
  }
  return parts.join(" ");
}

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
