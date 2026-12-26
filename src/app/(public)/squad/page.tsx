import Link from "next/link";
import type { Metadata } from "next";
import { getPublicPlayers } from "@/lib/public-data";

export const metadata: Metadata={title:"Squad",description:"Fr3sh FC player directory based on archived match appearances."};

export default async function SquadPage({searchParams}:{searchParams:Promise<{search?:string}>}) {
  const {search}=await searchParams;
  let payload;
  try {payload=await getPublicPlayers(search);} catch {payload={players:[],total:0};}
  return <div className="mx-auto max-w-[1180px] px-4 py-8 lg:px-6">
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><div className="text-xs uppercase tracking-[0.22em] text-[#d7b84a]">Roster</div><h1 className="mt-1 text-3xl font-bold">Squad</h1></div><form><label htmlFor="player-search" className="sr-only">Search players</label><input id="player-search" name="search" defaultValue={search} placeholder="Search player" className="h-10 rounded-sm border border-white/10 bg-[#17181a] px-3 text-sm outline-none focus:border-[#d7b84a]/60"/></form></div>
    <div className="overflow-x-auto border border-white/8"><table className="w-full min-w-[680px] text-left text-sm"><thead><tr className="border-b border-white/8 text-[10px] uppercase tracking-wider text-[#777b80]"><th scope="col" className="px-4 py-3">Player</th><th scope="col" className="px-4 py-3">Appearances</th><th scope="col" className="px-4 py-3">Goals</th><th scope="col" className="px-4 py-3">Assists</th><th scope="col" className="px-4 py-3">Avg rating</th><th scope="col" className="px-4 py-3">MOTM</th></tr></thead><tbody>{payload.players.map(player=><tr key={player.id} className="border-b border-white/6 last:border-0 hover:bg-white/[0.025]"><th scope="row" className="px-4 py-4"><Link href={`/players/${encodeURIComponent(player.id)}`} className="font-semibold hover:text-[#d7b84a]"><span className="mr-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/8 text-xs">{player.name.split(/\s+/).map(p=>p[0]).join("").slice(0,2).toUpperCase()}</span>{player.name}</Link></th><td className="px-4 py-4">{player.appearances??"—"}</td><td className="px-4 py-4">{player.goals??"—"}</td><td className="px-4 py-4">{player.assists??"—"}</td><td className="px-4 py-4">{player.averageRating??"—"}</td><td className="px-4 py-4">{player.manOfTheMatch??"—"}</td></tr>)}</tbody></table>{!payload.players.length&&<div className="p-8 text-center text-sm text-[#777b80]">No players match this search.</div>}</div>
    <p className="mt-3 text-xs text-[#686b6f]">Statistics are calculated from locally archived matches, not a complete EA career history.</p>
  </div>;
}
