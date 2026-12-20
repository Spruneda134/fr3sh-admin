"use client";

import { Card, PageHeader } from "@/components/ui";
import { useLiveDashboard } from "@/lib/use-live-dashboard";

export default function SettingsPage() {
  const live=useLiveDashboard("settings");
  const isDemo=process.env.NODE_ENV!=="production" && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE==="true";
  const data=!isDemo?live.data as {club?:{name?:string;id?:string;platform?:string};worker?:Record<string,unknown>;botSettings?:Record<string,unknown>}|null:null;
  return <>
    <PageHeader title="Settings" description="Verified, non-sensitive runtime information"/>
    <Card className="p-5"><dl className="grid max-w-2xl grid-cols-2 gap-y-4 text-sm"><dt className="text-[#85898d]">Club</dt><dd>{isDemo?"Fr3sh FC":data?.club?.name??"Unavailable"}</dd><dt className="text-[#85898d]">Club identifier</dt><dd>{isDemo?"common-gen5:55725":data?.club?.id??"Unavailable"}</dd><dt className="text-[#85898d]">Environment</dt><dd>{isDemo?"production":String(data?.worker?.environment??"Unavailable")}</dd><dt className="text-[#85898d]">Publishing</dt><dd>{isDemo?"Enabled":typeof data?.worker?.publishingEnabled==="boolean"?(data.worker.publishingEnabled?"Enabled":"Disabled"):"Unavailable"}</dd><dt className="text-[#85898d]">Dry run</dt><dd>{isDemo?"No":typeof data?.worker?.dryRun==="boolean"?(data.worker.dryRun?"Yes":"No"):"Unavailable"}</dd><dt className="text-[#85898d]">Polling mode</dt><dd>{isDemo?"ACTIVE":String(data?.worker?.pollingMode??"Unavailable")}</dd><dt className="text-[#85898d]">Reporting schedule</dt><dd>Monday 12:00 PM America/Chicago</dd><dt className="text-[#85898d]">Repository</dt><dd><a className="text-[#d7b84a]" href="https://github.com/Spruneda134/fr3sh-bot">fr3sh-bot ↗</a></dd></dl></Card>
  </>;
}
