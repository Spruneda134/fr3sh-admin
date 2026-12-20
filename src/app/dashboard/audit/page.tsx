"use client";

import { PlaceholderPage } from "@/components/placeholder-page";
import { useLiveDashboard } from "@/lib/use-live-dashboard";

export default function AuditPage(){
  const live=useLiveDashboard("audit");
  const isDemo=process.env.NODE_ENV!=="production" && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE==="true";
  const payload=!isDemo?live.data as {audit?:Array<Record<string,unknown>>}|null:null;
  const liveRows=(payload?.audit??[]).map(a=>[
    String(a.createdAt??"Unavailable"),String(a.authUserId??"Unavailable"),String(a.settingKey??"Unknown"),
    String(a.previousValue??"default"),String(a.newValue??"reset"),String(a.revision??""),
  ]);
  const demoRows=[
    ["Dec 20 10:12 AM","demo-admin","BOT_ENABLED","false","true","12"],
  ];
  return <PlaceholderPage title="Audit History" description="Append-only authorized configuration changes" columns={["Timestamp","Administrator","Setting","Previous","New","Revision"]} rows={isDemo?demoRows:liveRows}/>;
}
