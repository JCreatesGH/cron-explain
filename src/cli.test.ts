import { describe, it, expect } from "vitest";
import { run } from "./cli";

describe("cli", () => {
  it("prints help and exits non-zero with no args", () => {
    const { code, output } = run([]);
    expect(code).toBe(1);
    expect(output).toContain("Usage:");
  });

  it("prints help and exits zero with --help", () => {
    const { code, output } = run(["--help"]);
    expect(code).toBe(0);
    expect(output).toContain("cron-explain");
  });

  it("humanizes an expression and lists upcoming runs", () => {
    const { code, output } = run(["*/15 * * * *"]);
    expect(code).toBe(0);
    expect(output).toContain("every 15 minutes");
    expect(output).toContain("Next 5 runs (UTC):");
  });

  it("honors --next", () => {
    const { code, output } = run(["0 9 * * 1-5", "--next", "3"]);
    expect(code).toBe(0);
    expect(output).toContain("Next 3 runs (UTC):");
  });

  it("reports a clear error for invalid expressions", () => {
    const r = run(["totally bogus input here"]);
    expect(r.code).toBe(1);
    expect(r.output).toMatch(/Error:/);
  });

  it("rejects a bad --next value", () => {
    const r = run(["@daily", "--next", "-2"]);
    expect(r.code).toBe(1);
    expect(r.output).toMatch(/positive integer/);
  });

  it("labels the run list with the requested time zone", () => {
    const r = run(["0 9 * * *", "--tz", "America/New_York", "--next", "1"]);
    expect(r.code).toBe(0);
    expect(r.output).toContain("Next 1 run (America/New_York):");
  });

  it("errors on an unknown time zone", () => {
    const r = run(["@daily", "--tz", "Nowhere/Imaginary"]);
    expect(r.code).toBe(1);
    expect(r.output).toMatch(/unknown time zone/);
  });
});
