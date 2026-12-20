"use client";

import { Card, MetricCard, PageHeader } from "@/components/ui";
import { Archive, RefreshCcw, ShieldCheck } from "lucide-react";
import { useLiveDashboard } from "@/lib/use-live-dashboard";

export default function IntegrityPage() {
  const live=useLiveDashboard("integrity");
  const isDemo=process.env.NODE_ENV!=="production" && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE==="true";
  const data=!isDemo?live.data as Record<string,unknown>|null:null;
  return <>
    <PageHeader title="Data Integrity" description="Match coverage and reconciliation health"/>
    <div className="grid gap-3 sm:grid-cols-3"><MetricCard label="Archived matches" value={isDemo?"4,692":String(data?.archivedMatches??"Unavailable")} detail="Confirmed stored records" icon={Archive}/><MetricCard label="Baseline matches" value={isDemo?"4,650":String(data?.baselineMatches??"Unavailable")} detail="Verified baseline" icon={ShieldCheck}/><MetricCard label="Pending matches" value={isDemo?"0":String(data?.pendingMatches??"Unavailable")} detail="Not confirmed missing" icon={RefreshCcw}/></div>
    <Card className="mt-5 overflow-hidden">{isDemo?<table className="w-full text-left text-sm"><thead><tr className="border-b border-white/8 text-xs text-[#85898d]"><th className="px-4 py-3">Metric</th><th className="px-4 py-3">Scope</th><th className="px-4 py-3">EA delta</th><th className="px-4 py-3">Archive delta</th><th className="px-4 py-3">Difference</th></tr></thead><tbody><tr className="border-b border-white/6"><td className="px-4 py-3">Matches lifetime</td><td className="px-4 py-3">Club</td><td className="px-4 py-3">+8</td><td className="px-4 py-3">+8</td><td className="px-4 py-3">0</td></tr><tr><td className="px-4 py-3">Known coverage gap</td><td className="px-4 py-3">Dec 14–15</td><td className="px-4 py-3">Unavailable</td><td className="px-4 py-3">Pending</td><td className="px-4 py-3">Not reconstructed</td></tr></tbody></table>:<p className="p-5 text-sm text-[#85898d]">EA-to-archive comparison is unavailable.</p>}</Card>
  </>;
}
