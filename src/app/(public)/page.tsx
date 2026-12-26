import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { getPublicOverview } from "@/lib/public-data";
import { PublicPerformanceChart } from "@/components/public-performance-chart";

export const metadata: Metadata = {
  title: "Club overview",
  description: "Fr3sh FC club record, current division, recent form and latest match.",
};

export default async function HomePage({searchParams}:{searchParams:Promise<{source?:string}>}) {
  const {source="ea"}=await searchParams;
  let data;
  try { data=await getPublicOverview(); } catch { data={}; }
  const totals=data.totals ?? {};
  const recent=(data.recentMatches ?? []).slice(0,10);
  const latest=data.latestMatch;
  const club=data.club;
  const ea=data.eaSnapshot;
  const useEa=source==="ea";
  const eaGoalsFor=ea?.goalsFor;
  const eaGoalsAgainst=ea?.goalsAgainst;
  const eaDiff=(eaGoalsFor!=null&&eaGoalsAgainst!=null)?eaGoalsFor-eaGoalsAgainst:undefined;
  const eaMatches=ea?.matchesPlayed ?? ea?.gamesPlayed;
  const eaWinPercentage=ea?.winPercentage??(eaMatches&&ea?.wins!=null&&ea.wins<=eaMatches?Number((ea.wins*100/eaMatches).toFixed(1)):undefined);
  const eaGoalsPerMatch=(eaMatches&&eaGoalsFor!=null)?Number((eaGoalsFor/eaMatches).toFixed(2)):undefined;
  const metrics=useEa?[
    ["Matches",eaMatches],["Wins",ea?.wins],["Draws",ea?.draws],["Losses",ea?.losses],
    ["Win %",eaWinPercentage==null?"—":`${eaWinPercentage}%`],
    ["Goals for",eaGoalsFor],["Goals against",eaGoalsAgainst],["Goal diff",eaDiff],
    ["Goals / match",eaGoalsPerMatch],["Skill",ea?.skillRating],["Promotions",ea?.promotions],["Relegations",ea?.relegations],
  ]:[
    ["Matches",totals.matchesPlayed],["Wins",totals.wins],["Draws",totals.draws],["Losses",totals.losses],
    ["Win %",totals.winPercentage==null?"—":`${totals.winPercentage}%`],
    ["Goals for",totals.goalsFor],["Goals against",totals.goalsAgainst],["Goal diff",totals.goalDifference],
  ];
  const form=recent.slice(0,10).map(m=>m.result==="win"?"W":m.result==="draw"?"D":"L");

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-8 lg:px-6">
      <section className="flex flex-wrap items-end justify-between gap-5 border-b border-white/8 pb-6">
        <div className="flex items-center gap-4">
          <Image src="/crest.webp" alt="Fr3sh FC crest" width={76} height={76} className="object-contain"/>
          <div><div className="text-xs uppercase tracking-[0.22em] text-[#d7b84a]">Club overview</div><h1 className="mt-1 text-3xl font-bold tracking-tight">{club?.name ?? "Fr3sh FC"}</h1><p className="mt-1 text-sm text-[#96999d]">Established {club?.established ?? 2023} · {club?.platform ?? "EA Sports FC Clubs"}</p></div>
        </div>
        <div className="flex items-center gap-3"><div className="text-right"><div className="text-[10px] uppercase tracking-wider text-[#777b80]">Current division</div><div className="mt-1 text-sm font-semibold">{data.division?.label??(data.division?.division ? `Division ${data.division.division}`:"Not verified")}</div><div className="mt-1 text-xs text-[#777b80]">Highest verified: {data.highestDivision??"Unavailable"}</div></div><a href="https://x.com/fr3shfc" target="_blank" rel="noreferrer" className="rounded-md border border-white/10 px-3 py-2 text-xs text-[#aaa] hover:border-[#d7b84a]/40 hover:text-white">Official X</a></div>
      </section>

      {data.eaSnapshot&&<section className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-white/8 pb-3 text-xs text-[#777b80]" aria-label="EA-reported club snapshot">
        <span className="font-semibold text-[#d7b84a]">EA-reported snapshot</span>
        {data.eaSnapshot.skillRating!=null&&<span>Skill {data.eaSnapshot.skillRating}</span>}
        {data.eaSnapshot.promotions!=null&&<span>Promotions {data.eaSnapshot.promotions}</span>}
        {data.eaSnapshot.relegations!=null&&<span>Relegations {data.eaSnapshot.relegations}</span>}
        <span>Club archive totals are separate</span>
      </section>}

      <section className="flex items-center justify-between border-b border-white/8 py-3">
        <div className="text-xs text-[#777b80]">{useEa?"EA cumulative totals":"Locally archived match totals"}{useEa&&ea?.observedAt?` · Updated ${new Date(ea.observedAt).toLocaleString("en-US",{timeZone:"America/Chicago",dateStyle:"medium",timeStyle:"short"})}`:""}</div>
        <div className="flex gap-1 rounded-md border border-white/8 p-1"><Link href="/" className={`rounded-sm px-3 py-1.5 text-xs ${useEa?"bg-[#d7b84a] text-[#171717]":"text-[#aaa] hover:text-white"}`}>Overall</Link><Link href="/?source=archive" className={`rounded-sm px-3 py-1.5 text-xs ${!useEa?"bg-[#d7b84a] text-[#171717]":"text-[#aaa] hover:text-white"}`}>Club archive</Link></div>
      </section>
      <section className={`grid grid-cols-2 border-b border-white/8 sm:grid-cols-4 ${useEa?"lg:grid-cols-12":"lg:grid-cols-8"}`} aria-label="Club statistics">
        {metrics.map(([label,value])=>(
          <div key={label} className="border-r border-white/8 px-3 py-5 last:border-r-0"><div className="text-[10px] uppercase tracking-wider text-[#777b80]">{label}</div><div className="mt-2 text-xl font-semibold">{value ?? "—"}</div></div>
        ))}
      </section>

      {data.spotlight&&<><p className="mt-5 text-xs text-[#777b80]">EA cumulative leaders · archive-based session and weekly awards</p><section className="mt-2 grid gap-px overflow-hidden border border-white/8 bg-white/8 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ["Top scorer",data.spotlight.topScorer],
          ["Top assister",data.spotlight.topAssister],
          ["Highest rating",data.spotlight.highestRating],
          ["Man of the Session",data.spotlight.manOfTheSession],
          ["Man of the Week",data.spotlight.manOfTheWeek],
        ].map(([label,player])=>{
          const p=player as {playerId:string;name:string;value?:number};
          return <div key={label as string} className="bg-[#17181a] px-4 py-4"><div className="text-[10px] uppercase tracking-wider text-[#777b80]">{label as string}</div>{p?<Link href={`/players/${encodeURIComponent(p.playerId)}`} className="mt-2 flex items-baseline justify-between hover:text-[#d7b84a]"><strong>{p.name}</strong>{p.value!=null&&<span className="text-sm">{p.value}</span>}</Link>:<div className="mt-2 text-sm text-[#777b80]">Unavailable</div>}</div>;
        })}
      </section></>}

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        <section className="border border-white/8 bg-[#17181a] p-5">
          <div className="flex items-center justify-between"><div><h2 className="text-sm font-semibold">Recent form</h2><p className="mt-1 text-xs text-[#777b80]">Most recent 10 archived matches</p></div><span className="text-xs text-[#777b80]">{latest?.completedAt?new Date(latest.completedAt).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}):"No data"}</span></div>
          <div className="mt-5 flex flex-wrap gap-2" aria-label={`Recent form: ${form.join(", ")}`}>
            {form.length?form.map((result,index)=><span key={index} className={`flex h-8 w-8 items-center justify-center rounded-sm text-xs font-bold ${result==="W"?"bg-green-500/15 text-green-400":result==="D"?"bg-white/8 text-[#aaa]":"bg-red-500/15 text-red-400"}`}>{result}</span>):<span className="text-sm text-[#777b80]">No recent form available.</span>}
          </div>
          <div className="mt-6"><h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#777b80]">Goals trend</h3><PublicPerformanceChart rows={recent}/></div>
        </section>

        <section className="border border-white/8 bg-[#17181a] p-5">
          <div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Latest match</h2>{latest&&<span className={`text-xs font-bold ${latest.result==="win"?"text-green-400":latest.result==="draw"?"text-[#aaa]":"text-red-400"}`}>{latest.result?.toUpperCase()}</span>}</div>
          {latest?<Link href={`/matches/${encodeURIComponent(latest.id ?? "")}`} className="mt-5 block">
            <div className="text-xs text-[#777b80]">{latest.completedAtChicago?new Date(latest.completedAtChicago).toLocaleString("en-US",{timeZone:"America/Chicago",month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"}):latest.completedAt?new Date(latest.completedAt).toLocaleString("en-US",{timeZone:"America/Chicago",month:"short",day:"numeric",year:"numeric"}):"Date unavailable"} · {latest.competitionType}</div>
            <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center text-center"><div className="text-sm font-semibold">Fr3sh FC</div><div className="px-4 text-3xl font-bold">{latest.clubScore}<span className="mx-2 text-[#777]">–</span>{latest.opponentScore}</div><div className="text-sm font-semibold">{latest.opponentName}</div></div>
            <div className="mt-5 text-xs text-[#d7b84a]">View match breakdown →</div>
          </Link>:<p className="mt-5 text-sm text-[#777b80]">Latest match unavailable.</p>}
        </section>
      </div>

      <section className="mt-6 border border-white/8">
        <div className="flex items-center justify-between border-b border-white/8 px-4 py-4"><h2 className="text-sm font-semibold">Recent matches</h2><Link href="/matches" className="text-xs text-[#d7b84a]">Match archive →</Link></div>
        <div className="divide-y divide-white/6">
          {recent.map(match=><Link key={match.id} href={`/matches/${encodeURIComponent(match.id)}`} className="grid grid-cols-[92px_1fr_70px_90px] items-center px-4 py-3 text-sm hover:bg-white/[0.025] md:grid-cols-[120px_1fr_80px_130px]">
            <span className="text-xs text-[#777b80]">{new Date(match.completed_at_chicago||match.completed_at).toLocaleDateString("en-US",{timeZone:"America/Chicago",month:"short",day:"numeric"})}</span><span className="font-medium">{match.opponent_name}</span><span className={`text-center text-xs font-bold ${match.result==="win"?"text-green-400":match.result==="draw"?"text-[#aaa]":"text-red-400"}`}>{match.club_score}–{match.opponent_score}</span><span className="text-right text-xs text-[#777b80]">{match.competition_type}</span>
          </Link>)}
          {!recent.length&&<div className="p-5 text-sm text-[#777b80]">No archived matches are available.</div>}
        </div>
      </section>
      <div className="mt-4 text-right text-[11px] text-[#686b6f]">Latest available football data: {data.latestDataAt?new Date(data.latestDataAt).toLocaleString("en-US",{dateStyle:"medium",timeStyle:"short"}):"Unavailable"}</div>
    </div>
  );
}