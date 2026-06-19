import { describe, it, expect } from "vitest";
import { parseCron } from "./parse";
import { humanize } from "./humanize";
import { nextRuns, prevRuns } from "./next";

describe("parseCron", () => {
  it("expands * and steps", () => {
    expect(parseCron("*/15 * * * *").minute).toEqual(new Set([0, 15, 30, 45]));
    expect(parseCron("0 9-17 * * *").hour).toEqual(new Set([9,10,11,12,13,14,15,16,17]));
  });
  it("handles lists, ranges, and names", () => {
    expect([...parseCron("0 0 * * mon-fri").dayOfWeek].sort()).toEqual([1,2,3,4,5]);
    expect(parseCron("0 0 1,15 * *").dayOfMonth).toEqual(new Set([1, 15]));
    expect([...parseCron("0 0 * jan *").month]).toEqual([1]);
  });
  it("supports @aliases", () => {
    expect(parseCron("@daily").hour).toEqual(new Set([0]));
    expect(parseCron("@hourly").minute).toEqual(new Set([0]));
  });
  it("rejects malformed input", () => {
    expect(() => parseCron("* * *")).toThrow();
  });

  it("accepts a 6-field (seconds-first) expression", () => {
    const f = parseCron("*/15 * * * * *");
    expect(f.second).toEqual(new Set([0, 15, 30, 45]));
    expect(f.minute.size).toBe(60);
  });

  it("defaults seconds to {0} for a 5-field expression", () => {
    expect(parseCron("0 9 * * *").second).toEqual(new Set([0]));
  });

  it("treats Quartz `?` in day fields as unrestricted", () => {
    const f = parseCron("0 0 ? * MON");
    expect(f.domRestricted).toBe(false);
    expect(f.dowRestricted).toBe(true);
    expect(parseCron("0 0 1 * ?").dowRestricted).toBe(false);
  });
});

describe("humanize", () => {
  it("common schedules read naturally", () => {
    expect(humanize("0 9 * * *")).toContain("09:00");
    expect(humanize("*/15 * * * *")).toContain("every 15 minutes");
    expect(humanize("0 0 * * 1-5")).toContain("Monday, Tuesday, Wednesday, Thursday, Friday");
    expect(humanize("0 0 1 * *")).toContain("the 1st");
    expect(humanize("* * * * *")).toBe("every minute");
  });
  it("names months", () => {
    expect(humanize("0 0 1 1 *")).toContain("January");
  });

  it("describes sub-minute (6-field) schedules", () => {
    expect(humanize("*/15 * * * * *")).toContain("every 15 seconds");
    expect(humanize("30 0 9 * * *")).toContain("09:00:30");   // at 09:00:30
  });

  it("ignores the seconds field when it is just 0", () => {
    expect(humanize("0 0 9 * * *")).toBe(humanize("0 9 * * *"));
  });
});

describe("nextRuns", () => {
  const from = new Date(Date.UTC(2026, 5, 1, 8, 30, 0)); // 2026-06-01 08:30 UTC, a Monday

  it("computes the next N occurrences", () => {
    const runs = nextRuns("0 9 * * *", 3, from);
    expect(runs).toHaveLength(3);
    expect(runs[0].toISOString()).toBe("2026-06-01T09:00:00.000Z");
    expect(runs[1].toISOString()).toBe("2026-06-02T09:00:00.000Z");
  });

  it("respects day-of-week", () => {
    const runs = nextRuns("0 0 * * 6", 1, from);  // next Saturday
    expect(runs[0].getUTCDay()).toBe(6);
  });

  it("every-15-min lands on quarter hours", () => {
    const runs = nextRuns("*/15 * * * *", 2, from);
    expect(runs[0].toISOString()).toBe("2026-06-01T08:45:00.000Z");
    expect(runs[1].toISOString()).toBe("2026-06-01T09:00:00.000Z");
  });

  it("DOM or DOW (Vixie rule) when both restricted", () => {
    // 15th OR any Friday
    const runs = nextRuns("0 0 15 * 5", 4, from);
    const days = runs.map((d) => d.getUTCDate());
    expect(days).toContain(15);            // the 15th matched even though it's not Friday
  });

  it("scans second-by-second for a 6-field schedule", () => {
    const runs = nextRuns("*/15 * * * * *", 2, from);  // from = 08:30:00
    expect(runs[0].toISOString()).toBe("2026-06-01T08:30:15.000Z");
    expect(runs[1].toISOString()).toBe("2026-06-01T08:30:30.000Z");
  });
});

describe("nextRuns time zones", () => {
  it("evaluates the schedule in the given IANA zone (standard time)", () => {
    // noon in New York on a January day = 17:00 UTC (EST, UTC-5)
    const from = new Date("2024-01-01T00:00:00Z");
    const runs = nextRuns("0 12 * * *", 1, from, "America/New_York");
    expect(runs[0].toISOString()).toBe("2024-01-01T17:00:00.000Z");
  });

  it("handles daylight saving time (summer offset differs)", () => {
    // noon in New York on a July day = 16:00 UTC (EDT, UTC-4)
    const from = new Date("2024-07-01T00:00:00Z");
    const runs = nextRuns("0 12 * * *", 1, from, "America/New_York");
    expect(runs[0].toISOString()).toBe("2024-07-01T16:00:00.000Z");
  });

  it("evaluates day-of-week in the target zone, not UTC", () => {
    // 23:00 Mon in New York is already Tue 04:00 UTC — DOW must follow NY.
    const from = new Date("2024-01-01T00:00:00Z"); // Mon
    const runs = nextRuns("0 23 * * 1", 1, from, "America/New_York"); // 23:00 on Monday NY
    expect(runs[0].toISOString()).toBe("2024-01-02T04:00:00.000Z");
    expect(runs[0].getUTCDay()).toBe(2); // Tuesday in UTC, but Monday 23:00 in NY
  });

  it("prevRuns honors the zone too", () => {
    const from = new Date("2024-01-02T00:00:00Z");
    const runs = prevRuns("0 12 * * *", 1, from, "America/New_York");
    expect(runs[0].toISOString()).toBe("2024-01-01T17:00:00.000Z");
  });

  it("UTC behavior is unchanged when no zone is passed", () => {
    const from = new Date("2024-01-01T00:00:00Z");
    expect(nextRuns("0 12 * * *", 1, from)[0].toISOString()).toBe("2024-01-01T12:00:00.000Z");
  });

  it("throws on an unknown time zone", () => {
    expect(() => nextRuns("0 12 * * *", 1, new Date(), "Mars/Olympus_Mons")).toThrow(/unknown time zone/);
  });
});
