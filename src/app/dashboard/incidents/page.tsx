"use client";

import { useState } from "react";
import { Card, PageHeader, StatusBadge } from "@/components/ui";
import { useLiveDashboard } from "@/lib/use-live-dashboard";

type Incident=Record<string,unknown>;

export default function IncidentsPage(){
  const [filter,setFilter]=useState("active");
  const [note,setNote]=useState<Record<string,string>>({});
  const [actionStatus,setActionStatus]=useState<string|null>(null);
  const live=useLiveDashboard("incidents",{status:filter});
  const isDemo=process.env.NODE_ENV!=="production" && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE==="true";
  const demo:Incident[]=[
    {id:"demo-1",severity:"high",title:"Match coverage gap detected",service:"EA reconciliation",status:"active",firstOccurrenceAt:"2026-12-18T22:12:00Z",occurrenceCount:3,description:"A reconciliation gap overlaps one or more reporting periods."},
    {id:"demo-2",severity:"warning",title:"Elevated X media latency",service:"X media API",status:"acknowledged",firstOccurrenceAt:"2026-12-20T15:38:00Z",occurrenceCount:1,description:"Media uploads are slower than the normal recovery window."},
  ];
  const items=isDemo?demo.filter(i=>filter==="all"||i.status===filter):(live.data as Incident[]|null)??[];
  async function mutate(id:string,action:string){
    if(isDemo){setActionStatus("Demo only: no incident was changed.");return;}
    setActionStatus(null);
    try {
      const response=await fetch("/api/dashboard/incident-action",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,action,note:note[id]})});
      if(!response.ok) {
        const body:unknown=await response.json();
        const message=body && typeof body==="object" && "error" in body && typeof body.error==="string"?body.error:"Incident action failed.";
        throw new Error(message);
      }
      setActionStatus("Incident updated."); live.refresh();
    } catch(error) {
      setActionStatus(error instanceof Error?error.message:"Incident action failed.");
    }
  }
  return <>
    <PageHeader title="Incidents" description="Operational incidents and administrator lifecycle actions"/>
    {actionStatus&&<p role="status" className="mb-4 text-sm text-[#b6b9bc]">{actionStatus}</p>}
    <div className="mb-5 flex flex-wrap gap-2">
      {["active","acknowledged","resolved","archived","all"].map(value=><button key={value} onClick={()=>setFilter(value)} className={`rounded-md border px-3 py-2 text-xs capitalize ${filter===value?"border-[#d7b84a]/40 bg-[#d7b84a]/10 text-[#dfc75f]":"border-white/10 text-[#aaaeb2]"}`}>{value==="all"?"All incidents":value}</button>)}
    </div>
    <Card className="overflow-hidden">
      {items.length?items.map(incident=><div key={String(incident.id)} className="border-b border-white/6 p-5 last:border-0">
        <div className="flex flex-wrap items-start gap-4"><StatusBadge state={String(incident.severity??"disabled")}/><div className="min-w-[220px] flex-1"><h2 className="text-sm font-semibold">{String(incident.title??"Unknown incident")}</h2><p className="mt-1 text-xs text-[#85898d]">{String(incident.service??"Unknown")} · {String(incident.occurrenceCount??1)} occurrences</p><p className="mt-2 max-w-3xl text-sm text-[#b6b9bc]">{String(incident.description??"No description")}</p></div><StatusBadge state={String(incident.status??"active")}/></div>
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <label className="min-w-[220px] flex-1 text-xs text-[#85898d]">Resolution note (optional)<input value={note[String(incident.id)]??""} onChange={e=>setNote(v=>({...v,[String(incident.id)]:e.target.value}))} className="mt-1 h-9 w-full rounded-md border border-white/8 bg-transparent px-3 text-sm text-white outline-none" placeholder="Recorded for the audit trail"/></label>
          {String(incident.status)==="active"&&<button onClick={()=>mutate(String(incident.id),"acknowledged")} className="rounded-md border border-white/10 px-3 py-2 text-xs">Acknowledge</button>}
          {String(incident.status)!=="resolved"&&String(incident.status)!=="archived"&&<button onClick={()=>mutate(String(incident.id),"resolved")} className="rounded-md border border-green-500/25 px-3 py-2 text-xs text-green-400">Resolve</button>}
          {String(incident.status)==="resolved"&&<><button onClick={()=>mutate(String(incident.id),"archived")} className="rounded-md border border-white/10 px-3 py-2 text-xs">Archive</button><button onClick={()=>mutate(String(incident.id),"reopened")} className="rounded-md border border-amber-500/25 px-3 py-2 text-xs text-amber-300">Reopen</button></>}
          {String(incident.status)==="archived"&&<button onClick={()=>mutate(String(incident.id),"reopened")} className="rounded-md border border-amber-500/25 px-3 py-2 text-xs text-amber-300">Reopen</button>}
        </div>
      </div>):<div className="p-8 text-center text-sm text-[#85898d]">{live.loading&&!isDemo?"Loading incidents...":"No incidents in this state."}</div>}
    </Card>
  </>;
}
