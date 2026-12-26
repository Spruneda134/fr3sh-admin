import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicMatch } from "@/lib/public-data";
import Link from "next/link";

export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata> { const {id}=await params; return {title:`Match ${id}`}; }

export default async function MatchPage({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  let data;
  try { data=await getPublicMatch(id); } catch { notFound(); }
  const match=data.match;
  if(!match) notFound();
  return <div className="mx-auto max-w-[1180px] px-4 py-8 lg:px-6">
    <div className="border border-white/8 bg-[#17181a] px-5 py-8 text-center">
      <div className="text-xs text-[#777b80]">{match.completedAtChicago?new Date(match.completedAtChicago).toLocaleString("en-US",{timeZone:"America/Chicago",dateStyle:"medium",timeStyle:"short"}):match.completedAt?new Date(match.completedAt).toLocaleString("en-US",{timeZone:"America/Chicago",dateStyle:"medium",timeStyle:"short"}):"Date unavailable"} · {match.competitionType}</div>
      <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center"><div className="text-base font-bold md:text-xl">Fr3sh FC</div><div className="px-4 text-4xl font-bold md:px-8 md:text-6xl">{match.clubScore}<span className="mx-3 text-[#777]">–</span>{match.opponentScore}</div><div className="text-base font-bold md:text-xl">{match.opponentName}</div></div>
      <div className={`mt-4 text-xs font-bold ${match.result==="win"?"text-green-400":match.result==="draw"?"text-[#aaa]":"text-red-400"}`}>{match.result?.toUpperCase()}</div>
    </div>
    <div className="mt-6 overflow-x-auto border border-white/8">
      <table className="w-full min-w-[760px] border-collapse text-left text-sm"><thead><tr className="border-b border-white/8 text-[10px] uppercase tracking-wider text-[#777b80]">{["Player","Pos","Rating","G","A","Shots","Passes","Accuracy","Tackles","INT","Saves"].map(h=><th key={h} scope="col" className="px-3 py-3">{h}</th>)}</tr></thead><tbody>{data.players.map(player=><tr key={player.id} className="border-b border-white/6 last:border-0">
        <th scope="row" className="px-3 py-3 font-medium"><Link href={`/players/${encodeURIComponent(player.id)}`} className="hover:text-[#d7b84a]">{player.preferredName||player.name}</Link>{player.accountName&&player.accountName!==player.name&&<div className="mt-1 text-[10px] text-[#777b80]">{player.accountName}</div>}{player.manOfTheMatch&&<span className="ml-2 text-[10px] text-[#d7b84a]">MOTM</span>}</th><td className="px-3 py-3 text-[#777b80]">{player.matchPosition??"—"}</td><td className="px-3 py-3">{player.rating??"—"}</td><td className="px-3 py-3">{player.goals??"—"}</td><td className="px-3 py-3">{player.assists??"—"}</td><td className="px-3 py-3">{player.shots??"—"}</td><td className="px-3 py-3">{player.completedPasses??"—"}</td><td className="px-3 py-3">{player.passAccuracy==null?"—":`${player.passAccuracy}%`}</td><td className="px-3 py-3">{player.tackles??"—"}</td><td className="px-3 py-3">{player.interceptions??"—"}</td><td className="px-3 py-3">{player.saves??"—"}</td>
      </tr>)}</tbody></table>
      {!data.players.length&&<div className="p-6 text-sm text-[#777b80]">No match-level player statistics are recorded for this match.</div>}
    </div>
  </div>;
}
