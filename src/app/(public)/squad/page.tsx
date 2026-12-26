import Link from "next/link";
import type { Metadata } from "next";
import { getPublicPlayers } from "@/lib/public-data";

export const metadata: Metadata={title:"Squad",description:"Fr3sh FC player directory using EA membership and archived match statistics."};

export default async function SquadPage({searchParams}:{searchParams:Promise<{search?:string;position?:string;sort?:string;view?:string;source?:string}>}) {
  const params=await searchParams;
  const search=params.search;
  const position=params.position;
  const sort=params.sort||"name";
  const view=params.view||"cards";
  const source=params.source==="archive"?"archive":"ea";
  let payload;
  try {payload=await getPublicPlayers(search);} catch {payload={players:[],total:0,error:"Database request failed"};}
  let players=payload.players.map(p=>source==="archive"?{...p,appearances:p.archive?.appearances,goals:p.archive?.goals,assists:p.archive?.assists,goalsPerMatch:p.archive?.goalsPerMatch,assistsPerMatch:p.archive?.assistsPerMatch,averageRating:p.archive?.averageRating}:p);
  if(position) players=players.filter(p=>(p.position||"").toLowerCase().includes(position.toLowerCase()));
  players=[...players].sort((a,b)=>{
    if(sort==="goals")return (b.goals??-1)-(a.goals??-1);
    if(sort==="assists")return (b.assists??-1)-(a.assists??-1);
    if(sort==="rating")return (b.averageRating??-1)-(a.averageRating??-1);
    if(sort==="appearances")return (b.appearances??-1)-(a.appearances??-1);
    return (a.name||"").localeCompare(b.name||"");
  });
  const positions=[...new Set(players.map(p=>p.position).filter((value):value is string=>!!value))].sort();
  return <div className="mx-auto max-w-[1180px] px-4 py-8 lg:px-6">
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><div className="text-xs uppercase tracking-[0.22em] text-[#d7b84a]">Roster</div><h1 className="mt-1 text-3xl font-bold">Squad</h1></div><span className="text-xs text-[#777b80]">{payload.total} recognized players</span></div>
    <p className="mb-3 text-xs text-[#777b80]">{source==="ea"?"EA member endpoint cumulative totals; cross-club career coverage is not verified.":"Club archive match statistics."}</p>
    <form className="mb-5 grid gap-3 border border-white/8 bg-[#17181a] p-3 sm:grid-cols-[1fr_160px_160px_120px_auto]" role="search">
      <label className="text-xs text-[#777b80]">Source<select name="source" defaultValue={source} className="mt-1 block h-10 w-full rounded-sm border border-white/10 bg-[#101113] px-3 text-sm text-white"><option value="ea">EA cumulative</option><option value="archive">Club archive</option></select></label>
      <label className="sr-only" htmlFor="player-search">Search players</label><input id="player-search" name="search" defaultValue={search} placeholder="Search character or account name" className="h-10 rounded-sm border border-white/10 bg-[#101113] px-3 text-sm"/>
      <label className="sr-only" htmlFor="position">Position</label><select id="position" name="position" defaultValue={position||""} className="h-10 rounded-sm border border-white/10 bg-[#101113] px-3 text-sm"><option value="">All positions</option>{positions.map(value=><option key={value}>{value}</option>)}</select>
      <label className="sr-only" htmlFor="sort">Sort players</label><select id="sort" name="sort" defaultValue={sort} className="h-10 rounded-sm border border-white/10 bg-[#101113] px-3 text-sm"><option value="name">Name</option><option value="appearances">Appearances</option><option value="goals">Goals</option><option value="assists">Assists</option><option value="rating">Rating</option></select>
      <label className="sr-only" htmlFor="view">View mode</label><select id="view" name="view" defaultValue={view} className="h-10 rounded-sm border border-white/10 bg-[#101113] px-3 text-sm"><option value="cards">Cards</option><option value="table">Table</option></select>
      <button className="h-10 rounded-sm bg-[#d7b84a] px-4 text-sm font-bold text-[#171717]">Apply</button>
    </form>
    {"error" in payload&&payload.error?<div role="alert" className="border border-red-500/25 bg-red-500/8 p-5 text-sm text-red-300">Player directory unavailable due to a database request failure. Please try again.</div>:
      view==="cards"?<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{players.map(player=><article key={player.id} className="border border-white/8 bg-[#17181a] p-4 transition-colors hover:border-white/16"><div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/8 text-sm font-bold">{player.name.split(/\s+/).map(p=>p[0]).join("").slice(0,2).toUpperCase()}</div><div className="min-w-0"><Link href={`/players/${encodeURIComponent(player.id)}`} className="block truncate font-semibold hover:text-[#d7b84a]">{player.name}</Link><div className="mt-1 text-xs text-[#777b80]">{player.position??"Position not recorded"} · {player.active?"Current member":"Former / archived"}</div></div></div>{player.username&&player.username!==player.name&&<div className="mt-2 text-xs text-[#777b80]">Account: {player.username}</div>}<div className="mt-4 grid grid-cols-4 border-y border-white/8"><div className="py-3"><div className="text-[10px] text-[#777b80]">Apps</div><strong>{player.appearances??"—"}</strong></div><div className="py-3"><div className="text-[10px] text-[#777b80]">Goals</div><strong>{player.goals??"—"}</strong></div><div className="py-3"><div className="text-[10px] text-[#777b80]">Assists</div><strong>{player.assists??"—"}</strong></div><div className="py-3"><div className="text-[10px] text-[#777b80]">Rating</div><strong>{player.averageRating??"—"}</strong></div></div><Link href={`/players/${encodeURIComponent(player.id)}`} className="mt-3 block text-xs text-[#d7b84a]">View player profile →</Link></article>)}</div>:
      <div className="overflow-x-auto border border-white/8"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b border-white/8 text-[10px] uppercase tracking-wider text-[#777b80]"><th scope="col" className="px-4 py-3">Player</th><th scope="col" className="px-4 py-3">Position</th><th scope="col" className="px-4 py-3">Apps</th><th scope="col" className="px-4 py-3">Goals</th><th scope="col" className="px-4 py-3">Assists</th><th scope="col" className="px-4 py-3">G/Match</th><th scope="col" className="px-4 py-3">A/Match</th><th scope="col" className="px-4 py-3">Rating</th></tr></thead><tbody>{players.map(player=><tr key={player.id} className="border-b border-white/6 last:border-0"><th scope="row" className="px-4 py-4"><Link href={`/players/${encodeURIComponent(player.id)}`} className="hover:text-[#d7b84a]">{player.name}</Link><div className="mt-1 text-xs text-[#777b80]">{player.username&&player.username!==player.name?player.username:""}</div></th><td className="px-4 py-4">{player.position??"—"}</td><td className="px-4 py-4">{player.appearances??"—"}</td><td className="px-4 py-4">{player.goals??"—"}</td><td className="px-4 py-4">{player.assists??"—"}</td><td className="px-4 py-4">{player.goalsPerMatch??"—"}</td><td className="px-4 py-4">{player.assistsPerMatch??"—"}</td><td className="px-4 py-4">{player.averageRating??"—"}</td></tr>)}</tbody></table></div>}
    {!players.length&&!("error" in payload)&&<div className="mt-5 border border-white/8 p-8 text-center text-sm text-[#777b80]">{payload.total===0?"No archived player data is currently available.":"No players match this search and filter."}</div>}
  </div>;
}
