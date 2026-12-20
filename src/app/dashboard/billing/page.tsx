"use client";

import { Card, MetricCard, PageHeader } from "@/components/ui";
import { DollarSign, TrendingUp, Wallet } from "lucide-react";
import { useLiveDashboard } from "@/lib/use-live-dashboard";
import { useState } from "react";

export default function BillingPage(){
  const [expense,setExpense]=useState({provider:"railway",amount:"",periodStart:"",periodEnd:"",source:"manual administrator entry",currency:"USD"});
  const [budget,setBudget]=useState({monthlyBudget:"",warningThreshold:"75",criticalThreshold:"90",hardThreshold:"100"});
  const [correctionId,setCorrectionId]=useState("");
  const [providerBudget,setProviderBudget]=useState({provider:"railway",monthlyBudget:"",warningThreshold:"75"});
  const [status,setStatus]=useState<string|null>(null);
  const [saving,setSaving]=useState(false);
  const live=useLiveDashboard("billing");
  const isDemo=process.env.NODE_ENV!=="production" && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE==="true";
  const data=!isDemo?live.data as {entries?:Array<Record<string,unknown>>;budget?:Record<string,unknown>;providerBudgets?:Array<Record<string,unknown>>}|null:null;
  const canSave=isDemo || (!live.loading && !live.error && !!data);
  const demoEntries=[
    ["Railway","Provider reported","$184.20","Monthly subscription","Final"],
    ["Supabase","Provider reported","Unavailable","Dashboard does not have provider billing credentials","Unavailable"],
    ["OpenAI","Estimated","$12.40","Recorded token usage + effective-dated pricing","Estimated"],
    ["Vercel","Manual","$20.00","Administrator-entered plan charge","Manual"],
  ];
  const liveRows=(data?.entries??[]).map(e=>[
    String(e.provider),String(e.classification),typeof e.amount==="number"?`$${Number(e.amount).toFixed(2)}`:"Unavailable",
    String(e.source),String(e.finalState),String(e.id),
  ]);
  function validatedExpense(){
    const amount=Number(expense.amount);
    if(!expense.amount.trim()||!Number.isFinite(amount)||amount<0||amount>99999999||!expense.periodStart||!expense.periodEnd||expense.periodStart>=expense.periodEnd)
      throw new Error("Enter a valid amount and a period end after its start.");
    return {...expense,amount,periodStart:new Date(expense.periodStart).toISOString(),periodEnd:new Date(expense.periodEnd).toISOString()};
  }
  async function saveExpense(){
    if(isDemo){ setStatus("Demo only: expense was not saved."); return; }
    setSaving(true); setStatus(null);
    try{
      const body=validatedExpense();
      const response=await fetch("/api/dashboard/billing-expense",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      if(!response.ok) throw new Error((await response.json()).error??"Expense could not be saved.");
      setStatus("Manual expense saved."); live.refresh();
    }catch(error){ setStatus(error instanceof Error?error.message:"Expense could not be saved."); }finally{setSaving(false);}
  }
  async function saveBudget(){
    if(isDemo){ setStatus("Demo only: budget was not saved."); return; }
    setSaving(true); setStatus(null);
    try{
      const body={monthlyBudget:Number(budget.monthlyBudget),warningThreshold:Number(data?.budget?.warning_threshold??75),criticalThreshold:Number(data?.budget?.critical_threshold??90),hardThreshold:Number(data?.budget?.hard_threshold??100)};
      if(!budget.monthlyBudget.trim()||!Number.isFinite(body.monthlyBudget)||body.monthlyBudget<0||body.monthlyBudget>99999999) throw new Error("Enter a valid monthly budget.");
      if(!window.confirm("Save this monthly infrastructure budget?")) return;
      const response=await fetch("/api/dashboard/billing-budget",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      if(!response.ok) throw new Error((await response.json()).error??"Budget could not be saved.");
      setStatus("Monthly budget saved. Automatic alerts are disabled."); live.refresh();
    }catch(error){ setStatus(error instanceof Error?error.message:"Budget could not be saved."); }finally{setSaving(false);}
  }
  async function correctExpense(){
    if(isDemo){ setStatus("Demo only: correction was not saved."); return; }
    if(!correctionId.trim()) { setStatus("Enter the expense ID to correct."); return; }
    setSaving(true); setStatus(null);
    try{
      if(!window.confirm("Correct this manual expense and record the audit trail?")) return;
      const response=await fetch("/api/dashboard/billing-correct-expense",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:correctionId,...validatedExpense()})});
      if(!response.ok) throw new Error((await response.json()).error??"Expense could not be corrected.");
      setStatus("Manual expense corrected."); live.refresh();
    }catch(error){ setStatus(error instanceof Error?error.message:"Expense could not be corrected."); }finally{setSaving(false);}
  }
  async function saveProviderBudget(){
    if(isDemo){ setStatus("Demo only: provider budget was not saved."); return; }
    setSaving(true); setStatus(null);
    try{
      if(!window.confirm(`Save the ${providerBudget.provider} provider budget?`)) return;
      const amount=Number(providerBudget.monthlyBudget);
      if(!providerBudget.monthlyBudget.trim()||!Number.isFinite(amount)||amount<0||amount>99999999) throw new Error("Enter a valid provider budget.");
      const warning=data?.providerBudgets?.find(item=>item.provider===providerBudget.provider)?.warningThreshold??75;
      const response=await fetch("/api/dashboard/billing-provider-budget",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...providerBudget,monthlyBudget:amount,warningThreshold:warning})});
      if(!response.ok) throw new Error((await response.json()).error??"Provider budget could not be saved.");
      setStatus("Provider budget saved. Automatic alerts are disabled."); live.refresh();
    }catch(error){ setStatus(error instanceof Error?error.message:"Provider budget could not be saved."); }finally{setSaving(false);}
  }
  return <>
    <PageHeader title="Usage & Billing" description="Provider-reported, estimated and manual cost data"/>
    {!isDemo && <div role="status" className="mb-5 rounded-md border border-amber-500/20 bg-amber-500/8 px-4 py-3 text-xs text-amber-300">Automatic budget monitoring and notifications are not yet available. Entered costs may be incomplete and are not reconciled into a total.</div>}
    {!isDemo && live.loading && <p role="status">Loading billing records…</p>}
    {!isDemo && live.error && <p role="alert">{live.error}</p>}
    <div className="grid gap-3 sm:grid-cols-3">
      <MetricCard label="Month to date" value="Unavailable" detail="Costs are incomplete and unreconciled" icon={DollarSign}/>
      <MetricCard label="Monthly budget" value={isDemo?"$350.00":data?.budget?.monthly_budget!=null?`$${Number(data.budget.monthly_budget).toFixed(2)}`:"Unavailable"} detail="Configured budget; utilization unavailable" icon={Wallet}/>
      <MetricCard label="Projected month" value="Unavailable" detail="Forecasting deferred" icon={TrendingUp}/>
    </div>
    <div className="mt-5 grid gap-5 xl:grid-cols-2">
      <Card className="p-5"><h2 className="text-sm font-semibold">Add manual expense</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-[#85898d]">Provider<select value={expense.provider} onChange={e=>setExpense({...expense,provider:e.target.value})} className="mt-1 h-10 w-full rounded-md border border-white/10 bg-[#111214] px-3"><option>railway</option><option>supabase</option><option>vercel</option><option>x</option><option>openai</option><option>resend</option><option>healthchecks</option><option>domain</option><option>other</option></select></label>
        <label className="text-xs text-[#85898d]">Amount (USD)<input type="number" min="0" step="0.01" value={expense.amount} onChange={e=>setExpense({...expense,amount:e.target.value})} className="mt-1 h-10 w-full rounded-md border border-white/10 bg-[#111214] px-3"/></label>
        <label className="text-xs text-[#85898d]">Period start<input type="date" value={expense.periodStart} onChange={e=>setExpense({...expense,periodStart:e.target.value})} className="mt-1 h-10 w-full rounded-md border border-white/10 bg-[#111214] px-3"/></label>
        <label className="text-xs text-[#85898d]">Period end<input type="date" value={expense.periodEnd} onChange={e=>setExpense({...expense,periodEnd:e.target.value})} className="mt-1 h-10 w-full rounded-md border border-white/10 bg-[#111214] px-3"/></label>
      </div><button disabled={saving||!canSave} onClick={saveExpense} className="mt-4 h-10 rounded-md bg-[#d7b84a] px-4 text-sm font-semibold text-[#171717] disabled:opacity-60">Save expense</button></Card>
      <Card className="p-5"><h2 className="text-sm font-semibold">Monthly budget</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-[#85898d]">Budget (USD)<input type="number" min="0" step="0.01" value={budget.monthlyBudget} onChange={e=>setBudget({...budget,monthlyBudget:e.target.value})} className="mt-1 h-10 w-full rounded-md border border-white/10 bg-[#111214] px-3"/></label>
      </div><button disabled={saving||!canSave} onClick={saveBudget} className="mt-4 h-10 rounded-md border border-[#d7b84a]/40 px-4 text-sm text-[#e4ca67] disabled:opacity-60">Save budget</button></Card>
    </div>
    <div className="mt-5 grid gap-5 xl:grid-cols-2">
      <Card className="p-5"><h2 className="text-sm font-semibold">Correct manual expense</h2><label className="mt-4 block text-xs text-[#85898d]">Expense ID<input value={correctionId} onChange={e=>setCorrectionId(e.target.value)} className="mt-1 h-10 w-full rounded-md border border-white/10 bg-[#111214] px-3"/></label><p className="mt-2 text-xs text-[#777]">The values entered in the manual-expense form above are used as the correction.</p><button disabled={saving||!canSave} onClick={correctExpense} className="mt-4 h-10 rounded-md border border-[#d7b84a]/40 px-4 text-sm text-[#e4ca67] disabled:opacity-60">Correct expense</button></Card>
      <Card className="p-5"><h2 className="text-sm font-semibold">Provider budget</h2><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs text-[#85898d]">Provider<select value={providerBudget.provider} onChange={e=>setProviderBudget({...providerBudget,provider:e.target.value})} className="mt-1 h-10 w-full rounded-md border border-white/10 bg-[#111214] px-3"><option>railway</option><option>supabase</option><option>vercel</option><option>x</option><option>openai</option><option>resend</option><option>healthchecks</option></select></label><label className="text-xs text-[#85898d]">Monthly budget<input type="number" min="0" value={providerBudget.monthlyBudget} onChange={e=>setProviderBudget({...providerBudget,monthlyBudget:e.target.value})} className="mt-1 h-10 w-full rounded-md border border-white/10 bg-[#111214] px-3"/></label></div><button disabled={saving||!canSave} onClick={saveProviderBudget} className="mt-4 h-10 rounded-md border border-[#d7b84a]/40 px-4 text-sm text-[#e4ca67] disabled:opacity-60">Save provider budget</button></Card>
    </div>
    {status&&<div role="status" className="mt-4 rounded-md border border-white/10 bg-[#191a1c] px-4 py-3 text-sm text-[#c7c9cb]">{status}</div>}
    <Card className="mt-5 overflow-x-auto"><div className="border-b border-white/8 px-5 py-4"><h2 className="text-sm font-semibold">Provider costs</h2><p className="mt-1 text-xs text-[#85898d]">Entries may overlap; no total is calculated. Manual entries can be corrected using their ID.</p></div><table className="w-full text-left text-sm"><thead><tr className="border-b border-white/8 text-xs text-[#85898d]"><th className="px-5 py-3">Provider</th><th className="px-5 py-3">Classification</th><th className="px-5 py-3">Cost</th><th className="px-5 py-3">Source</th><th className="px-5 py-3">State</th><th className="px-5 py-3">ID</th></tr></thead><tbody>{(isDemo?demoEntries:liveRows).map((row,i)=><tr key={i} className="border-b border-white/6 last:border-0">{row.map((cell,j)=><td key={j} className="px-5 py-3">{cell}</td>)}</tr>)}</tbody></table></Card>
  </>;
}
