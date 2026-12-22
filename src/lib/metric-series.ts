type Bucket = Record<string, number | string | null>;

export function metricSeries(buckets: Bucket[]) {
  const grouped = new Map<string, { service:string; time:string; requests:number|null; failed:number|null; count:number|null; latency:number|null }>();
  const add = (left:number|null,right:unknown):number|null =>
    left !== null && typeof right === "number" && Number.isFinite(right) && right >= 0 ? left+right : null;
  for (const row of buckets) {
    if (typeof row.service !== "string" || typeof row.bucket_start_at !== "string") continue;
    const key = JSON.stringify([row.service,row.bucket_start_at]);
    const current = grouped.get(key) ?? { service:row.service,time:row.bucket_start_at,requests:0,failed:0,count:0,latency:0 };
    current.requests=add(current.requests,row.requests);
    current.failed=add(current.failed,row.failed);
    current.count=add(current.count,row.latency_count);
    current.latency=add(current.latency,row.latency_total_ms);
    grouped.set(key,current);
  }
  const result = new Map<string, Array<{ time:string; requests:number|null; errorRate:number|null; latencyMs:number|null }>>();
  for (const row of grouped.values()) {
    const series=result.get(row.service) ?? [];
    series.push({
      time:row.time, requests:row.requests,
      errorRate:row.requests !== null && row.requests > 0 && row.failed !== null ? row.failed/row.requests*100 : null,
      latencyMs:row.count !== null && row.count > 0 && row.latency !== null ? row.latency/row.count : null,
    });
    result.set(row.service,series);
  }
  for (const series of result.values()) series.sort((a,b)=>a.time.localeCompare(b.time));
  return result;
}
