import { describe, expect, it } from "vitest";
import { metricSeries } from "./metric-series";

describe("provider metric series", () => {
  it("weights latency and error rates across recorded operations", () => {
    const rows = [
      {service:"ea",bucket_start_at:"2026-01-01",requests:9,failed:1,latency_count:9,latency_total_ms:900},
      {service:"ea",bucket_start_at:"2026-01-01",requests:1,failed:1,latency_count:1,latency_total_ms:300},
    ];
    expect(metricSeries(rows).get("ea")).toEqual([{time:"2026-01-01",requests:10,errorRate:20,latencyMs:120}]);
  });
  it("keeps unavailable metrics unavailable", () => {
    const result=metricSeries([{service:"ea",bucket_start_at:"2026-01-01",requests:0,failed:0,latency_count:0,latency_total_ms:0}]).get("ea");
    expect(result?.[0]).toMatchObject({requests:0,errorRate:null,latencyMs:null});
  });
});
