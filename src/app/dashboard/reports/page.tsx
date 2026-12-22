"use client";

import { useCallback, useMemo, useState } from "react";
import { BarChart3, ChevronLeft, ChevronRight, Download, FileText, Search, Share2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, PageHeader, StatusBadge } from "@/components/ui";
import { useLiveDashboard } from "@/lib/use-live-dashboard";
import { reportCsv, reportIsIncomplete } from "@/lib/report-export";
import { WeeklyApprovalPanel, type WeeklyReview } from "./weekly-approval-panel";

type Player = Record<string, unknown>;
type Report = Record<string, unknown>;

const fields:[string,string][]=[
  ["averageRating","Average rating"],["goals","Goals"],["assists","Assists"],["passes","Successful passes"],
  ["passAttempts","Pass attempts"],["passingAccuracy","Passing accuracy"],["tackles","Successful tackles"],
  ["saves","Saves"],["cleanSheets","Clean sheets"],["motm","Man of the Match"],
];

const demoSessions:Report[]=[{
  id:"session-1",startAt:"2026-12-20T18:00:00Z",endAt:"2026-12-20T22:30:00Z",wins:5,draws:2,losses:1,goalsFor:24,goalsAgainst:9,coverageIncomplete:false,
  performance:[{playerId:"p1",name:"Nova",score:91,statistics:{averageRating:9.1,goals:8,assists:5,passes:42,passAttempts:48,passingAccuracy:87.5,tackles:7,saves:0,cleanSheets:3,motm:2},components:{position:"Forward",appearances:8,averageRating:18,positionContribution:24,consistencyParticipation:16,manOfTheMatch:20}}],
  standings:[{category:"Goals",names:["Nova"],value:8},{category:"Assists",names:["Atlas"],value:6}],
  modelVersion:"fr3sh-player-v2",queueStatus:"published",
}];
const demoWeekly:Report[]=[{
  weekKey:"2026-12-14",intervalStartAt:"2026-12-14T06:00:00Z",intervalEndAt:"2026-12-21T06:00:00Z",status:"queued",matchCount:24,
  wins:14,draws:6,losses:4,goalsFor:61,goalsAgainst:29,coverageIncomplete:false,
  performance:demoSessions[0].performance,standings:demoSessions[0].standings,modelVersion:"fr3sh-player-v2",
},{
  weekKey:"2026-12-07",intervalStartAt:"2026-12-07T06:00:00Z",intervalEndAt:"2026-12-14T06:00:00Z",
  status:"withheld",reason:"a recorded coverage gap overlaps the reporting interval",matchCount:3,
}];

export default function ReportsPage() {
  const live=useLiveDashboard("reports");
  const isDemo=process.env.NODE_ENV!=="production" && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE==="true";
  const [tab,setTab]=useState<"sessions"|"weekly"|"players">("sessions");
  const [period,setPeriod]=useState(0);
  const [query,setQuery]=useState("");
  const [actionStatus,setActionStatus]=useState<string|null>(null);
  const [preliminary,setPreliminary]=useState<{weekKey:string;review:WeeklyReview}|null>(null);
  const onReview=useCallback((weekKey:string,review:WeeklyReview|null)=>{
    setPreliminary(review?{weekKey,review}:null);
  },[]);

  const payload= !isDemo ? live.data as {sessions?:Report[];weekly?:Report[]}|null : null;
  const sessions=useMemo<Report[]>(()=>isDemo?demoSessions:(payload?.sessions??[]),[isDemo,payload]);
  const weekly=useMemo<Report[]>(()=>isDemo?demoWeekly:(payload?.weekly??[]),[isDemo,payload]);
  const source=useMemo(()=>tab==="sessions"?sessions:tab==="weekly"?weekly:[...sessions,...weekly],[tab,sessions,weekly]);
  const index=Math.min(period,Math.max(0,source.length-1));
  const stored=source[index];
  const selected=useMemo<Report|undefined>(()=>{
    if (!stored || !preliminary || stored.status!=="withheld" || stored.weekKey!==preliminary.weekKey) return stored;
    return {...stored,...preliminary.review.teamStats,performance:preliminary.review.ranking,
      standings:preliminary.review.standings,coverageIncomplete:true,preliminary:true};
  },[stored,preliminary]);
  const ranking=useMemo<Player[]>(()=>selected && Array.isArray(selected.performance)?selected.performance as Player[]:[],[selected]);
  const standings=selected && Array.isArray(selected.standings)?selected.standings as Player[]:[];
  const filtered=ranking.filter(player=>String(player.name??"Unknown").toLowerCase().includes(query.toLowerCase()));

  const chartData=useMemo<Array<Record<string,string|number|null>>>(()=>{
    const numberOrNull=(value:unknown)=>typeof value==="number"&&Number.isFinite(value)?value:null;
    if(tab==="players") return ranking.map(p=>({name:String(p.name??"Unknown"),rating:numberOrNull((p.statistics as Player)?.averageRating),goals:numberOrNull((p.statistics as Player)?.goals)}));
    return source.slice(0,8).reverse().map(item=>{
      const r=item===stored&&selected?selected:item;
      return {name:String(r.weekKey??r.startAt??"Unavailable"),wins:numberOrNull(r.wins),draws:numberOrNull(r.draws),losses:numberOrNull(r.losses),goalsFor:numberOrNull(r.goalsFor),goalsAgainst:numberOrNull(r.goalsAgainst)};
    });
  },[tab,ranking,source,stored,selected]);
  const topComponents=ranking[0]?.components as Player | undefined;
  const componentData=[["Rating","averageRating"],["Position","positionContribution"],["Consistency","consistencyParticipation"],["MOTM","manOfTheMatch"]]
    .map(([name,key])=>({name,value:typeof topComponents?.[key]==="number"?topComponents[key] as number:null}));
  const hasOutcomes=chartData.some(item=>tab==="players"?item.rating!==null:[item.wins,item.draws,item.losses].some(value=>value!==null));
  const hasGoals=chartData.some(item=>item.goalsFor!==null||item.goalsAgainst!==null);
  const hasComponents=componentData.some(item=>item.value!==null);

  function navigate(delta:number){setPeriod(value=>Math.max(0,Math.min(source.length-1,value+delta)));setQuery("");}
  function periodLabel(r:Report){
    if(r.weekKey) return `Week of ${String(r.weekKey)}`;
    if(r.startAt) return new Date(String(r.startAt)).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"America/Chicago"});
    return "Reporting period unavailable";
  }
  function copySummary(){
    if(!selected)return;
    const text=`Fr3sh FC · ${periodLabel(selected)}${selected.preliminary?" · Preliminary preview":""}\nRecord: ${selected.wins??"—"} wins, ${selected.draws??"—"} draws, ${selected.losses??"—"} losses\nGoals: ${selected.goalsFor??"—"} scored, ${selected.goalsAgainst??"—"} conceded\nTop player: ${ranking[0]?.name??"Unavailable"}${reportIsIncomplete(selected)?"\nIncomplete reporting period: statistics are based on available archived matches.":""}`;
    void navigator.clipboard.writeText(text).then(()=>setActionStatus("Summary copied."),()=>setActionStatus("Unable to copy the summary."));
  }
  function downloadCsv(){
    if(!selected)return;
    const blob=new Blob([reportCsv(selected,periodLabel(selected))],{type:"text/csv;charset=utf-8"});
    const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="fr3sh-fc-report.csv";a.click();URL.revokeObjectURL(url);
  }
  async function downloadPng(){
    if(!selected)return;
    const shown=ranking.slice(0,40);
    const canvas=document.createElement("canvas");canvas.width=1200;canvas.height=Math.max(675,420+shown.length*36);
    const ctx=canvas.getContext("2d");if(!ctx){setActionStatus("Unable to create the report image.");return;}
    const crest=new Image();
    try {
      await new Promise<void>((resolve,reject)=>{crest.onload=()=>resolve();crest.onerror=()=>reject(new Error("Club crest could not be loaded."));crest.src="/crest.webp";});
    } catch(error) {
      setActionStatus(error instanceof Error?error.message:"Unable to create the report image.");return;
    }
    ctx.fillStyle="#101113";ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle="#d7b84a";ctx.fillRect(0,0,1200,14);
    ctx.drawImage(crest,1060,36,80,80);
    ctx.fillStyle="#f4f1e8";ctx.font="bold 44px Arial";ctx.fillText("Fr3sh FC Performance Report",56,82,960);
    ctx.font="24px Arial";ctx.fillStyle="#b7babd";ctx.fillText(`${periodLabel(selected)}${selected.preliminary?" · Preliminary preview":""}`,56,125,960);
    ctx.fillStyle="#f4f1e8";ctx.font="bold 30px Arial";ctx.fillText(`Record  ${selected?.wins??"—"}-${selected?.draws??"—"}-${selected?.losses??"—"}`,56,190);
    ctx.fillText(`Goals  ${selected?.goalsFor??"—"}-${selected?.goalsAgainst??"—"}`,56,230);
    ctx.font="24px Arial";ctx.fillStyle="#d7b84a";ctx.fillText(`${reportIsIncomplete(selected)?"Archived-match leader":"Overall player award"}: ${String(ranking[0]?.name??"Unavailable")}`,56,270,1080);
    ctx.fillText("Player leaderboard",56,310);
    ctx.fillStyle="#f4f1e8";shown.forEach((p,i)=>ctx.fillText(`${i+1}. ${String(p.name??"Unknown")}  ${String(p.score??"—")} pts`,56,348+i*36,1080));
    if(ranking.length>shown.length){ctx.fillStyle="#b7babd";ctx.fillText(`First ${shown.length} of ${ranking.length} players shown; see CSV for all.`,56,canvas.height-72);}
    if(reportIsIncomplete(selected)){ctx.fillStyle="#e6a84b";ctx.fillText("INCOMPLETE PERIOD · Available archived matches only",56,canvas.height-30);}
    const a=document.createElement("a");a.download="fr3sh-fc-report.png";a.href=canvas.toDataURL("image/png");a.click();
  }
  const periodTitle=selected?periodLabel(selected):"No report selected";
  const wins=typeof selected?.wins==="number"?selected.wins:null,draws=typeof selected?.draws==="number"?selected.draws:null,losses=typeof selected?.losses==="number"?selected.losses:null;
  const winPct=wins!==null&&draws!==null&&losses!==null&&(wins+draws+losses)>0?Math.round(wins/(wins+draws+losses)*100):null;

  return <div className="report-page">
    <PageHeader title="Reports" description="Session, weekly and player performance analytics" action={<div className="flex flex-wrap gap-2 print:hidden">
      <button disabled={!selected} onClick={copySummary} className="rounded-md border border-white/10 px-3 py-2 text-xs disabled:opacity-40"><Share2 className="mr-1 inline" size={14}/>Copy summary</button>
      <button disabled={!selected} onClick={downloadCsv} className="rounded-md border border-white/10 px-3 py-2 text-xs disabled:opacity-40"><Download className="mr-1 inline" size={14}/>CSV</button>
      <button disabled={!selected} onClick={downloadPng} className="rounded-md border border-white/10 px-3 py-2 text-xs disabled:opacity-40"><Download className="mr-1 inline" size={14}/>PNG</button>
      <button disabled={!selected} onClick={()=>window.print()} className="rounded-md border border-[#d7b84a]/30 px-3 py-2 text-xs text-[#dfc75f] disabled:opacity-40"><FileText className="mr-1 inline" size={14}/>Print / Save as PDF</button>
    </div>} />
    {actionStatus&&<p role="status" className="mb-3 text-xs text-[#b3b6b9] print:hidden">{actionStatus}</p>}
    <div className="mb-5 flex flex-wrap gap-2 border-b border-white/8">
      {(["sessions","weekly","players"] as const).map(value=><button key={value} onClick={()=>{setTab(value);setPeriod(0)}} className={`border-b-2 px-4 py-3 text-sm capitalize ${tab===value?"border-[#d7b84a] text-[#e4ca67]":"border-transparent text-[#9da1a5]"}`}>{value==="weekly"?"Weekly Reports":"sessions"===value?"Sessions":"Player Analytics"}</button>)}
    </div>
    <Card className="p-4">
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={()=>navigate(-1)} disabled={index<=0||source.length===0} className="rounded-md border border-white/10 p-2 disabled:opacity-40" aria-label="Previous report"><ChevronLeft size={16}/></button>
        <div className="min-w-[220px] flex-1"><div className="text-xs text-[#85898d]">Reporting period</div><div className="mt-1 text-sm font-medium">{periodTitle}</div></div>
        <button onClick={()=>navigate(1)} disabled={index>=source.length-1||source.length===0} className="rounded-md border border-white/10 p-2 disabled:opacity-40" aria-label="Next report"><ChevronRight size={16}/></button>
        <label className="flex h-10 min-w-[220px] items-center rounded-md border border-white/8 px-3"><Search size={14} className="text-[#777b80]"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search players" className="ml-2 min-w-0 flex-1 bg-transparent text-sm outline-none"/></label>
      </div>
    </Card>
    {!selected ? <Card className="mt-5 p-8 text-center text-sm text-[#85898d]">{live.loading&&!isDemo?"Loading reports...":"No reports available."}</Card> : <>
      {reportIsIncomplete(selected) ? <div className="mt-4 rounded-md border border-amber-500/25 bg-amber-500/8 px-4 py-3 text-xs text-amber-300">Incomplete reporting period · statistics are based on available archived matches.</div>:null}
      {selected.preliminary===true&&<div className="mt-3 text-xs text-amber-300">Preliminary worker preview · not a finalized or published report.</div>}
      {tab==="weekly" && typeof selected.weekKey==="string"
        && (selected.status==="withheld" || (selected.approval!=null && (selected.approval as Report).status!=="published"))
        ? <WeeklyApprovalPanel key={selected.weekKey} weekKey={selected.weekKey}
          eligible={selected.status==="withheld"} demo={isDemo}
          reason={typeof selected.reason==="string"?selected.reason:undefined}
          issues={selected.completenessIssues as Parameters<typeof WeeklyApprovalPanel>[0]["issues"]} onReview={onReview}/>:null}
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[["Record",`${wins??"—"}-${draws??"—"}-${losses??"—"}`,"W-D-L"],["Win percentage",winPct==null?"Unavailable":`${winPct}%`,"Completed matches"],["Goals",`${selected.goalsFor??"—"} scored`,"Goals scored"],["Conceded",`${selected.goalsAgainst??"—"} conceded`,"Goals against"],["Goal difference",selected.goalsFor!=null&&selected.goalsAgainst!=null?String(Number(selected.goalsFor)-Number(selected.goalsAgainst)):"Unavailable","GF minus GA"]].map(([label,value,detail])=><Card key={label} className="p-4"><div className="text-xs text-[#92969a]">{label}</div><div className="mt-2 text-xl font-semibold">{value}</div><div className="mt-1 text-[11px] text-[#777b80]">{detail}</div></Card>)}
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Card className="p-5">
          <h2 className="text-sm font-semibold">Player leaderboard</h2>
          <div className="mt-3 divide-y divide-white/6">{filtered.map((p,i)=><details key={String(p.playerId??i)} className="py-3 text-sm">
            <summary className="cursor-pointer break-words"><b>{String(p.rank??ranking.indexOf(p)+1)}. {String(p.name??"Unknown")}</b> · {String(p.score??"—")} points</summary>
            <div className="mt-3 grid gap-2 text-xs text-[#b3b6b9] sm:grid-cols-2 lg:grid-cols-3">
              {fields.map(([key,label])=><div key={key}><span className="text-[#85898d]">{label}:</span> {String((p.statistics as Player)?.[key]??"Unavailable")}</div>)}
              {[["position","Positions"],["appearances","Appearances"],["averageRating","Rating component"],["positionContribution","Position contribution"],["consistencyParticipation","Consistency and participation"],["manOfTheMatch","Man of the Match component"]].map(([key,label])=><div key={key}><span className="text-[#85898d]">{label}:</span> {String((p.components as Player)?.[key]??"Unavailable")}</div>)}
            </div>
          </details>)}</div>
          {ranking.length===0&&<p className="py-8 text-center text-xs text-[#85898d]">{selected.status==="withheld"?"Request a validated preview to review available player statistics.":"No finalized player ranking is available."}</p>}
        </Card>
        <div className="space-y-5">
          <Card className="p-5"><h2 className="text-sm font-semibold">{reportIsIncomplete(selected)?"Archived-match performance award":"Overall player award"}</h2><div className="mt-4 text-lg font-semibold text-[#d7b84a]">{ranking[0]?.name ? String(ranking[0].name) : "Unavailable"}</div><p className="mt-1 text-xs text-[#85898d]">{ranking[0]?.score!=null?`${String(ranking[0].score)} performance points`:"No sufficiently reliable award available"}</p></Card>
          <Card className="p-5"><h2 className="text-sm font-semibold">Reporting state</h2><div className="mt-3 space-y-2 text-xs"><div className="flex justify-between"><span className="text-[#85898d]">Publishing</span><StatusBadge state={String(selected.queueStatus??selected.status??"disabled")}/></div><div className="flex justify-between"><span className="text-[#85898d]">Archive</span><span>{reportIsIncomplete(selected)?"Incomplete":selected.coverageIncomplete===false?"No recorded gap":"Unknown"}</span></div><div className="flex justify-between"><span className="text-[#85898d]">Model</span><span>{String(selected.modelVersion??"Unavailable")}</span></div></div></Card>
          <Card className="p-5"><h2 className="text-sm font-semibold">Category leaders</h2><div className="mt-3 space-y-2 text-xs">{standings.length?standings.map((leader,i)=><div key={i} className="flex justify-between"><span className="text-[#85898d]">{String(leader.category)}</span><b>{Array.isArray(leader.names)?leader.names.join(" & "):"Unavailable"} · {String(leader.value??"—")}</b></div>):<p className="text-[#85898d]">Unavailable</p>}</div></Card>
        </div>
      </div>
      <Card className="mt-5 p-5"><div className="mb-4 flex items-center gap-2"><BarChart3 size={16} className="text-[#d7b84a]"/><h2 className="text-sm font-semibold">{tab==="players"?"Player performance comparison":"Match outcomes by reporting period"}</h2></div>{hasOutcomes?<div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData}><CartesianGrid stroke="#ffffff" strokeOpacity={0.06} vertical={false}/><XAxis dataKey="name" stroke="#777b80" fontSize={11}/><YAxis stroke="#777b80" fontSize={11}/><Tooltip contentStyle={{background:"#202124",border:"1px solid rgba(255,255,255,.1)",borderRadius:8,fontSize:12}}/><Legend/><Bar dataKey={tab==="players"?"rating":"wins"} name={tab==="players"?"Average rating":"Wins"} fill="#4ade80"/>{tab!=="players"&&<><Bar dataKey="draws" name="Draws" fill="#d7b84a"/><Bar dataKey="losses" name="Losses" fill="#ef4444"/></>}</BarChart></ResponsiveContainer></div>:<p className="text-xs text-[#85898d]">No verified outcome data is available for this comparison.</p>}</Card>
      {tab!=="players"&&<Card className="mt-5 p-5"><h2 className="text-sm font-semibold">Goals by reporting period</h2><p className="mt-1 text-xs text-[#85898d]">Unavailable values are omitted.</p>{hasGoals?<div className="mt-4 h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData}><CartesianGrid stroke="#ffffff" strokeOpacity={0.06} vertical={false}/><XAxis dataKey="name" stroke="#777b80" fontSize={11}/><YAxis stroke="#777b80" fontSize={11}/><Tooltip contentStyle={{background:"#202124",border:"1px solid rgba(255,255,255,.1)",borderRadius:8,fontSize:12}}/><Legend/><Bar dataKey="goalsFor" name="Scored" fill="#4ade80"/><Bar dataKey="goalsAgainst" name="Conceded" fill="#ef4444"/></BarChart></ResponsiveContainer></div>:<p className="mt-4 text-xs text-[#85898d]">No verified goal data is available for this comparison.</p>}</Card>}
      {ranking.length>0&&hasComponents&&<Card className="mt-5 p-5"><h2 className="text-sm font-semibold">Performance components · {String(ranking[0].name??"Unknown")}</h2><p className="mt-1 text-xs text-[#85898d]">{selected.preliminary?"Preliminary":"Stored"} component scores for the leading player.</p><div className="mt-4 h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={componentData}><CartesianGrid stroke="#ffffff" strokeOpacity={0.06} vertical={false}/><XAxis dataKey="name" stroke="#777b80" fontSize={11}/><YAxis stroke="#777b80" fontSize={11}/><Tooltip contentStyle={{background:"#202124",border:"1px solid rgba(255,255,255,.1)",borderRadius:8,fontSize:12}}/><Bar dataKey="value" name="Component score" fill="#d7b84a"/></BarChart></ResponsiveContainer></div></Card>}
    </>}
    {selected&&<section className="report-print hidden">
      <h1>Fr3sh FC performance report</h1><h2>{periodTitle}{selected.preliminary?" · Preliminary preview":""}</h2>
      {reportIsIncomplete(selected)&&<p>Incomplete period: statistics are based on available archived matches.</p>}
      <p>Record: {wins??"Unavailable"} wins, {draws??"Unavailable"} draws, {losses??"Unavailable"} losses</p>
      <p>Goals scored: {String(selected.goalsFor??"Unavailable")} · conceded: {String(selected.goalsAgainst??"Unavailable")}</p>
      <p>Scoring model: {String(selected.modelVersion??"Unavailable")}</p>
      <h2>Player leaderboard and breakdown</h2>
      {ranking.length?ranking.map((p,i)=><div key={i} className="print-player">
        <h3>{String(p.rank??i+1)}. {String(p.name??"Unknown")} · {String(p.score??"Unavailable")} points</h3>
        <p>Positions: {String((p.components as Player)?.position??"Unavailable")} · Appearances: {String((p.components as Player)?.appearances??"Unavailable")}</p>
        {fields.map(([key,label])=><span key={key}>{label}: {String((p.statistics as Player)?.[key]??"Unavailable")} · </span>)}
        <p>Rating component: {String((p.components as Player)?.averageRating??"Unavailable")} · Position contribution: {String((p.components as Player)?.positionContribution??"Unavailable")} · Consistency and participation: {String((p.components as Player)?.consistencyParticipation??"Unavailable")} · Man of the Match component: {String((p.components as Player)?.manOfTheMatch??"Unavailable")}</p>
      </div>):<p>No finalized player ranking available.</p>}
    </section>}
  </div>;
}
