"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Card, StatusBadge } from "@/components/ui";

type Gap = { id:string; startAt:string; endAt:string; status:string; missingMatches?:number };
type Match = { id:string; completedAt:string; opponentName:string; clubScore:number; opponentScore:number; result:string };
type Ranking = { playerId:string; name:string; score:number; rank?:number };
type Discrepancy = { scope:string; subject:string; metric:string; eaDelta:number; archivedDelta:number };
export type WeeklyReview = {
  intervalStartAt:string; intervalEndAt:string; gaps:Gap[]; matches:Match[];
  discrepancies:Discrepancy[]; teamStats:Record<string,unknown>; ranking:Ranking[];
  standings?:unknown[]; teamPost:string; standoutPost:string; graphicDigest?:string;
};
type Preview = { id:string; status:"requested"|"ready"|"rejected"; detail?:string; completedAt?:string; review?:WeeklyReview };
type Approval = { id:string; weekKey:string; status:string; detail?:string; recapStatus?:string; standoutStatus?:string };
type Issues = { gaps?:Gap[]; discrepancies?:Discrepancy[] };

export function WeeklyApprovalPanel({ weekKey, eligible, demo, reason, issues, onReview }:{
  weekKey:string; eligible:boolean; demo:boolean; reason?:string; issues?:Issues;
  onReview:(weekKey:string,review:WeeklyReview|null)=>void
}) {
  const [preview,setPreview]=useState<Preview|null>(null);
  const [approval,setApproval]=useState<Approval|null>(null);
  const [error,setError]=useState<string|null>(null);
  const [busy,setBusy]=useState(false);
  const [confirmedPreview,setConfirmedPreview]=useState<string|null>(null);
  const [loadedGraphic,setLoadedGraphic]=useState<string|null>(null);
  const [graphicError,setGraphicError]=useState<string|null>(null);
  const [regenerationId,setRegenerationId]=useState<string|null>(null);
  const key=useRef<{previewId:string;value:string}|null>(null);
  const refreshSequence=useRef(0);

  const refresh=useCallback((signal?:AbortSignal)=>{
    const sequence=++refreshSequence.current;
    return Promise.all([
      fetch(`/api/dashboard/weekly-preview?weekKey=${encodeURIComponent(weekKey)}`,{cache:"no-store",signal}),
      fetch("/api/dashboard/weekly-approvals",{cache:"no-store",signal}),
    ]).then(async ([previewResponse,approvalResponse])=>{
      if (!previewResponse.ok || !approvalResponse.ok) throw new Error("Weekly approval state is unavailable.");
      const nextPreview=await previewResponse.json() as Preview|null;
      const approvals=await approvalResponse.json() as Approval[];
      if (!Array.isArray(approvals)) throw new Error("Weekly approval state is invalid.");
      return {nextPreview,approvals};
    }).then(({nextPreview,approvals})=>{
      if (signal?.aborted || sequence!==refreshSequence.current) return;
      setPreview(nextPreview);
      setApproval(approvals.find(item=>item.weekKey===weekKey) ?? null);
    }).catch((cause:unknown)=>{
      if (!signal?.aborted && sequence===refreshSequence.current) setError(cause instanceof Error?cause.message:"Weekly approval state is unavailable.");
    });
  },[weekKey]);

  useEffect(()=>{
    if (demo) return;
    const controller=new AbortController();
    void refresh(controller.signal);
    const timer=setInterval(()=>void refresh(controller.signal),10_000);
    return ()=>{controller.abort();clearInterval(timer);};
  },[demo,refresh]);

  const review=preview?.status==="ready"?preview.review:undefined;
  useEffect(()=>{onReview(weekKey,review??null);},[weekKey,review,onReview]);
  async function submit(resource:string,body:Record<string,unknown>) {
    const regenerating=resource==="weekly-preview-regenerate";
    setBusy(true);setError(null);setConfirmedPreview(null);
    if (regenerating) {
      ++refreshSequence.current;
      setPreview(null);setLoadedGraphic(null);setGraphicError(null);setRegenerationId(null);
    }
    try {
      const response=await fetch(`/api/dashboard/${resource}`,{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),
      });
      const result=await response.json() as {id?:string;status?:string;error?:string};
      if (!response.ok) {
        if (result.error?.includes("PREVIEW_STALE")) throw new Error("Report data changed. Request and confirm a new preview.");
        throw new Error(result.error ?? "The weekly report request failed.");
      }
      if (regenerating) {
        if (!result.id || result.status!=="requested") throw new Error("The regeneration request returned an invalid response.");
        setRegenerationId(result.id);
        setPreview({id:result.id,status:"requested"});
      }
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error?cause.message:"The weekly report request failed.");
    } finally {setBusy(false);}
  }

  if (demo) return <Card className="mt-4 p-5"><h2 className="text-sm font-semibold">Weekly publication approval</h2>
    <p className="mt-2 text-xs text-[#85898d]">Approval is unavailable in demo mode.</p></Card>;

  const active=approval && ["pending","processing","queued","published"].includes(approval.status);
  const stats=review?.teamStats;
  const gaps=review?.gaps??issues?.gaps??[];
  const discrepancies=review?.discrepancies??issues?.discrepancies??[];
  return <Card className="mt-4 p-5">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h2 className="text-sm font-semibold">Weekly publication approval</h2>
        <p className="mt-1 text-xs text-amber-300">{gaps.length||discrepancies.length
          ?"Incomplete coverage: the preview and posts include available verified archived matches only."
          :"The worker must verify whether this withheld report can be reviewed."}</p>
        {reason&&<p className="mt-2 text-xs text-[#b3b6b9]">Withholding reason: {reason}</p>}
        {approval&&<p className="mt-2 text-xs">Approval: <StatusBadge state={approval.status}/>{approval.detail?` · ${approval.detail}`:""}
          {approval.recapStatus?` · Recap: ${approval.recapStatus}`:""}{approval.standoutStatus?` · Standout: ${approval.standoutStatus}`:""}</p>}
      </div>
      {eligible&&!active&&<button disabled={busy||preview?.status==="requested"} onClick={()=>void submit(preview?"weekly-preview-regenerate":"weekly-preview",{weekKey})}
        className="rounded-md border border-[#d7b84a]/30 px-3 py-2 text-xs text-[#dfc75f] disabled:opacity-40">
        {busy?"Requesting preview...":preview?"Regenerate preview":gaps.length||discrepancies.length?"Review & Approve Report":"Check review eligibility"}</button>}
    </div>
    {error&&<p role="alert" className="mt-3 text-xs text-red-300">{error}</p>}
    {regenerationId && preview?.id===regenerationId && preview.status==="ready"
      &&<p role="status" className="mt-3 text-xs text-green-300">Preview regenerated. Review both posts and the graphic before confirming.</p>}
    {preview?.status==="requested"&&<p role="status" className="mt-3 text-xs text-[#b3b6b9]">Preview requested. Waiting for the worker.</p>}
    {preview?.status==="rejected"&&<p className="mt-3 text-xs text-amber-300">Preview unavailable: {preview.detail??"The report did not pass validation."}</p>}
    {preview?.status==="ready"&&preview.completedAt&&<p className="mt-3 text-xs text-[#b3b6b9]">Preview generated: {new Date(preview.completedAt).toLocaleString()}</p>}
    <div className="mt-4 space-y-4 text-xs">
      {review&&<p><b>Reporting period:</b> {review.intervalStartAt} to {review.intervalEndAt} (exclusive)</p>}
      <div><h3 className="font-semibold">Coverage gaps to approve</h3>
        <ul className="mt-1 space-y-1 text-[#b3b6b9]">{gaps.map(gap=><li key={gap.id} className="break-words">
          {gap.id}: {gap.startAt} to {gap.endAt} · {gap.status}{gap.missingMatches!=null?` · ${gap.missingMatches} missing matches`:""}
        </li>)}</ul>{!gaps.length&&<p className="mt-1 text-[#85898d]">No overlapping gap recorded.</p>}</div>
      <div><h3 className="font-semibold">Cumulative archive discrepancies</h3>
        <ul className="mt-1 space-y-1 text-[#b3b6b9]">{discrepancies.map((item,i)=><li key={`${item.scope}-${item.subject}-${item.metric}-${i}`} className="break-words">
          {item.scope} · {item.subject} · {item.metric}: EA {item.eaDelta}, archived {item.archivedDelta}
        </li>)}</ul>{!discrepancies.length&&<p className="mt-1 text-[#85898d]">No discrepancies recorded.</p>}</div>
      {review&&<>
      <div><h3 className="font-semibold">Available verified matches ({review.matches.length})</h3>
        <ul className="mt-1 max-h-48 space-y-1 overflow-auto text-[#b3b6b9]">{review.matches.map(match=><li key={match.id} className="break-words">
          {match.completedAt} · {match.opponentName} · {match.clubScore}-{match.opponentScore} ({match.result})
        </li>)}</ul></div>
      <p><b>Team statistics:</b> {String(stats?.wins??"Unavailable")} wins, {String(stats?.draws??"Unavailable")} draws, {String(stats?.losses??"Unavailable")} losses · {String(stats?.goalsFor??"Unavailable")} scored, {String(stats?.goalsAgainst??"Unavailable")} conceded</p>
      <div><h3 className="font-semibold">Archived-match player performance ranking</h3>
        {review.ranking.length?<ol className="mt-1 max-h-48 space-y-1 overflow-auto text-[#b3b6b9]">{review.ranking.map((player,i)=>
          <li key={player.playerId} className="break-words">{player.rank??i+1}. {player.name} · {player.score} points</li>)}</ol>
          :<p className="mt-1 text-[#85898d]">No sufficiently rated player ranking is available.</p>}</div>
      <div><h3 className="font-semibold">Team recap graphic preview</h3>
        {preview && review.graphicDigest
          ? <Image unoptimized src={`/api/dashboard/weekly-preview-graphic?previewId=${encodeURIComponent(preview.id)}`}
            width={1600} height={1600} alt="Generated weekly team recap graphic"
            className="mt-2 h-auto w-full max-w-md rounded-md" onLoad={()=>{setLoadedGraphic(preview.id);setGraphicError(null);}}
            onError={()=>{setLoadedGraphic(null);setGraphicError("Unable to load the graphic. Regenerate the preview before approving.");}}/>
          : <p className="mt-1 text-amber-300">Graphic preview unavailable. Regenerate the preview before approving.</p>}
        {graphicError&&<p role="alert" className="mt-1 text-red-300">{graphicError}</p>}
      </div>
      <div className="grid gap-3 md:grid-cols-2">{[["Intended graphical team recap",review.teamPost],["Intended standalone text post",review.standoutPost]].map(([label,text])=>
        <div key={label} className="min-w-0 rounded-md border border-white/10 p-3"><h3 className="font-semibold">{label}</h3>
          <p className="mt-2 whitespace-pre-wrap break-words text-[#b3b6b9]">{text}</p></div>)}</div>
      {eligible&&!active&&<div className="space-y-3">
        <label className="flex items-start gap-2"><input type="checkbox" checked={confirmedPreview===preview?.id}
          onChange={event=>setConfirmedPreview(event.target.checked?preview?.id??null:null)}/>
          <span>I approve the displayed completeness issues and both disclosed posts based only on the matches shown.</span></label>
        <button disabled={busy||!!error||loadedGraphic!==preview?.id||confirmedPreview!==preview?.id} onClick={()=>{
          if (!preview) return;
          if (key.current?.previewId!==preview.id) key.current={previewId:preview.id,value:crypto.randomUUID()};
          void submit("weekly-approval",{previewId:preview.id,idempotencyKey:key.current.value,confirmed:true});
        }} className="rounded-md border border-[#d7b84a]/30 px-3 py-2 text-[#dfc75f] disabled:opacity-40">Queue approved report</button>
        <p className="text-[#85898d]">The worker revalidates the preview before queueing. Publication remains subject to existing controls.</p>
      </div>}
      </>}
    </div>
  </Card>;
}
