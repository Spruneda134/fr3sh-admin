import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicReportDetail } from "@/lib/public-data";

function formatReportTime(value: unknown): string {
  if(typeof value!=="string") return "Date unavailable";
  const date=new Date(value);
  return Number.isNaN(date.getTime())?"Date unavailable":date.toLocaleString("en-US",{timeZone:"America/Chicago",dateStyle:"medium",timeStyle:"short"});
}

export async function generateMetadata({params}:{params:Promise<{type:string;id:string}>}):Promise<Metadata>{
  const {type,id}=await params;
  return {title:type==="weekly"?`Weekly report ${id}`:`Session report ${id}`};
}

export default async function ReportDetailPage({params}:{params:Promise<{type:string;id:string}>}) {
  const {type,id}=await params;
  if(type!=="session"&&type!=="weekly") notFound();
  let data;
  try {data=await getPublicReportDetail(type,id);} catch {notFound();}
  if(!data) notFound();
  const matches=(data.matchesDetail as Array<Record<string,unknown>>|undefined)??[];
  const wins=Number(data.wins??0), draws=Number(data.draws??0), losses=Number(data.losses??0);
  const winPercentage=type==="session"&&wins+draws+losses>0?((wins*100)/(wins+draws+losses)).toFixed(1):null;
  const ranking=(data.ranking as Array<Record<string,unknown>>|undefined)??[];
  const metricRows:Array<[string,string|number]> = [
    ["Matches",Number(data.matches??0)],["Wins",wins],["Draws",draws],["Losses",losses],
    ["Win %",winPercentage?`${winPercentage}%`:"—"],["Goal diff",Number(data.goalDifference??0)],
  ];
  return <div className="mx-auto max-w-[1180px] px-4 py-8 lg:px-6">
    <div className="mb-6"><div className="text-xs uppercase tracking-[0.22em] text-[#d7b84a]">Fr3sh FC report</div><h1 className="mt-1 text-3xl font-bold">{type==="weekly"?`Week ${String(data.weekKey??id)}`:"Session report"}</h1><p className="mt-2 text-sm text-[#777b80]">{formatReportTime(data.startAt??data.startAtChicago??data.intervalStartChicago)} – {formatReportTime(data.endAt??data.endAtChicago??data.intervalEndChicago)} CT</p></div>
    {type==="session"&&<section className="grid grid-cols-2 border border-white/8 sm:grid-cols-3 lg:grid-cols-6">{metricRows.map(([label,value])=><div key={label} className="border-b border-r border-white/8 p-4"><div className="text-[10px] uppercase tracking-wider text-[#777b80]">{label}</div><div className="mt-2 text-xl font-semibold">{String(value??"—")}</div></div>)}</section>}
    {Boolean(data.coverageIncomplete)&&<p className="mt-4 border-l-2 border-[#d7b84a] pl-3 text-xs text-[#aaa]">Based on recorded matches. Coverage is incomplete.</p>}
    {ranking.length>0&&<section className="mt-6 border border-white/8"><div className="border-b border-white/8 px-4 py-4"><h2 className="text-sm font-semibold">Player performance ranking</h2></div><div className="divide-y divide-white/6">{ranking.map(row=><div key={String(row.playerId)} className="grid grid-cols-[40px_1fr_80px] items-center px-4 py-3 text-sm"><span className="text-[#777b80]">{String(row.rank)}</span><Link className="font-semibold hover:text-[#d7b84a]" href={`/players/${encodeURIComponent(String(row.playerId))}`}>{String(row.name)}</Link><span className="text-right">{typeof row.score==="number"?row.score:"—"} pts</span></div>)}</div></section>}
    <section className="mt-6 border border-white/8"><div className="border-b border-white/8 px-4 py-4"><h2 className="text-sm font-semibold">Individual match results</h2></div><div className="divide-y divide-white/6">{matches.map(match=><Link key={String(match.id)} href={`/matches/${encodeURIComponent(String(match.id))}`} className="grid grid-cols-[1fr_80px_90px] items-center px-4 py-4 text-sm hover:bg-white/[0.025]"><div><div className="font-medium">{String(match.opponentName)}</div><div className="mt-1 text-xs text-[#777b80]">{formatReportTime(match.completedAt??match.completedAtChicago)} CT</div></div><div className="text-center font-bold">{String(match.clubScore)}–{String(match.opponentScore)}</div><div className={`text-right text-xs font-bold ${match.result==="win"?"text-green-400":match.result==="draw"?"text-[#aaa]":"text-red-400"}`}>{String(match.result).toUpperCase()}</div></Link>)}</div>{!matches.length&&<div className="p-6 text-sm text-[#777b80]">No match evidence is available for this report.</div>}</section>
  </div>;
}
