"use client";
import { BarChart3 } from "lucide-react";
import { Card, MetricCard, PageHeader } from "@/components/ui";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { demo } from "@/lib/demo";
import { useLiveDashboard } from "@/lib/use-live-dashboard";
import { metricSeries } from "@/lib/metric-series";

export default function MetricsPage() {
  const live=useLiveDashboard("metrics");
  const isDemo=process.env.NODE_ENV!=="production" && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE==="true";
  const buckets=(!isDemo ? live.data as Array<Record<string,number|string>>|null : null) ?? [];
  const totals=buckets.reduce((acc:{requests:number;failed:number;timeouts:number;latencyCount:number;latencyMs:number},row)=>{
    return {
    requests:acc.requests+Number(row.requests??0),
    failed:acc.failed+Number(row.failed??0),
    timeouts:acc.timeouts+Number(row.timeouts??0),
    latencyCount:acc.latencyCount+Number(row.latency_count??0),
    latencyMs:acc.latencyMs+Number(row.latency_total_ms??0),
    };
  },{requests:0,failed:0,timeouts:0,latencyCount:0,latencyMs:0});
  const weighted=totals.latencyCount?Math.round(totals.latencyMs/totals.latencyCount):null;
  const chartData = isDemo ? demo.metrics : buckets.map(row => ({
    day: String(row.bucket_start_at ?? ""), requests: Number(row.requests ?? 0)
  }));
  const series = metricSeries(isDemo ? demo.metrics.map(row=>({
    service:"Synthetic provider",bucket_start_at:new Date(`${row.day}, 2026 12:00:00 UTC`).toISOString(),
    requests:row.requests,failed:row.failures,latency_count:null,latency_total_ms:null,
  })) : buckets);
  return <>
    <PageHeader title="API Metrics" description="Recorded, instrumented provider activity" action={<button className="rounded-md border border-white/10 px-3 py-2 text-xs">Last 24 hours</button>}/>
    <div className="mb-5 rounded-md border border-amber-500/20 bg-amber-500/8 px-4 py-3 text-xs text-amber-300">Anomaly filter active: excluding the December 20, 2026 12:00 UTC Supabase incident-lookup bucket for this club.</div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><MetricCard label="Requests" value={isDemo?"12,146":live.data?totals.requests:"Unavailable"} detail="Anomaly filtered" icon={BarChart3}/><MetricCard label="Failed requests" value={isDemo?"44":live.data?totals.failed:"Unavailable"} detail={isDemo?"0.36%":totals.requests?`${((totals.failed/totals.requests)*100).toFixed(2)}%`:"Unavailable"} icon={BarChart3}/><MetricCard label="Timeouts" value={isDemo?"3":live.data?totals.timeouts:"Unavailable"} detail="Recorded timeout count" icon={BarChart3}/><MetricCard label="Weighted avg latency" value={isDemo?"284 ms":weighted===null?"Unavailable":`${weighted} ms`} detail="Latency total / sample count" icon={BarChart3}/></div>
    <Card className="mt-5 p-5"><h2 className="text-sm font-semibold">Requests over time</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData}><CartesianGrid stroke="#fff" strokeOpacity={.06} vertical={false}/><XAxis dataKey="day" stroke="#777" fontSize={11}/><YAxis stroke="#777" fontSize={11}/><Tooltip contentStyle={{background:"#202124",border:"1px solid rgba(255,255,255,.1)",borderRadius:8}}/><Bar dataKey="requests" fill="#d7b84a" radius={[3,3,0,0]}/></BarChart></ResponsiveContainer></div></Card>
    {[...series].map(([provider,points])=><Card key={provider} className="mt-5 p-5">
      <h2 className="text-sm font-semibold">{provider} · recorded hourly metrics</h2>
      <p className="mt-1 text-xs text-[#85898d]">Latency is the weighted mean of recorded samples; gaps are unavailable.</p>
      <div className="mt-4 grid gap-5 xl:grid-cols-3">{([
        ["requests","Requests","#d7b84a"],["errorRate","Error rate (%)","#ef4444"],["latencyMs","Average latency (ms)","#60a5fa"],
      ] as const).map(([key,title,color])=><div key={key}><h3 className="text-xs text-[#b3b6b9]">{title}</h3><div className="mt-2 h-48"><ResponsiveContainer width="100%" height="100%"><LineChart data={points}><CartesianGrid stroke="#fff" strokeOpacity={.06} vertical={false}/><XAxis dataKey="time" tickFormatter={value=>new Date(String(value)).toLocaleTimeString("en-US",{hour:"numeric",timeZone:"America/Chicago"})} stroke="#777" fontSize={10}/><YAxis stroke="#777" fontSize={10}/><Tooltip contentStyle={{background:"#202124",border:"1px solid rgba(255,255,255,.1)",borderRadius:8}}/><Line type="linear" dataKey={key} name={title} stroke={color} connectNulls={false}/></LineChart></ResponsiveContainer></div></div>)}</div>
    </Card>)}
  </>;
}
