"use client";

import { useState } from "react";
import { Card, PageHeader, StatusBadge } from "@/components/ui";
import { useLiveDashboard } from "@/lib/use-live-dashboard";
import { GamingSessionPanel } from "@/components/gaming-session-panel";

const controls = [
  ["BOT_ENABLED","Live publishing","Publishes external X posts. Match ingestion remains active."],
  ["DRY_RUN","Dry run","Prevents external publication regardless of live publishing."],
  ["AI_GENERATION_ENABLED","AI-assisted captions","Uses configured OpenAI generation when available."],
  ["PLAYER_DEBUT_ANNOUNCEMENTS_ENABLED","Player debuts","Controls player-debut announcements."],
  ["MILESTONE_WATCH_ENABLED","Milestone watch","Controls milestone-watch announcements."],
  ["ACHIEVEMENTS_ENABLED","Achievements","Controls club and player achievements."],
  ["PROMOTION_GRAPHICS_ENABLED","Promotion graphics","Attaches verified promotion graphics."],
  ["RELEGATION_GRAPHICS_ENABLED","Relegation graphics","Attaches verified relegation graphics."],
  ["POST_SESSION_RECAPS","Session recaps","Generates session recap announcements."],
  ["POST_SESSION_STANDOUTS","Session standouts","Generates session standout announcements."],
  ["POST_WEEKLY_RECAPS","Weekly recaps","Generates Monday-Sunday weekly recaps."],
  ["POST_WEEKLY_STANDOUTS","Weekly standouts","Generates weekly standout announcements."],
  ["GRAPHICS_ENABLED","Master graphics","Master switch for graphics attachment."],
  ["OBSERVABILITY_ENABLED","Observability","Controls worker health and telemetry persistence."],
  ["NOTIFICATIONS_ENABLED","Operational notifications","Enables persisted incident notification processing."],
  ["HEALTHCHECKS_ENABLED","External heartbeat","Controls Healthchecks.io ping delivery."],
] as const;
const unavailable = new Set(["AI_GENERATION_ENABLED","OBSERVABILITY_ENABLED","NOTIFICATIONS_ENABLED","HEALTHCHECKS_ENABLED"]);

export default function ControlsPage(){
  const live=useLiveDashboard("controls");
  const isDemo=process.env.NODE_ENV!=="production" && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE==="true";
  const payload=!isDemo?live.data as {revision?:number;overrides?:Record<string,boolean>;applications?:Array<Record<string,unknown>>}|null:null;
  const application=payload?.applications?.find(a=>a.revision===payload.revision);
  const [demo,setDemo]=useState<Record<string,boolean>>({
    BOT_ENABLED:true,DRY_RUN:false,AI_GENERATION_ENABLED:false,PLAYER_DEBUT_ANNOUNCEMENTS_ENABLED:true,
    MILESTONE_WATCH_ENABLED:true,ACHIEVEMENTS_ENABLED:true,
    PROMOTION_GRAPHICS_ENABLED:false,RELEGATION_GRAPHICS_ENABLED:false,POST_SESSION_RECAPS:true,
    POST_SESSION_STANDOUTS:true,POST_WEEKLY_RECAPS:true,POST_WEEKLY_STANDOUTS:true,
    GRAPHICS_ENABLED:true,OBSERVABILITY_ENABLED:true,NOTIFICATIONS_ENABLED:true,HEALTHCHECKS_ENABLED:true,
  });
  const [saving,setSaving]=useState(false);
  const [message,setMessage]=useState<string|null>(null);
  const [numeric,setNumeric]=useState<Record<string,string>>({
    MAX_TWEETS_PER_DAY:"25",MATCH_RESULT_DAILY_RESERVE:"15",MIN_SECONDS_BETWEEN_TWEETS:"60",
    QUEUE_CHECK_INTERVAL_SECONDS:"15",MAX_PUBLISH_RETRIES:"3",MAX_TWEET_AGE_MINUTES:"360",
    INACTIVE_POLL_INTERVAL_MINUTES:"30",PEAK_POLL_INTERVAL_MINUTES:"15",ACTIVE_POLL_INTERVAL_MINUTES:"5",
    ACTIVE_SESSION_TIMEOUT_MINUTES:"60",MIN_MATCHES_FOR_SESSION_RECAP:"3",MIN_MATCHES_FOR_WEEKLY_RECAP:"1",
    WEEKLY_MIN_RATED_APPEARANCES:"5",WEEKLY_RECAP_POST_TIME:"12:00",
  });
  async function toggle(key:string,value:boolean){
    if(isDemo){ setDemo(values=>({...values,[key]:value})); return; }
    if (payload?.revision === undefined || saving) return;
    setSaving(true); setMessage(null);
    try {
      const response=await fetch("/api/dashboard/controls",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({revision:payload.revision,changes:{[key]:value}})});
      if(!response.ok) throw new Error("Change rejected or unauthorized. Refresh and retry.");
      setMessage("Change saved. Worker application is pending until acknowledged.");
      live.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Change failed.");
    } finally { setSaving(false); }
  }
  return <>
    <PageHeader title="Bot Controls" description="Validated runtime overrides; environment defaults remain authoritative"/>
    <div className="mb-5"><GamingSessionPanel /></div>
    {!isDemo && live.loading && <p role="status">Loading controls…</p>}
    {!isDemo && live.error && <p role="alert">{live.error}</p>}
    {message && <p role="status" className="mb-4 text-sm text-[#e4ca67]">{message}</p>}
    {!isDemo && payload && <p className="mb-4 text-xs text-[#85898d]">Revision {payload.revision}: {String(application?.status ?? "pending")} (last reported by a worker). {application?.detail ? String(application.detail) : ""} An override is not proof of effective publishing eligibility.</p>}
    <Card className="overflow-hidden">
      <div className="divide-y divide-white/6">{controls.map(([key,label,description])=>{
        const enabled=isDemo?demo[key]:payload?.overrides?.[key]===true;
        const unset=!isDemo && payload?.overrides?.[key]===undefined;
        const disabled=!isDemo && (saving || !payload || !!live.error || unavailable.has(key));
        return <div key={key} className="flex items-center gap-4 px-5 py-4">
          <div className="min-w-0 flex-1"><div className="text-sm font-medium">{label}</div><div className="mt-1 text-xs text-[#85898d]">{description} {!isDemo && unavailable.has(key) && "Configure through the worker environment; dashboard override is unavailable."}</div></div>
          {!isDemo && unset ? <div className="flex items-center gap-2 text-xs"><span>Environment default</span><button disabled={disabled} onClick={()=>toggle(key,false)} className="rounded border border-white/20 px-2 py-1 disabled:opacity-40">Set off</button><button disabled={disabled} onClick={()=>toggle(key,true)} className="rounded border border-white/20 px-2 py-1 disabled:opacity-40">Set on</button></div> : <><StatusBadge state={enabled?"healthy":"disabled"} /><button type="button" role="switch" aria-label={label} aria-checked={enabled} disabled={disabled} onClick={()=>toggle(key,!enabled)} className={`relative h-6 w-11 rounded-full border transition-colors disabled:opacity-40 ${enabled?"border-[#d7b84a]/40 bg-[#d7b84a]":"border-white/10 bg-[#282a2d]"}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${enabled?"translate-x-[22px]":"translate-x-0.5"}`}/></button></>}
        </div>;
      })}</div>
    </Card>
    {isDemo && <Card className="mt-5 p-5"><h2 className="text-sm font-semibold">Scheduling and publication limits (demo only)</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{Object.entries(numeric).map(([key,value])=><label key={key} className="text-xs text-[#85898d]">{key}<input value={value} onChange={e=>setNumeric({...numeric,[key]:e.target.value})} className="mt-1 h-10 w-full rounded-md border border-white/10 bg-[#111214] px-3"/></label>)}</div></Card>}
    <p className="mt-4 text-xs text-[#85898d]">Propagation interval: 60 seconds. BOT_ENABLED=false and DRY_RUN=true deployment restrictions cannot be overridden upward by the dashboard.</p>
  </>;
}
