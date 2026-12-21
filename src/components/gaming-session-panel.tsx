"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui";
import { useLiveDashboard } from "@/lib/use-live-dashboard";

type SessionCommand = "start_session" | "end_session_recap";

type SessionPayload = {
  state?: { mode?: string; manualStartedAt?: string; lastAcknowledgedAt?: string };
  worker?: { state?:string; pollingMode?:string; lastSuccessfulEaPollAt?:string; lastHeartbeatAt?:string };
  session?: {
    id?: string; startAt?: string; endAt?: string; active?: boolean; matchIds?: string[];
    wins?: number; draws?: number; losses?: number; goalsFor?: number; goalsAgainst?: number;
  };
  commands?: Array<{id:string;commandType:string;status:string;requestedAt:string;acknowledgedAt?:string;detail?:string}>;
};

export function GamingSessionPanel() {
  const live=useLiveDashboard("session");
  const payload=live.data as SessionPayload|null;
  const isDemo=process.env.NODE_ENV!=="production" && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE==="true";
  const [sending,setSending]=useState(false);
  const [notice,setNotice]=useState<string|null>(null);
  const [error,setError]=useState<string|null>(null);
  const [retry,setRetry]=useState<{command:SessionCommand;key:string}|null>(null);
  const [submitted,setSubmitted]=useState<NonNullable<SessionPayload["commands"]>[number]|null>(null);

  const session=payload?.session;
  const latestStored=payload?.commands?.[0];
  const latestCommand=submitted && !payload?.commands?.some(command=>command.id===submitted.id) ? submitted : latestStored;
  const awaitingRefresh=Boolean(submitted && !payload?.commands?.some(command=>command.id===submitted.id));
  const inProgress=latestCommand?.status==="pending" || latestCommand?.status==="processing";
  const active=isDemo || Boolean(session?.active);
  const status=live.error ? "Unavailable"
    : inProgress ? latestCommand?.commandType==="start_session" ? "Starting" : "Ending"
    : latestCommand?.status==="failed" ? "Synchronization failed"
    : active ? "Active" : "Inactive";
  const refresh=live.refresh;

  useEffect(()=>{
    if (!inProgress && !awaitingRefresh) return;
    const timer=setTimeout(()=>refresh(),10_000);
    return ()=>clearTimeout(timer);
  },[inProgress,awaitingRefresh,refresh]);

  async function submit(command:SessionCommand) {
    if (command==="end_session_recap" && !window.confirm("Run a final synchronization and end the current session?")) return;
    const key=retry?.command===command ? retry.key : crypto.randomUUID();
    setRetry({command,key});
    setSending(true);
    setError(null);
    setNotice(null);
    try {
      const response=await fetch("/api/dashboard/session",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({command,idempotencyKey:key}),
      });
      const result=await response.json();
      if (!response.ok) throw new Error(typeof result.error==="string" ? result.error : "Session command failed");
      if (typeof result.id!=="string" || typeof result.status!=="string") throw new Error("Session command response was invalid");
      setRetry(null);
      setSubmitted({id:result.id,commandType:command,status:result.status,requestedAt:new Date().toISOString()});
      setNotice(`Command ${result.status==="applied" ? "applied" : "requested"}; worker status is shown below.`);
      live.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Session command failed");
    } finally { setSending(false); }
  }

  return <Card className="p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="text-sm font-semibold">Gaming session</h2><p className="mt-1 text-xs text-[#85898d]">Automatic session detection</p></div>
      <span className="text-xs font-medium">{isDemo ? "Active" : live.loading && !payload ? "Loading" : status}</span>
    </div>
    {isDemo ? <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4 text-sm">
      <div>Status: <b>Active</b></div><div>Matches: <b>8</b></div><div>Record: <b>5-2-1</b></div>
    </div> : <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
      {session?.active && <>
        <div><span className="text-[#85898d]">Started</span><div className="mt-1 font-medium">{session.startAt?new Date(session.startAt).toLocaleString("en-US",{timeZone:"America/Chicago"}):"Unavailable"}</div></div>
        <div><span className="text-[#85898d]">Matches</span><div className="mt-1 font-medium">{session.matchIds?.length ?? 0}</div></div>
        <div><span className="text-[#85898d]">Record</span><div className="mt-1 font-medium">{session.wins??0}-{session.draws??0}-{session.losses??0}</div></div>
        <div><span className="text-[#85898d]">Goals</span><div className="mt-1 font-medium">{session.goalsFor??0}-{session.goalsAgainst??0}</div></div>
      </>}
      <div><span className="text-[#85898d]">Last reported worker state</span><div className="mt-1 font-medium">{payload?.worker?.state ?? "Unavailable"}</div></div>
      <div><span className="text-[#85898d]">Last heartbeat</span><div className="mt-1 font-medium">{payload?.worker?.lastHeartbeatAt?new Date(payload.worker.lastHeartbeatAt).toLocaleString("en-US",{timeZone:"America/Chicago"}):"Unavailable"}</div></div>
      <div><span className="text-[#85898d]">Polling mode</span><div className="mt-1 font-medium">{payload?.worker?.pollingMode ?? "Unavailable"}</div></div>
      <div><span className="text-[#85898d]">Latest synchronization</span><div className="mt-1 font-medium">{payload?.worker?.lastSuccessfulEaPollAt?new Date(payload.worker.lastSuccessfulEaPollAt).toLocaleString("en-US",{timeZone:"America/Chicago"}):"Unavailable"}</div></div>
      <div><span className="text-[#85898d]">Latest command</span><div className="mt-1 font-medium">{latestCommand ? `${latestCommand.commandType}: ${latestCommand.status}` : "None"}</div></div>
      <div><span className="text-[#85898d]">Worker acknowledgement</span><div className="mt-1 font-medium">{latestCommand ? latestCommand.acknowledgedAt ? `${latestCommand.status} · ${new Date(latestCommand.acknowledgedAt).toLocaleString("en-US",{timeZone:"America/Chicago"})}` : "Awaiting worker" : "No command"}</div></div>
    </div>}
    {!isDemo && live.error && <p role="alert" className="mt-3 text-xs text-red-300">{live.error}</p>}
    {!isDemo && latestCommand?.detail && <p className="mt-3 text-xs text-[#85898d]">{latestCommand.detail}</p>}
    {!isDemo && notice && <p role="status" className="mt-3 text-xs text-[#85898d]">{notice}</p>}
    {!isDemo && error && <p role="alert" className="mt-3 text-xs text-red-300">{error}</p>}
    <div className="mt-4 flex flex-wrap gap-2">
      {active
        ? <button onClick={()=>void submit("end_session_recap")} disabled={isDemo || sending || inProgress || awaitingRefresh || !payload || Boolean(live.error)} className="rounded-md border border-white/10 px-3 py-2 text-xs disabled:opacity-50">End session &amp; recap</button>
        : <button onClick={()=>void submit("start_session")} disabled={isDemo || sending || inProgress || awaitingRefresh || !payload || Boolean(live.error)} className="rounded-md bg-[#d7b84a] px-3 py-2 text-xs font-semibold text-[#171717] disabled:opacity-50">Start session</button>}
    </div>
  </Card>;
}
