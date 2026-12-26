import Link from "next/link";
import type { Metadata } from "next";
import { getPublicLeaderboard } from "@/lib/public-data";

export const metadata:Metadata={title:"Leaderboards",description:"Fr3sh FC archived statistical leaderboards."};

export default async function LeaderboardsPage({searchParams}:{searchParams:Promise<{category?:string}>}) {
  const {category="goals"}=await searchParams;
  let data;
  try {data=await getPublicLeaderboard(category);} catch {data={category,eligibility:{minimumAppearances:1},rows:[]};}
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
    <div className="mb-5 flex gap-2 overflow-x-auto">{categories.map(([key,label])=><Link key={key} href={`/leaderboards?category=${key}`} className={`whitespace-nowrap rounded-md border px-3 py-2 text-xs ${category===key?"border-[#d7b84a]/40 bg-[#d7b84a]/10 text-[#e4ca67]":"border-white/10 text-[#aaa] hover:text-white"}`}>{label}</Link>)}</div>
    <div className="mb-3 text-xs text-[#777b80]">Minimum eligibility: {data.eligibility.minimumAppearances} appearances{data.eligibility.minimumPassAttempts?` · ${data.eligibility.minimumPassAttempts} pass attempts for accuracy eligibility`:""}</div>
    <div className="border border-white/8"><table className="w-full text-left text-sm"><thead><tr className="border-b border-white/8 text-[10px] uppercase tracking-wider text-[#777b80]"><th scope="col" className="w-16 px-4 py-3">Rank</th><th scope="col" className="px-4 py-3">Player</th><th scope="col" className="px-4 py-3 text-right">Value</th><th scope="col" className="hidden px-4 py-3 text-right sm:table-cell">Appearances</th></tr></thead><tbody>{data.rows.map((row,index)=><tr key={row.id} className="border-b border-white/6 last:border-0"><td className="px-4 py-4 text-[#777b80]">{index+1}</td><th scope="row" className="px-4 py-4"><Link href={`/players/${encodeURIComponent(row.id)}`} className="hover:text-[#d7b84a]">{row.name}</Link></th><td className="px-4 py-4 text-right font-bold">{value(row)}</td><td className="hidden px-4 py-4 text-right text-[#777b80] sm:table-cell">{row.appearances}</td></tr>)}</tbody></table>{!data.rows.length&&<div className="p-8 text-center text-sm text-[#777b80]">No eligible players for this leaderboard.</div>}</div>
  </div>;
}
