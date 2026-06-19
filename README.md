# cron-explain

[![CI](https://github.com/JCreatesGH/cron-explain/actions/workflows/ci.yml/badge.svg)](https://github.com/JCreatesGH/cron-explain/actions)
[![TypeScript](https://img.shields.io/badge/types-included-blue)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

Read cron expressions in plain English and preview exactly when they'll fire. Zero dependencies.

![screenshot](assets/screenshot.png)

## Install

```bash
npm install cron-explain
```

## Use it

```ts
import { humanize, nextRuns, prevRuns, isValidCron, parseCron } from "cron-explain";

humanize("*/15 * * * *");   // "every 15 minutes"
humanize("0 9 * * 1-5");    // "at 09:00 on Monday, Tuesday, Wednesday, Thursday, Friday"
humanize("@daily");         // "at 00:00"
humanize("*/15 * * * * *"); // "every 15 seconds"  (6-field, seconds-first)

nextRuns("0 9 * * 1-5", 5); // the next 5 run times (Date[]), weekends skipped
nextRuns("0 9 * * 1-5", 5, new Date(), "America/New_York"); // …evaluated in a time zone (DST-aware)
prevRuns("0 9 * * 1-5", 5); // the previous 5 run times, newest first

isValidCron("*/15 * * * *"); // true
isValidCron("*/0 * * * *");  // false — caught, never throws
```

## CLI

Installing the package also gives you a `cron-explain` command:

```bash
$ npx cron-explain "0 9 * * 1-5" --next 3
at 09:00 on Monday, Tuesday, Wednesday, Thursday, Friday

Next 3 runs (UTC):
  2026-06-17 09:00
  2026-06-18 09:00
  2026-06-19 09:00
```

`-n, --next <n>` controls how many upcoming runs to print (default 5). Add `-z, --tz <zone>`
to evaluate the schedule in a specific IANA time zone instead of UTC:

```bash
$ cron-explain "0 9 * * 1-5" --tz America/New_York --next 2
at 09:00 on Monday, Tuesday, Wednesday, Thursday, Friday

Next 2 runs (America/New_York):
  2026-06-19 09:00
  2026-06-22 09:00
```

`-h, --help` shows usage.

## Supports

- **5- and 6-field** expressions — a 6-field expression adds a leading **seconds** field (Quartz / Spring `@Scheduled` / many modern schedulers); 5-field expressions behave exactly as before.
- **Steps** `*/15`, **ranges** `9-17`, **lists** `1,15`, and `*`
- **Names** — `mon-fri`, `jan`, etc.
- **Quartz `?`** — `?` in the day-of-month or day-of-week field means "no specific value" (treated as `*`).
- **Aliases** — `@yearly @monthly @weekly @daily @hourly`
- **Strict validation** — out-of-range values (`60` minutes), zero/negative steps (`*/0`), reversed ranges (`5-1`), and garbage tokens are rejected with a precise message instead of silently misbehaving.
- **Next- and previous-run computation** in UTC *or any IANA time zone* (second-accurate for sub-minute schedules), with the correct **Vixie-cron rule**: when both day-of-month and day-of-week are restricted, a date matches if *either* matches.
- **Time-zone-aware scheduling** — pass a zone like `America/New_York` and runs are evaluated against that zone's wall clock, **DST included** (powered by the built-in `Intl` database — still zero dependencies). The returned values are absolute `Date` instants.

## API

| Function | Returns | Notes |
|----------|---------|-------|
| `parseCron(expr)` | `CronFields` | per-field allowed-value `Set`s; throws on invalid input |
| `isValidCron(expr)` | `boolean` | never throws — handy for form/CLI validation |
| `humanize(expr)` | `string` | plain-English description |
| `nextRuns(expr, count?, from?, tz?)` | `Date[]` | upcoming run times, soonest first; `tz` evaluates in an IANA zone (DST-aware) |
| `prevRuns(expr, count?, from?, tz?)` | `Date[]` | past run times, newest first; `tz` as above |

```ts
nextRuns("0 9 * * 1-5", 3, new Date(), "America/New_York"); // 9am NY weekdays, as Date instants
```

## Development

```bash
npm install && npm test    # 39 tests
npm run build              # tsc, clean
```

## License

MIT
