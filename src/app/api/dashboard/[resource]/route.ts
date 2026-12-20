import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const rpcByResource: Record<string, { name:string; args:(club:string,request:NextRequest)=>Record<string,unknown> }> = {
  overview:{name:"dashboard_get_overview",args:(club)=>({p_club:club})},
  health:{name:"dashboard_get_health",args:(club)=>({p_club:club})},
  metrics:{name:"dashboard_get_metrics",args:(club,request)=>({
    p_club:club,
    p_start:request.nextUrl.searchParams.get("start") ?? new Date(Date.now()-24*60*60*1000).toISOString(),
    p_end:request.nextUrl.searchParams.get("end") ?? new Date().toISOString(),
    p_include_anomaly:request.nextUrl.searchParams.get("includeAnomaly")==="true",
  })},
  publishing:{name:"dashboard_get_publishing",args:(club,request)=>({
    p_club:club,
    p_status:request.nextUrl.searchParams.get("status") || null,
    p_limit:Number(request.nextUrl.searchParams.get("limit") ?? 50),
    p_offset:Number(request.nextUrl.searchParams.get("offset") ?? 0),
  })},
  incidents:{name:"dashboard_get_incidents",args:(club,request)=>({
    p_club:club,p_status:request.nextUrl.searchParams.get("status") || null,
  })},
  notifications:{name:"dashboard_get_notifications",args:(club,request)=>({
    p_club:club,
    p_limit:Number(request.nextUrl.searchParams.get("limit") ?? 50),
    p_offset:Number(request.nextUrl.searchParams.get("offset") ?? 0),
  })},
  integrity:{name:"dashboard_get_integrity",args:(club)=>({p_club:club})},
  reports:{name:"dashboard_get_reports",args:(club)=>({p_club:club})},
  settings:{name:"dashboard_get_settings",args:(club)=>({p_club:club})},
  controls:{name:"dashboard_get_controls",args:(club)=>({p_club:club})},
  audit:{name:"dashboard_get_controls",args:(club)=>({p_club:club})},
  billing:{name:"dashboard_get_billing",args:(club)=>({p_club:club})},
};

export async function POST(request:NextRequest,{params}:{params:Promise<{resource:string}>}) {
  if (process.env.NODE_ENV==="production" && process.env.DASHBOARD_DEMO_MODE==="true") {
    return NextResponse.json({error:"Demo mode is not permitted in production"},{status:403});
  }
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return NextResponse.json({error:"Supabase is not configured"},{status:503});
  }
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if (!user) return NextResponse.json({error:"Authentication required"},{status:401});
  const club=process.env.DASHBOARD_CLUB_ID;
  if (!club) return NextResponse.json({error:"Dashboard club is not configured"},{status:503});
  const {data:authorized,error:authorizationError}=await supabase.rpc("dashboard_is_authorized",{p_club:club});
  if (authorizationError || authorized!==true) return NextResponse.json({error:"Dashboard access denied or unavailable"},{status:403});
  const {resource}=await params;
  const body=await request.json();
  if ((resource==="controls" || resource==="controls-reset")
    && (!Number.isSafeInteger(body.revision) || body.revision < 0)) {
    return NextResponse.json({error:"A valid configuration revision is required"},{status:400});
  }
  let name:string;
  let args:Record<string,unknown>;
  if (resource==="controls") {
    name="dashboard_update_runtime_config";
    args={p_club:club,p_expected_revision:Number(body.revision),p_changes:body.changes};
  } else if (resource==="controls-reset") {
    name="dashboard_reset_runtime_setting";
    args={p_club:club,p_expected_revision:Number(body.revision),p_setting:String(body.setting)};
  } else if (resource==="billing-expense") {
    name="dashboard_save_manual_expense";
    args={p_club:club,p_entry:body};
  } else if (resource==="billing-budget") {
    name="dashboard_set_budget";
    args={p_club:club,p_budget:body};
  } else if (resource==="billing-provider-budget") {
    name="dashboard_set_provider_budget";
    args={p_club:club,p_provider:String(body.provider),p_budget:body};
  } else if (resource==="billing-correct-expense") {
    name="dashboard_correct_manual_expense";
    args={p_club:club,p_id:String(body.id),p_entry:body};
  } else {
    return NextResponse.json({error:"Unknown mutation resource"},{status:404});
  }
  const {data,error}=await supabase.rpc(name,args);
  if (error) return NextResponse.json({error:error.message},{status:403});
  return NextResponse.json(data,{headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
}

export async function GET(request:NextRequest,{params}:{params:Promise<{resource:string}>}) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return NextResponse.json({error:"Supabase is not configured"},{status:503});
  }
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if (!user) return NextResponse.json({error:"Authentication required"},{status:401});

  const {resource}=await params;
  const target=rpcByResource[resource];
  if (!target) return NextResponse.json({error:"Unknown dashboard resource"},{status:404});
  const club=process.env.DASHBOARD_CLUB_ID;
  if (!club) return NextResponse.json({error:"Dashboard club is not configured"},{status:503});

  const {data:authorized,error:authorizationError}=await supabase.rpc("dashboard_is_authorized",{p_club:club});
  if (authorizationError || authorized!==true) return NextResponse.json({error:"Dashboard access denied or unavailable"},{status:403});
  const {data,error}=await supabase.rpc(target.name,target.args(club,request));
  if (error) return NextResponse.json({error:"Dashboard data access denied or unavailable"},{status:403});
  return NextResponse.json(data,{headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
}
