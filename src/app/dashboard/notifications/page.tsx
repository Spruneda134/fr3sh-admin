"use client";

import { PlaceholderPage } from "@/components/placeholder-page";
import { StatusBadge } from "@/components/ui";
import { useLiveDashboard } from "@/lib/use-live-dashboard";

export default function NotificationsPage() {
  const live=useLiveDashboard("notifications",{limit:50,offset:0});
  const isDemo=process.env.NODE_ENV!=="production" && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE==="true";
  const payload=!isDemo?live.data as {items?:Array<Record<string,unknown>>}|null:null;
  const items=(payload?.items??[]).map(n=>[
    String(n.subject??"Unknown"),String(n.notification_type??"unknown"),
    <StatusBadge key={String(n.id)} state={String(n.status==="accepted"?"healthy":n.status==="failed"?"critical":"degraded")}/>,
    String(n.attempt_count??0),String(n.created_at??"Unavailable"),n.accepted_at?"Provider accepted":"No acceptance recorded",
  ]);
  const demoRows=[
    ["Persistent match coverage gap","incident",<StatusBadge key="notif-accepted" state="healthy"/>,"1","Dec 19 · 7:18 AM","Accepted 7:18 AM"],
    ["Elevated X media latency","incident",<StatusBadge key="notif-accepted-2" state="degraded"/>,"1","Dec 20 · 9:40 AM","Accepted 9:40 AM"],
  ];
  return <PlaceholderPage title="Notifications" description="Safe notification outbox status" columns={["Subject","Type","Status","Attempts","Created","Provider acceptance"]} rows={isDemo?demoRows:items}/>;
}
