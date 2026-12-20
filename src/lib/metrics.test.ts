import { describe, expect, it } from "vitest";

export function weightedAverageLatency(totalMs: number, sampleCount: number) {
  return sampleCount > 0 ? totalMs / sampleCount : null;
}

describe("weighted average latency", () => {
  it("uses aggregate totals rather than averaging bucket averages", () => {
    expect(weightedAverageLatency(3000, 10)).toBe(300);
  });
  it("returns null for unknown or zero samples", () => {
    expect(weightedAverageLatency(0, 0)).toBeNull();
  });
});
