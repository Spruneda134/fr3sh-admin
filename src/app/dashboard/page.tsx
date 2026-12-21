"use client";

import { Activity, Archive, AlertTriangle, Clock3, HeartPulse, Send, Trophy } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { demo } from "@/lib/demo";
import { Card, MetricCard, PageHeader, StatusBadge } from "@/components/ui";
import { useLiveDashboard } from "@/lib/use-live-dashboard";
import { GamingSessionPanel } from "@/components/gaming-session-panel";

type OverviewData = {
  publishedTotal?: number;
  publishedToday?: number;
  pendingQueue?: number;
  activeIncidents?: number;
  archivedMatches?: number;
  worker?: { state?: string; subsystemHealth?: Record<string,string> };
  division?: { division?: string; source?: string; observedAt?: string; status?: string; stale?: boolean };
  lastEaPoll?: string;
  publicationActivity?: Array<{bucket_day:string;posts:number}>;
  recentIncidents?: Array<{title:string;service:string;severity:string;latest_occurrence_at:string}>;
};

export default function OverviewPage() {
  const live = useLiveDashboard("overview");
  const isDemo = process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE === "true";
  const overview = !isDemo ? live.data as OverviewData|null : null;
  const chartData = isDemo ? demo.metrics : (overview?.publicationActivity ?? []).map(row => ({day:new Date(row.bucket_day).toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"America/Chicago"}),requests:Number(row.posts)}));
  const workerState = overview?.worker?.state ?? "Unavailable";
  const division = overview?.division?.division ?? "Unavailable";
  const formatRelative = (value?:string) => value ? new Date(value).toLocaleString("en-US",{timeZone:"America/Chicago",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}) : "Unavailable";
  const services = isDemo ? demo.providers : Object.entries(overview?.worker?.subsystemHealth ?? {}).map(([name,state]) => [name,state,"Stored worker health"]);
  const incidents = isDemo ? demo.incidents : (overview?.recentIncidents ?? []).map(i => ({...i,duration:formatRelative(i.latest_occurrence_at)}));
  return <>
    <PageHeader title="Overview" description="Fr3sh FC operational status · America/Chicago" action={<button className="rounded-md border border-white/10 px-3 py-2 text-xs text-[#b6b9bc]">{live.loading&&!isDemo?"Loading...":live.error&&!isDemo?live.error:"Refreshed from stored state"}</button>} />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="Worker health" value={isDemo?"Healthy":workerState} detail={isDemo?"All essential loops active":"Stored worker state"} icon={HeartPulse}/>
      <MetricCard label="Published posts" value={isDemo?"1,284":overview?.publishedTotal ?? "Unavailable"} detail="All-time" icon={Send}/>
      <MetricCard label="Published today" value={isDemo?"12":overview?.publishedToday ?? "Unavailable"} detail="Central time day" icon={Activity}/>
      <MetricCard label="Pending posts" value={isDemo?"3":overview?.pendingQueue ?? "Unavailable"} detail="Stored queue state" icon={Clock3}/>
      <MetricCard label="Active incidents" value={isDemo?"2":overview?.activeIncidents ?? "Unavailable"} detail="Stored active incidents" icon={AlertTriangle}/>
      <MetricCard label="Archived matches" value={isDemo?"4,692":overview?.archivedMatches ?? "Unavailable"} detail="Competitive match archive" icon={Archive}/>
      <MetricCard label="Current division" value={isDemo?"Division 3":division} detail={isDemo?"currentSeasonLeaderboard/search · verified":overview?.division?.observedAt?`${overview.division.source??"Unknown source"} · ${overview.division.status??"unverified"} · ${formatRelative(overview.division.observedAt)}`:"Current-season source unavailable"} icon={Trophy}/>
      <MetricCard label="Last EA poll" value={isDemo?"2m":formatRelative(overview?.lastEaPoll)} detail="Successful cycle" icon={Activity}/>
    </div>
    <div className="mt-5"><GamingSessionPanel /></div>
    <div className="mt-5 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
      <Card className="p-5">
        <div className="mb-5 flex items-center justify-between"><div><h2 className="text-sm font-semibold">Publishing activity</h2><p className="mt-1 text-xs text-[#85898d]">Recorded published posts</p></div><div className="rounded-md border border-white/8 px-2 py-1 text-xs text-[#aaa]">7 days</div></div>
        <div className="h-64" aria-label="Publishing activity chart">
          <ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><defs><linearGradient id="posts" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#d7b84a" stopOpacity={0.28}/><stop offset="95%" stopColor="#d7b84a" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#ffffff" strokeOpacity={0.06} vertical={false}/><XAxis dataKey="day" stroke="#777b80" fontSize={11}/><YAxis stroke="#777b80" fontSize={11}/><Tooltip contentStyle={{ background:"#202124",border:"1px solid rgba(255,255,255,.1)",borderRadius:8,fontSize:12 }}/><Area type="monotone" dataKey="requests" name="Recorded activity" stroke="#d7b84a" fill="url(#posts)" strokeWidth={2}/></AreaChart></ResponsiveContainer>
        </div>
      </Card>
      <Card className="p-5">
        <h2 className="text-sm font-semibold">Service status</h2><p className="mt-1 text-xs text-[#85898d]">Latest observed health</p>
        <div className="mt-4 divide-y divide-white/6">{services.length ? services.map(([name,state,detail]) => <div key={name} className="flex items-center py-3"><div className="text-sm">{name}</div><div className="ml-auto text-right"><StatusBadge state={state}/><div className="mt-1 text-[10px] text-[#777b80]">{detail}</div></div></div>) : <p className="text-xs text-[#85898d]">Service health unavailable.</p>}</div>
      </Card>
    </div>
    <div className="mt-5 grid gap-5 xl:grid-cols-2">
      <Card className="p-5"><h2 className="text-sm font-semibold">Unresolved incidents</h2><div className="mt-3 divide-y divide-white/6">{incidents.length ? incidents.map(i => <div key={i.title} className="flex items-center py-3"><StatusBadge state={i.severity}/><div className="ml-3"><div className="text-sm">{i.title}</div><div className="text-xs text-[#777b80]">{i.service} · {i.duration}</div></div></div>) : <p className="text-xs text-[#85898d]">{overview ? "No active incidents recorded." : "Incident data unavailable."}</p>}</div></Card>
      <Card className="p-5"><h2 className="text-sm font-semibold">Recent activity</h2>{isDemo ? <div className="mt-4 space-y-4 text-sm"><div className="flex gap-3"><div className="mt-1 h-2 w-2 rounded-full bg-green-400"/><div><b>Match ingestion completed</b><div className="text-xs text-[#777b80]">8 matches reconciled · 2m ago</div></div></div><div className="flex gap-3"><div className="mt-1 h-2 w-2 rounded-full bg-[#d7b84a]"/><div><b>Weekly recap published</b><div className="text-xs text-[#777b80]">Team recap and standout post · 6h ago</div></div></div><div className="flex gap-3"><div className="mt-1 h-2 w-2 rounded-full bg-amber-400"/><div><b>Coverage incident detected</b><div className="text-xs text-[#777b80]">EA/archive mismatch · 38h ago</div></div></div></div> : <p className="mt-4 text-xs text-[#85898d]">Activity feed unavailable.</p>}</Card>
    </div>
  </>;
}
