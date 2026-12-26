import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPublicPlayer } from "@/lib/public-data";
import { PlayerTrendChart } from "@/components/public-charts";
import Loading from "../../loading";

export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{const {id}=await params;return{title:`Player ${id}`};}

type PlayerPageProps = {params:Promise<{id:string}>;searchParams:Promise<{period?:string;from?:string;to?:string}>};

export default function PlayerPage(props:PlayerPageProps) {
  return <Suspense fallback={<Loading/>}><PlayerContent {...props}/></Suspense>;
}

async function PlayerContent({params,searchParams}:PlayerPageProps) {
  const {id}=await params;
  const filters=await searchParams;
  const period=filters.period||"ea";
  const allowed=["ea","all","last5","last10","current_week","previous_week","current_month","previous_month","custom"];
  const selected=allowed.includes(period)?period:"ea";
  const data=await getPublicPlayer(id,selected==="ea"?"all":selected,filters.from,filters.to);
  if(!data?.player) notFound();
  const stats=selected==="ea"?{...data.eaReported,appearances:data.eaReported?.matchesPlayed}:data.stats??{};
  const metrics=[
    ["Appearances",stats.appearances],["Goals",stats.goals],["Assists",stats.assists],
    ["Goals / match",stats.goalsPerMatch],
    ["Assists / match",stats.assistsPerMatch],
    ["Goal contributions",stats.goals!=null&&stats.assists!=null?stats.goals+stats.assists:undefined],
    ["Contributions / match",stats.goals!=null&&stats.assists!=null&&stats.appearances?((stats.goals+stats.assists)/stats.appearances).toFixed(2):undefined],
    ["Average rating",stats.averageRating],["Completed passes",stats.completedPasses],
    ["Pass accuracy",stats.passAccuracy==null?"—":`${stats.passAccuracy}%`],
    ["Tackles",stats.tackles],["Interceptions",stats.interceptions],["Saves",stats.saves],["Clean sheets",stats.cleanSheets],["MOTM",stats.manOfTheMatch],
  ];
  return <div className="mx-auto max-w-[1180px] px-4 py-8 lg:px-6">
    <div className="flex items-center gap-4 border-b border-white/8 pb-6"><div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-[#17181a] text-xl font-bold">{data.player.name.split(/\s+/).map(p=>p[0]).join("").slice(0,2).toUpperCase()}</div><div><div className="text-xs uppercase tracking-[0.22em] text-[#d7b84a]">Player profile</div><h1 className="mt-1 text-3xl font-bold">{data.player.name}</h1><p className="mt-1 text-sm text-[#777b80]">{selected==="ea"?"EA member cumulative statistics":"Club archive statistics"}</p></div></div>
    <form className="mt-5 flex flex-wrap items-end gap-3 border border-white/8 bg-[#17181a] p-3">
      <label className="text-xs text-[#777b80]">Reporting period
        <select name="period" defaultValue={selected} className="mt-2 block h-9 min-w-44 rounded-sm border border-white/10 bg-[#101113] px-3 text-sm text-white">
          <option value="ea">EA cumulative overall</option><option value="all">All archived matches</option><option value="last5">Last 5 matches</option><option value="last10">Last 10 matches</option>
          <option value="current_week">Current week</option><option value="previous_week">Previous week</option>
          <option value="current_month">Current month</option><option value="previous_month">Previous month</option><option value="custom">Custom date range</option>
        </select>
      </label>
      <label className="text-xs text-[#777b80]">From<input type="date" name="from" defaultValue={filters.from} className="mt-2 block h-9 rounded-sm border border-white/10 bg-[#101113] px-3 text-sm"/></label>
      <label className="text-xs text-[#777b80]">To<input type="date" name="to" defaultValue={filters.to} className="mt-2 block h-9 rounded-sm border border-white/10 bg-[#101113] px-3 text-sm"/></label>
      <button className="h-9 rounded-sm bg-[#d7b84a] px-4 text-sm font-bold text-[#171717]">Apply period</button>
    </form>
    <section className="mt-5 grid grid-cols-2 border border-white/8 sm:grid-cols-3 lg:grid-cols-6">{metrics.map(([label,value])=><div key={label} className="border-b border-r border-white/8 p-4"><div className="text-[10px] uppercase tracking-wider text-[#777b80]">{label}</div><div className="mt-2 text-xl font-semibold">{value??"—"}</div></div>)}</section>
    <p className="mt-3 text-xs text-[#777b80]">{selected==="ea"?`EA member endpoint cumulative totals; cross-club career coverage is not verified.${data.eaReported?.asOf?` Observed ${new Date(data.eaReported.asOf).toLocaleString("en-US",{timeZone:"America/Chicago",dateStyle:"medium",timeStyle:"short"})} CT.`:" Snapshot unavailable."}`:data.coverage}</p>
    {data.eaReported&&<section className="mt-4 border border-[#d7b84a]/20 bg-[#d7b84a]/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="text-[10px] uppercase tracking-wider text-[#d7b84a]">EA-reported cumulative snapshot</div><p className="mt-1 text-xs text-[#777b80]">{data.eaReported.scope}</p></div><div className="flex gap-6 text-sm"><span><b>{data.eaReported.matchesPlayed??"—"}</b> matches</span><span><b>{data.eaReported.goals??"—"}</b> goals</span><span><b>{data.eaReported.assists??"—"}</b> assists</span></div></div>
    </section>}
    {(data.manOfTheSession?.length||data.manOfTheWeek?.length)&&<section className="mt-4 grid gap-3 sm:grid-cols-2">
      {data.manOfTheSession?.length&&<div className="border border-white/8 p-4"><div className="text-[10px] uppercase tracking-wider text-[#777b80]">Man of the Session</div><div className="mt-2 text-lg font-semibold">{data.manOfTheSession.length} qualifying award(s)</div></div>}
      {data.manOfTheWeek?.length&&<div className="border border-white/8 p-4"><div className="text-[10px] uppercase tracking-wider text-[#777b80]">Man of the Week</div><div className="mt-2 text-lg font-semibold">{data.manOfTheWeek.length} qualifying award(s)</div></div>}
    </section>}
    <div className="mt-6 grid gap-5 lg:grid-cols-[1.55fr_1fr]">
      <section className="border border-white/8 p-4"><div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold">Rating & contribution trend</h2><span className="text-[10px] uppercase tracking-wider text-[#777b80]">Recent matches</span></div><PlayerTrendChart rows={data.recent}/></section>
      <section className="border border-white/8"><div className="border-b border-white/8 px-4 py-4"><h2 className="text-sm font-semibold">Position distribution</h2><p className="mt-1 text-xs text-[#777b80]">Most recent match in selected archive period: {data.recent[0]?.matchPosition??"Not recorded"}</p></div><div className="divide-y divide-white/6">{data.positionDistribution?.map(row=><div key={row.position} className="flex items-center px-4 py-3 text-sm"><span>{row.position}</span><strong className="ml-auto">{row.matches}</strong></div>)}</div>{!data.positionDistribution?.length&&<div className="p-5 text-sm text-[#777b80]">No match-position evidence recorded.</div>}</section>
    </div>
    <section className="mt-6 border border-white/8"><div className="border-b border-white/8 px-4 py-4"><h2 className="text-sm font-semibold">Recent performances</h2></div><div className="divide-y divide-white/6">{data.recent.map((row,index)=><div key={`${row.completedAt}-${index}`} className="grid grid-cols-[1fr_60px_60px_70px] items-center px-4 py-3 text-sm"><span className="text-xs text-[#777b80]">{new Date(row.completedAt).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"2-digit"})}</span><span>G {row.goals??"—"}</span><span>A {row.assists??"—"}</span><span className="text-right">Rating {row.rating??"—"}</span></div>)}</div>{!data.recent.length&&<div className="p-6 text-sm text-[#777b80]">No recent match performances are recorded.</div>}</section>
  </div>;
}
