import { describe, it, expect } from "vitest";
import { parseCron, isValidCron } from "./parse";
import { nextRuns, prevRuns } from "./next";

describe("validation", () => {
  it("rejects a zero step instead of hanging (regression)", () => {
    // `*/0` previously caused an infinite loop in parseField.
    expect(() => parseCron("*/0 * * * *")).toThrow(/step must be >= 1/);
  });

  it("rejects non-numeric steps", () => {
    expect(() => parseCron("*/abc * * * *")).toThrow(/invalid step/);
  });

  it("rejects out-of-range values per field", () => {
    expect(() => parseCron("60 * * * *")).toThrow(/out of range/);   // minute max 59
    expect(() => parseCron("* 24 * * *")).toThrow(/out of range/);   // hour max 23
    expect(() => parseCron("* * 0 * *")).toThrow(/out of range/);    // day-of-month min 1
    expect(() => parseCron("* * 32 * *")).toThrow(/out of range/);
    expect(() => parseCron("* * * 13 *")).toThrow(/out of range/);   // month max 12
    expect(() => parseCron("* * * * 8")).toThrow(/out of range/);    // day-of-week max 7
  });

  it("rejects reversed ranges and garbage tokens", () => {
    expect(() => parseCron("5-1 * * * *")).toThrow(/reversed range/);
    expect(() => parseCron("xyz * * * *")).toThrow(/invalid value/);
  });

  it("rejects the wrong number of fields with a helpful message", () => {
    expect(() => parseCron("* * *")).toThrow(/expected 5 or 6 cron fields, got 3/);
    expect(() => parseCron("")).toThrow(/empty cron expression/);
  });

  it("still accepts 7 as Sunday in day-of-week", () => {
    expect(parseCron("0 0 * * 7").dayOfWeek.has(0)).toBe(true);
  });

  it("isValidCron mirrors parseCron without throwing", () => {
    expect(isValidCron("@daily")).toBe(true);
    expect(isValidCron("0 9 * * 1-5")).toBe(true);
    expect(isValidCron("*/0 * * * *")).toBe(false);
    expect(isValidCron("not a cron")).toBe(false);
  });
});

describe("prevRuns", () => {
  const from = new Date(Date.UTC(2026, 5, 1, 8, 30, 0)); // 2026-06-01 08:30 UTC

  it("returns occurrences strictly before `from`, newest first", () => {
    const runs = prevRuns("0 9 * * *", 2, from);
    expect(runs).toHaveLength(2);
    expect(runs[0].toISOString()).toBe("2026-05-31T09:00:00.000Z");
    expect(runs[1].toISOString()).toBe("2026-05-30T09:00:00.000Z");
  });

  it("is the mirror image of nextRuns on a dense schedule", () => {
    const prev = prevRuns("*/15 * * * *", 1, from);
    expect(prev[0].toISOString()).toBe("2026-06-01T08:15:00.000Z");
    const next = nextRuns("*/15 * * * *", 1, from);
    expect(next[0].toISOString()).toBe("2026-06-01T08:45:00.000Z");
  });
});
