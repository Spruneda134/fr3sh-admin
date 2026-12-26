import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getPublicMatches } from "@/lib/public-data";
import Loading from "../loading";

export const metadata: Metadata = { title:"Match center", description:"Search and filter the Fr3sh FC archived match history." };

type MatchesPageProps = {searchParams:Promise<{search?:string;competition?:string;result?:string;from?:string;to?:string;sort?:string;page?:string}>};

export default function MatchesPage(props:MatchesPageProps) {
  return <Suspense fallback={<Loading/>}><MatchesContent {...props}/></Suspense>;
}

async function MatchesContent({searchParams}:MatchesPageProps) {
  const params=await searchParams;
  const page=Math.max(1,Number(params.page||1)||1);
  let payload;
  try { payload=await getPublicMatches({search:params.search,competition:params.competition,result:params.result,sort:params.sort,from:params.from,to:params.to,limit:25,offset:(page-1)*25}); }
  catch { payload={matches:[],total:0,limit:25,offset:0}; }
  const makeHref=(changes:Record<string,string|undefined>)=>{
    const next={search:params.search,competition:params.competition,result:params.result,from:params.from,to:params.to,sort:params.sort,page:String(page),...changes};
    const q=new URLSearchParams();
    Object.entries(next).forEach(([k,v])=>{if(v&&!(k==="page"&&v==="1"))q.set(k,v)});
    return `/matches${q.size?"?"+q.toString():""}`;
  };
  return <div className="mx-auto max-w-[1180px] px-4 py-8 lg:px-6">
    <div className="mb-6"><div className="text-xs uppercase tracking-[0.22em] text-[#d7b84a]">Archive</div><h1 className="mt-1 text-3xl font-bold">Match center</h1></div>
    <form className="mb-5 grid gap-3 border border-white/8 bg-[#17181a] p-3 md:grid-cols-[1fr_150px_120px_140px_140px_130px_auto]" role="search">
      <label className="sr-only" htmlFor="search">Search opponent</label><input id="search" name="search" defaultValue={params.search} placeholder="Search opponent" className="h-10 rounded-sm border border-white/10 bg-[#101113] px-3 text-sm outline-none focus:border-[#d7b84a]/60"/>
      <label className="sr-only" htmlFor="competition">Competition</label><select id="competition" name="competition" defaultValue={params.competition||""} className="h-10 rounded-sm border border-white/10 bg-[#101113] px-3 text-sm"><option value="">All competitions</option><option>league</option><option>playoff</option><option>friendly</option></select>
      <label className="sr-only" htmlFor="result">Result</label><select id="result" name="result" defaultValue={params.result||""} className="h-10 rounded-sm border border-white/10 bg-[#101113] px-3 text-sm"><option value="">All results</option><option value="win">Wins</option><option value="draw">Draws</option><option value="loss">Losses</option></select>
      <label className="sr-only" htmlFor="from">From date</label><input id="from" name="from" type="date" defaultValue={params.from} className="h-10 rounded-sm border border-white/10 bg-[#101113] px-3 text-sm"/>
      <label className="sr-only" htmlFor="to">To date</label><input id="to" name="to" type="date" defaultValue={params.to} className="h-10 rounded-sm border border-white/10 bg-[#101113] px-3 text-sm"/>
      <label className="sr-only" htmlFor="sort">Sort</label><select id="sort" name="sort" defaultValue={params.sort||"date_desc"} className="h-10 rounded-sm border border-white/10 bg-[#101113] px-3 text-sm"><option value="date_desc">Newest</option><option value="date_asc">Oldest</option><option value="score_desc">Largest win</option></select>
      <button className="h-10 rounded-sm bg-[#d7b84a] px-4 text-sm font-bold text-[#171717]">Filter</button>
    </form>
    <div className="border border-white/8">
      <div className="hidden grid-cols-[120px_1fr_90px_120px_100px] border-b border-white/8 px-4 py-3 text-[10px] uppercase tracking-wider text-[#777b80] md:grid"><span>Date</span><span>Opponent</span><span>Score</span><span>Competition</span><span>Result</span></div>
      {payload.matches.map(match=><Link key={match.id} href={`/matches/${encodeURIComponent(match.id)}`} className="grid grid-cols-[88px_1fr_70px] items-center px-4 py-4 text-sm hover:bg-white/[0.025] md:grid-cols-[120px_1fr_90px_120px_100px]">
        <span className="text-xs text-[#777b80]">{new Date(match.completedAt).toLocaleDateString("en-US",{timeZone:"America/Chicago",month:"short",day:"numeric",year:"2-digit"})}</span><span className="font-semibold">{match.opponentName}</span><span className="text-center font-bold">{match.clubScore}–{match.opponentScore}</span><span className="hidden text-xs text-[#777b80] md:block">{match.competitionType}</span><span className={`hidden text-right text-xs font-bold md:block ${match.result==="win"?"text-green-400":match.result==="draw"?"text-[#aaa]":"text-red-400"}`}>{match.result==="win"?"WIN":match.result==="draw"?"DRAW":"LOSS"}</span>
      </Link>)}
      {!payload.matches.length&&<div className="p-8 text-center text-sm text-[#777b80]">No matches match this archive filter.</div>}
    </div>
    <div className="mt-4 flex items-center justify-between text-xs text-[#777b80]"><span>{payload.total} recorded matches</span><div className="flex gap-2">{page>1&&<Link href={makeHref({page:String(page-1)})} className="border border-white/10 px-3 py-2 hover:text-white">Previous</Link>}<Link href={makeHref({page:String(page+1)})} className={`border border-white/10 px-3 py-2 hover:text-white ${page*25>=payload.total?"pointer-events-none opacity-40":""}`}>Next</Link></div></div>
  </div>;
}
