"use client";

import { Card, MetricCard, PageHeader, StatusBadge } from "@/components/ui";
import { Activity, HeartPulse, LockKeyhole, Radio } from "lucide-react";
import { useLiveDashboard } from "@/lib/use-live-dashboard";

export default function HealthPage() {
  const live=useLiveDashboard("health");
  const isDemo=process.env.NODE_ENV!=="production" && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE==="true";
  const workers=(!isDemo ? live.data as unknown[]|null : null) ?? [];
  const worker=(workers[0] as Record<string,unknown>|undefined);
  const state=String(worker?.state ?? "Unavailable");
  const heartbeat=worker?.lastHeartbeatAt ? new Date(String(worker.lastHeartbeatAt)).toLocaleString("en-US",{timeZone:"America/Chicago",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}) : "Unavailable";
  return <>
    <PageHeader title="System Health" description="Current worker and lock state"/>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="Worker state" value={isDemo?"Healthy":state} detail="Current instance" icon={HeartPulse}/>
      <MetricCard label="Worker ID" value={isDemo?"railway-prod-01":String(worker?.workerId??"Unavailable")} detail={isDemo?"v1.4.0 · production":String(worker?.appVersion??"Unknown")+" · "+String(worker?.environment??"Unknown")} icon={Activity}/>
      <MetricCard label="Heartbeat" value={isDemo?"2m ago":heartbeat} detail="Latest stored heartbeat" icon={Radio}/>
      <MetricCard label="Lock owner" value={isDemo?"railway-prod-01":"Unavailable"} detail={isDemo?"Expires in 28s":"Lock owner is not exposed"} icon={LockKeyhole}/>
    </div>
    <div className="mt-5 grid gap-5 lg:grid-cols-2">
      <Card className="p-5"><h2 className="text-sm font-semibold">Runtime</h2><dl className="mt-4 grid grid-cols-2 gap-y-4 text-sm"><dt className="text-[#85898d]">Started</dt><dd>{isDemo?"Dec 18, 2026 4:14 PM CST":String(worker?.startedAt??"Unavailable")}</dd><dt className="text-[#85898d]">Polling mode</dt><dd>{isDemo?<><StatusBadge state="healthy"/> ACTIVE</>:String(worker?.pollingMode??"Unavailable")}</dd><dt className="text-[#85898d]">Consecutive failures</dt><dd>{isDemo?"0":String(worker?.consecutivePollingFailures??"Unavailable")}</dd><dt className="text-[#85898d]">Publishing</dt><dd>{isDemo?"Enabled":typeof worker?.publishingEnabled==="boolean"?(worker.publishingEnabled?"Enabled":"Disabled"):"Unavailable"}</dd><dt className="text-[#85898d]">Dry run</dt><dd>{isDemo?"No":typeof worker?.dryRun==="boolean"?(worker.dryRun?"Yes":"No"):"Unavailable"}</dd></dl></Card>
    </div>
  </>;
}
