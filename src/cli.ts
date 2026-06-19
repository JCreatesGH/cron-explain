#!/usr/bin/env node
import { humanize, nextRuns } from "./index.js";

const HELP = `cron-explain — read cron expressions in plain English

Usage:
  cron-explain "<expression>" [--next <n>]

Examples:
  cron-explain "*/15 * * * *"
  cron-explain "0 9 * * 1-5" --next 3
  cron-explain "*/30 * * * * *"      # 6-field (with seconds)
  cron-explain "@daily"

Options:
  -n, --next <n>   how many upcoming run times to show (default 5)
  -z, --tz <zone>  evaluate the schedule in an IANA time zone (e.g. America/New_York)
  -h, --help       show this help`;

function fmtRun(d: Date, tz: string | undefined, withSeconds: boolean): string {
  if (!tz) return d.toISOString().slice(0, withSeconds ? 19 : 16).replace("T", " ");
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
  const p: Record<string, string> = {};
  for (const part of f.formatToParts(d)) p[part.type] = part.value;
  const hh = String(+p.hour % 24).padStart(2, "0");
  const base = `${p.year}-${p.month}-${p.day} ${hh}:${p.minute}`;
  return withSeconds ? `${base}:${p.second}` : base;
}

/** Pure entry point: returns an exit code and the text to print. */
export function run(args: string[]): { code: number; output: string } {
  if (args.length === 0) return { code: 1, output: HELP };
  if (args.includes("-h") || args.includes("--help")) return { code: 0, output: HELP };

  let count = 5;
  let tz: string | undefined;
  const exprParts: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--next" || a === "-n") {
      const n = parseInt(args[++i] ?? "", 10);
      if (!Number.isInteger(n) || n < 1) return { code: 1, output: `Error: --next expects a positive integer` };
      count = n;
    } else if (a === "--tz" || a === "-z") {
      tz = args[++i];
      if (!tz) return { code: 1, output: `Error: --tz expects a time zone (e.g. America/New_York)` };
    } else {
      exprParts.push(a);
    }
  }

  const expr = exprParts.join(" ");
  try {
    const desc = humanize(expr);
    const runs = nextRuns(expr, count, new Date(), tz);
    // show seconds in the timestamps only when the schedule actually uses them
    const withSeconds = runs.some((r) => r.getUTCSeconds() !== 0);
    const lines = [desc, "", `Next ${runs.length} run${runs.length === 1 ? "" : "s"} (${tz ?? "UTC"}):`];
    for (const r of runs) lines.push("  " + fmtRun(r, tz, withSeconds));
    return { code: 0, output: lines.join("\n") };
  } catch (e) {
    return { code: 1, output: `Error: ${(e as Error).message}` };
  }
}

// Execute only when invoked as the CLI binary (not when imported by tests).
if (process.argv[1] && /cli\.js$/.test(process.argv[1])) {
  const { code, output } = run(process.argv.slice(2));
  (code === 0 ? console.log : console.error)(output);
  process.exit(code);
}
