"use client";

import { useEffect, useState } from "react";

export function useLiveDashboard(resource: string, params: Record<string,string|number|boolean> = {}) {
  const [data,setData] = useState<unknown>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState<string|null>(null);
  const [version,setVersion] = useState(0);
  const paramsKey=JSON.stringify(params);

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key,value]) => query.set(key,String(value)));
    fetch(`/api/dashboard/${resource}?${query}`, {
      cache:"no-store",
      signal: controller.signal,
    }).then(async response => {
      if (!response.ok) throw new Error(response.status === 401 ? "Authentication required" : "Dashboard data unavailable");
      setData(await response.json()); setError(null);
    }).catch(error => {
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Dashboard data unavailable");
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
    // paramsKey intentionally captures the serialized query without recreating the effect for object identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resource, paramsKey, version]);

  return { data, loading, error, refresh: () => setVersion(value => value + 1) };
}
