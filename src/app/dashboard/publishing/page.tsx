"use client";

import { PlaceholderPage } from "@/components/placeholder-page";
import { StatusBadge } from "@/components/ui";
import { useLiveDashboard } from "@/lib/use-live-dashboard";

export default function PublishingPage() {
  const live=useLiveDashboard("publishing",{limit:50,offset:0});
  const isDemo=process.env.NODE_ENV!=="production" && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE==="true";
  const payload=(!isDemo ? live.data as {items?:Array<Record<string,unknown>>}|null : null);
  const liveRows=(payload?.items??[]).slice(0,50).map(item=>[
    String(item.event_id??"Unknown"),
    String(item.text??""),
    <StatusBadge key={String(item.id)} state={String(item.status??"disabled")}/>,
    item.graphic_decision ? String((item.graphic_decision as Record<string,unknown>).outcome??"Unknown") : "Unknown",
    String(item.attempts??0),
    item.next_attempt_at ? String(item.next_attempt_at) : "Unavailable",
  ]);
  const demoRows=[
    ["match-result:...", "Fr3sh FC 3–1...", <StatusBadge key="pub-published" state="healthy"/>, "Published with graphic","1","Dec 20 · 9:42 AM"],
    ["session-recap:...", "This session was...", <StatusBadge key="pub-review" state="degraded"/>, "Text only","2","Dec 20 · 8:15 AM"],
    ["weekly-recap:...", "Weekly recap...", <StatusBadge key="pub-queued" state="disabled"/>, "Unknown","0","Dec 22 · 12:00 PM"],
  ];
  return <PlaceholderPage title="Publishing" description="Queue and stored publication outcomes" columns={["Event","Text","Status","Graphic","Attempts","Scheduled"]} rows={isDemo?demoRows:liveRows}/>;
}
