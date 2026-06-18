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
  -h, --help       show this help`;

/** Pure entry point: returns an exit code and the text to print. */
export function run(args: string[]): { code: number; output: string } {
  if (args.length === 0) return { code: 1, output: HELP };
  if (args.includes("-h") || args.includes("--help")) return { code: 0, output: HELP };

  let count = 5;
  const exprParts: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--next" || a === "-n") {
      const n = parseInt(args[++i] ?? "", 10);
      if (!Number.isInteger(n) || n < 1) return { code: 1, output: `Error: --next expects a positive integer` };
      count = n;
    } else {
      exprParts.push(a);
    }
  }

  const expr = exprParts.join(" ");
  try {
    const desc = humanize(expr);
    const runs = nextRuns(expr, count);
    // show seconds in the timestamps only when the schedule actually uses them
    const width = runs.some((r) => r.getUTCSeconds() !== 0) ? 19 : 16;
    const lines = [desc, "", `Next ${runs.length} run${runs.length === 1 ? "" : "s"} (UTC):`];
    for (const r of runs) lines.push("  " + r.toISOString().slice(0, width).replace("T", " "));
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
