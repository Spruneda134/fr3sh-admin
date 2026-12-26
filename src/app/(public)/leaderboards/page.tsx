import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getPublicLeaderboard } from "@/lib/public-data";
import Loading from "../loading";

export const metadata:Metadata={title:"Leaderboards",description:"Fr3sh FC archived statistical leaderboards."};

type LeaderboardsPageProps = {searchParams:Promise<{category?:string;period?:string;from?:string;to?:string}>};

export default function LeaderboardsPage(props:LeaderboardsPageProps) {
  return <Suspense fallback={<Loading/>}><LeaderboardsContent {...props}/></Suspense>;
}

async function LeaderboardsContent({searchParams}:LeaderboardsPageProps) {
  const params=await searchParams;
  const category=params.category??"goals";
  const period=params.period??"ea";
  const from=params.from;
  const to=params.to;
  let data;
  try {data=await getPublicLeaderboard(category,period,from,to);} catch {data={category,eligibility:{minimumAppearances:1},rows:[]};}
  const categories=[["goals","Goals"],["assists","Assists"],["average_rating","Average rating"],["passes","Completed passes"],["pass_accuracy","Pass accuracy"],["tackles","Tackles"],["interceptions","Interceptions"],["saves","Saves"],["man_of_the_match","Man of the Match"],["clean_sheets","Clean sheets"]];
  const value=(row:(typeof data.rows)[number])=>{
    if(category==="assists")return row.assists??"—";
    if(category==="average_rating")return row.averageRating??"—";
    if(category==="passes")return row.passes??"—";
    if(category==="pass_accuracy")return row.passAccuracy==null?"—":`${row.passAccuracy}%`;
    if(category==="tackles")return row.tackles??"—";
    if(category==="interceptions")return row.interceptions??"—";
    if(category==="saves")return row.saves??"—";
    if(category==="man_of_the_match")return row.manOfTheMatch??"—";
    if(category==="clean_sheets")return row.cleanSheets??"—";
    return row.goals??"—";
  };
  return <div className="mx-auto max-w-[1180px] px-4 py-8 lg:px-6"><div className="mb-6"><div className="text-xs uppercase tracking-[0.22em] text-[#d7b84a]">Competition</div><h1 className="mt-1 text-3xl font-bold">Leaderboards</h1></div>
    <div className="mb-5 flex gap-2 overflow-x-auto">{categories.map(([key,label])=><Link key={key} href={`/leaderboards?category=${key}&period=${encodeURIComponent(period)}${from?"&from="+encodeURIComponent(from):""}${to?"&to="+encodeURIComponent(to):""}`} className={`whitespace-nowrap rounded-md border px-3 py-2 text-xs ${category===key?"border-[#d7b84a]/40 bg-[#d7b84a]/10 text-[#e4ca67]":"border-white/10 text-[#aaa] hover:text-white"}`}>{label}</Link>)}</div>
    <form className="mb-4 flex flex-wrap items-end gap-3 border border-white/8 bg-[#17181a] p-3">
      <label className="text-xs text-[#777b80]">Source / period
        <select name="period" defaultValue={period} className="mt-2 block h-9 rounded-sm border border-white/10 bg-[#101113] px-3 text-sm text-white">
          <option value="ea">EA cumulative totals</option><option value="all">All archived matches</option>
          <option value="current_week">Current week</option><option value="previous_week">Previous week</option>
          <option value="current_month">Current month</option><option value="previous_month">Previous month</option><option value="custom">Custom date range</option>
        </select>
      </label>
      <input type="hidden" name="category" value={category}/>
      <label className="text-xs text-[#777b80]">From<input type="date" name="from" defaultValue={from} className="mt-2 block h-9 rounded-sm border border-white/10 bg-[#101113] px-3 text-sm"/></label>
      <label className="text-xs text-[#777b80]">To<input type="date" name="to" defaultValue={to} className="mt-2 block h-9 rounded-sm border border-white/10 bg-[#101113] px-3 text-sm"/></label>
      <button className="h-9 rounded-sm bg-[#d7b84a] px-4 text-sm font-bold text-[#171717]">Apply</button>
    </form>
    <div className="mb-3 text-xs text-[#777b80]">{period==="ea"?"EA member endpoint cumulative totals; cross-club career coverage is not verified.":"Club archive match statistics."} Minimum eligibility: {data.eligibility.minimumAppearances} appearances{data.eligibility.minimumPassAttempts?` · ${data.eligibility.minimumPassAttempts} pass attempts for accuracy eligibility`:""}</div>
    <div className="border border-white/8"><table className="w-full text-left text-sm"><thead><tr className="border-b border-white/8 text-[10px] uppercase tracking-wider text-[#777b80]"><th scope="col" className="w-16 px-4 py-3">Rank</th><th scope="col" className="px-4 py-3">Player</th><th scope="col" className="px-4 py-3 text-right">{category==="pass_accuracy"?"Pass accuracy":category==="average_rating"?"Average rating":category==="saves"?"Saves":category==="tackles"?"Successful tackles":category==="interceptions"?"Interceptions":"Value"}</th><th scope="col" className="hidden px-4 py-3 text-right sm:table-cell">Appearances</th></tr></thead><tbody>{data.rows.map((row,index)=><tr key={row.id} className="border-b border-white/6 last:border-0"><td className="px-4 py-4 text-[#777b80]">{index+1}</td><th scope="row" className="px-4 py-4"><Link href={`/players/${encodeURIComponent(row.id)}`} className="hover:text-[#d7b84a]">{row.name}</Link></th><td className="px-4 py-4 text-right font-bold">{value(row)}</td><td className="hidden px-4 py-4 text-right text-[#777b80] sm:table-cell">{row.appearances}</td></tr>)}</tbody></table>{!data.rows.length&&<div className="p-8 text-center text-sm text-[#777b80]">No eligible players for this leaderboard.</div>}</div>
  </div>;
}
