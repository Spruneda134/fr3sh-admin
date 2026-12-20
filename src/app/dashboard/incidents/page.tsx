"use client";

import { PlaceholderPage } from "@/components/placeholder-page";
import { StatusBadge } from "@/components/ui";
import { useLiveDashboard } from "@/lib/use-live-dashboard";

export default function IncidentsPage() {
  const live=useLiveDashboard("incidents");
  const isDemo=process.env.NODE_ENV!=="production" && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE==="true";
  const items=( !isDemo ? live.data as Array<Record<string,unknown>>|null : null)?.map(i=>[
    <StatusBadge key={String(i.id)} state={String(i.severity??"disabled")}/>,
    String(i.title??"Unknown"),String(i.service??"Unknown"),String(i.firstOccurrenceAt??"Unavailable"),
    i.resolutionAt ? "Resolved" : "Active",String(i.status??"unknown"),
  ]) ?? [];
  const demoRows=[[<StatusBadge key="severity-high" state="high"/>, "Persistent match coverage gap","EA","Dec 18 · 9:12 PM","38h","active"],[<StatusBadge key="severity-warning" state="warning"/>, "Elevated X media latency","X media","Dec 20 · 9:38 AM","18m","active"]];
  return <PlaceholderPage title="Incidents" description="Active and resolved operational incidents" columns={["Severity","Incident","Service","First seen","Duration","Status"]} rows={isDemo?demoRows:items}/>;
}
