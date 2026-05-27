import { describe, expect, it } from "vitest";

import { formatTime } from "./formatTime";

describe("formatTime", () => {
  it("formats whole and fractional seconds as minutes and seconds", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(24.9)).toBe("0:24");
    expect(formatTime(150.28)).toBe("2:30");
  });

  it("falls back to zero for negative or invalid values", () => {
    expect(formatTime(-1)).toBe("0:00");
    expect(formatTime(Number.NaN)).toBe("0:00");
    expect(formatTime(Number.POSITIVE_INFINITY)).toBe("0:00");
  });
});
