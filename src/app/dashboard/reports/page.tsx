"use client";

import { PlaceholderPage } from "@/components/placeholder-page";
import { Card, PageHeader, StatusBadge } from "@/components/ui";
import { useLiveDashboard } from "@/lib/use-live-dashboard";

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
      {(payload?.sessions??[]).slice(0,8).map(session=> {
        const ranking=Array.isArray(session.performance)?session.performance as Array<Record<string,unknown>>:[];
        return <Card key={String(session.id)} className="p-5">
          <h2 className="text-sm font-semibold">Session performance · {String(session.startAt??"Unknown")}</h2>
          {ranking.length ? <div className="mt-3 divide-y divide-white/6">{ranking.slice(0,10).map((player,index)=><div key={String(player.playerId)} className="flex items-center py-2 text-sm"><span className="w-8 text-[#85898d]">{index+1}</span><b className="flex-1">{String(player.name??"Unknown")}</b><span>{String(player.score??"—")}</span></div>)}</div>:<p className="mt-3 text-xs text-[#85898d]">No finalized overall performance ranking available.</p>}
          {session.standings != null ? <pre className="mt-3 max-h-40 overflow-auto text-[10px] text-[#85898d]">{JSON.stringify(session.standings,null,2) || "{}"}</pre> : null}
        </Card>;
      })}
    </div>}
  </>;
}
