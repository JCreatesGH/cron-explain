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
import { humanize, nextRuns, parseCron } from "cron-explain";

humanize("*/15 * * * *");   // "every 15 minutes"
humanize("0 9 * * 1-5");    // "at 09:00 on Monday, Tuesday, Wednesday, Thursday, Friday"
humanize("@daily");         // "at 00:00"

nextRuns("0 9 * * 1-5", 5); // the next 5 run times (Date[]), weekends skipped
```

## Supports

- **Steps** `*/15`, **ranges** `9-17`, **lists** `1,15`, and `*`
- **Names** — `mon-fri`, `jan`, etc.
- **Aliases** — `@yearly @monthly @weekly @daily @hourly`
- **Next-run computation** in UTC, with the correct **Vixie-cron rule**: when both day-of-month and day-of-week are restricted, a date matches if *either* matches.

## API

`parseCron(expr)` → per-field value sets · `humanize(expr)` → string · `nextRuns(expr, count?, from?)` → `Date[]`.

## Development

```bash
npm install && npm test    # 10 tests
npm run build              # tsc, clean
```

## License

MIT
