import type { Metadata } from "next";
import { Suspense } from "react";
import { getPublicComparison, getPublicPlayers } from "@/lib/public-data";
import { ComparisonChart } from "@/components/public-charts";
import Loading from "../loading";

export const metadata:Metadata={title:"Player comparison",description:"Compare Fr3sh FC players by EA cumulative or archived match statistics."};

type ComparePageProps = {searchParams:Promise<{a?:string;b?:string;source?:string}>};

export default function ComparePage(props:ComparePageProps) {
  return <Suspense fallback={<Loading/>}><CompareContent {...props}/></Suspense>;
}

async function CompareContent({searchParams}:ComparePageProps) {
  const {a,b,source:requested}=await searchParams;
  const source=requested==="archive"?"archive":"ea";
  let payload;
  try { payload=await getPublicPlayers(); } catch { payload={players:[],total:0,error:true}; }
  let comparison=null;
  let comparisonError=false;
  if(a&&b) {
    try { comparison=await getPublicComparison(a,b,source); } catch { comparisonError=true; }
  }
  const rows=comparison?.players??[];
  const fields=[["Appearances","appearances"],["Goals","goals"],["Assists","assists"],["Goals / match","goalsPerMatch"],["Assists / match","assistsPerMatch"],["Goal contributions","goalContributions"],["Average rating","averageRating"],["Completed passes","completedPasses"],["Pass accuracy","passAccuracy"],["Tackles","tackles"],["Interceptions","interceptions"],["Saves","saves"],["Clean sheets","cleanSheets"],["Man of the Match","manOfTheMatch"]] as const;
  return <div className="mx-auto max-w-[1180px] px-4 py-8 lg:px-6">
    <div className="mb-6"><div className="text-xs uppercase tracking-[0.22em] text-[#d7b84a]">Head to head</div><h1 className="mt-1 text-3xl font-bold">Player comparison</h1></div>
    <form className="grid gap-3 border border-white/8 bg-[#17181a] p-4 sm:grid-cols-[1fr_1fr_160px_auto]" role="search">
      <label><span className="mb-2 block text-xs text-[#777b80]">Player one</span><select name="a" defaultValue={a||""} className="h-10 w-full rounded-sm border border-white/10 bg-[#101113] px-3 text-sm"><option value="">Select player</option>{payload.players.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label><span className="mb-2 block text-xs text-[#777b80]">Player two</span><select name="b" defaultValue={b||""} className="h-10 w-full rounded-sm border border-white/10 bg-[#101113] px-3 text-sm"><option value="">Select player</option>{payload.players.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label><span className="mb-2 block text-xs text-[#777b80]">Source</span><select name="source" defaultValue={source} className="h-10 w-full rounded-sm border border-white/10 bg-[#101113] px-3 text-sm"><option value="ea">EA cumulative</option><option value="archive">Club archive</option></select></label>
      <button className="h-10 self-end rounded-sm bg-[#d7b84a] px-4 text-sm font-bold text-[#171717]">Compare</button>
    </form>
    {"error" in payload||comparisonError?<p role="alert" className="mt-5 text-sm text-red-300">Comparison data is temporarily unavailable.</p>:rows.length===2?<div className="mt-5">
      <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]"><section className="border border-white/8"><div className="grid grid-cols-3 border-b border-white/8 px-4 py-3 text-xs text-[#777b80]"><span>Stat</span><span className="text-center text-[#d7b84a]">{rows[0]?.name}</span><span className="text-right text-[#72a7d8]">{rows[1]?.name}</span></div>{fields.map(([label,key])=><div key={key} className="grid grid-cols-3 border-b border-white/6 px-4 py-3 text-sm last:border-0"><span className="text-[#777b80]">{label}</span><strong className="text-center">{rows[0]?.[key]??"—"}</strong><strong className="text-right">{rows[1]?.[key]??"—"}</strong></div>)}</section><section className="border border-white/8 p-4"><h2 className="text-sm font-semibold">Selected statistics</h2><div className="mt-4"><ComparisonChart players={rows}/></div></section></div>
      <p className="mt-3 text-xs text-[#777b80]">{comparison?.coverage}</p>
      {source==="ea"&&<p className="mt-1 text-xs text-[#777b80]">{rows.map(row=>`${row.name}: ${typeof row.asOf==="string"?new Date(row.asOf).toLocaleString("en-US",{timeZone:"America/Chicago",dateStyle:"medium",timeStyle:"short"})+" CT":"snapshot unavailable"}`).join(" · ")}</p>}
    </div>:<p className="mt-5 text-sm text-[#777b80]">Select two players to create a shareable comparison link.</p>}
  </div>;
}
