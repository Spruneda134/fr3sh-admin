"use client";

import { PlaceholderPage } from "@/components/placeholder-page";
import { Card, PageHeader, StatusBadge } from "@/components/ui";
import { useLiveDashboard } from "@/lib/use-live-dashboard";

function PerformanceReport({title,report}:{title:string;report:Record<string,unknown>}) {
  const ranking=Array.isArray(report.performance)?report.performance as Array<Record<string,unknown>>:[];
  const standings=Array.isArray(report.standings)?report.standings as Array<Record<string,unknown>>:[];
  const fields:[string,string][]=[
    ["averageRating","Average rating"],["goals","Goals"],["assists","Assists"],["passes","Successful passes"],
    ["passAttempts","Attempted passes"],["passingAccuracy","Passing accuracy (%)"],["tackles","Successful tackles"],
    ["saves","Saves"],["cleanSheets","Clean sheets"],["motm","Man of the Match"],
  ];
  return <Card className="p-5">
    <h2 className="text-sm font-semibold">{title}</h2>
    {ranking.length ? <div className="mt-3 divide-y divide-white/6">
      {ranking.map((player,index)=>{
        const components=player.components && typeof player.components==="object"?player.components as Record<string,unknown>:{};
        const stats=player.statistics && typeof player.statistics==="object"?player.statistics as Record<string,unknown>:{};
        return <details key={String(player.playerId??index)} className="py-2 text-sm">
          <summary className="cursor-pointer"><b>{index+1}. {String(player.name??"Unknown")}</b> · {String(player.score??"—")} points{index===0?" · Overall winner":""}</summary>
          <p className="mt-2 text-xs text-[#85898d]">Score: 40% rating, 35% position contribution, 15% consistency and participation, 10% Man of the Match.</p>
          <div className="mt-2 grid gap-1 text-xs text-[#b3b6b9] sm:grid-cols-2">
            <div>Positions: {String(components.position??"Unknown")}</div>
            <div>Appearances: {String(components.appearances??"—")}</div>
            {fields.map(([key,label])=><div key={key}>{label}: {stats[key] == null ? "Unavailable" : String(stats[key])}</div>)}
            <div>Rating component: {String(components.averageRating??"—")}</div>
            <div>Position contribution: {String(components.positionContribution??"—")}</div>
            <div>Consistency and participation: {String(components.consistencyParticipation??"—")}</div>
            <div>Man of the Match component: {String(components.manOfTheMatch??"—")}</div>
          </div>
        </details>;
      })}
    </div>:<p className="mt-3 text-xs text-[#85898d]">No finalized overall award is available; historical evidence or eligible appearances may be insufficient.</p>}
    {standings.length>0 && <details className="mt-3 text-xs text-[#b3b6b9]"><summary className="cursor-pointer">Complete standout categories</summary>
      <ul className="mt-2 space-y-1">{standings.map((leader,index)=><li key={String(leader.category??index)}>
        {String(leader.category??"Unknown")}: {Array.isArray(leader.names)?leader.names.join(" & "):"Unavailable"} ({String(leader.value??"—")})
      </li>)}</ul>
    </details>}
  </Card>;
}

export default function ReportsPage() {
  const live=useLiveDashboard("reports");
  const isDemo=process.env.NODE_ENV!=="production" && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE==="true";
  const payload=!isDemo?live.data as {sessions?:Array<Record<string,unknown>>;weekly?:Array<Record<string,unknown>>}|null:null;
  const liveRows=(payload?.sessions??[]).map(session=>{
    const wins=String(session.wins??0);
    const draws=String(session.draws??0);
    const losses=String(session.losses??0);
    const status=session.recapQueued?"degraded":"healthy";
    return [
      String(session.startAt??"Unknown"),
      "Unavailable",
      `${wins}-${draws}-${losses}`,
      session.coverageIncomplete?"Pending gap":"Complete",
      <StatusBadge key={String(session.id)} state={status}/>,
      "Stored",
    ];
  });
  const demoRows=[
    ["Dec 14-20 session","8","5-2-1","Complete",<StatusBadge key="report-session" state="healthy"/>,"Published"],
    ["Week of Dec 14","24","14-6-4","Complete",<StatusBadge key="report-week" state="healthy"/>,"Published"],
  ];
  return <>
    <PageHeader title="Reports" description="Finalized session and weekly recap state" />
    <PlaceholderPage title="" description="Session recaps and weekly recap state" columns={["Period","Matches","Record","Coverage","Team recap","Standout"]} rows={isDemo?demoRows:liveRows}/>
    {!isDemo && <div className="mt-5 grid gap-5 xl:grid-cols-2">
      {(payload?.sessions??[]).slice(0,8).map(session=><PerformanceReport key={String(session.id)} title={`Session performance · ${String(session.startAt??"Unknown")}`} report={session}/>)}
      {(payload?.weekly??[]).slice(0,8).map(week=><PerformanceReport key={String(week.weekKey)} title={`Weekly performance · ${String(week.weekKey??"Unknown")}`} report={week}/>)}
    </div>}
  </>;
}
