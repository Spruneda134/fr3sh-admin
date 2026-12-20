"use client";

import { PlaceholderPage } from "@/components/placeholder-page";
import { StatusBadge } from "@/components/ui";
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
  return <PlaceholderPage title="Reports" description="Session recaps and weekly recap state" columns={["Period","Matches","Record","Coverage","Team recap","Standout"]} rows={isDemo?demoRows:liveRows}/>;
}
