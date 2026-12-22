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
  "weekly-preview":{name:"dashboard_get_weekly_preview",args:(club,request)=>({
    p_club:club,p_week_key:request.nextUrl.searchParams.get("weekKey"),
  })},
  "weekly-approvals":{name:"dashboard_get_weekly_report_approvals",args:(club)=>({p_club:club})},
  settings:{name:"dashboard_get_settings",args:(club)=>({p_club:club})},
  controls:{name:"dashboard_get_controls",args:(club)=>({p_club:club})},
  audit:{name:"dashboard_get_controls",args:(club)=>({p_club:club})},
  billing:{name:"dashboard_get_billing",args:(club)=>({p_club:club})},
  session:{name:"dashboard_get_gaming_session",args:(club)=>({p_club:club})},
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
  if (resource==="session") {
    let body:unknown;
    try { body=await request.json(); }
    catch { return NextResponse.json({error:"A valid session command is required"},{status:400}); }
    if (!body || typeof body!=="object" || Array.isArray(body)) {
      return NextResponse.json({error:"A valid session command is required"},{status:400});
    }
    const {command,idempotencyKey}=body as Record<string,unknown>;
    if (typeof command!=="string" || !["start_session","end_session_recap","return_to_automatic"].includes(command)
      || typeof idempotencyKey!=="string" || idempotencyKey.trim().length<8 || idempotencyKey.length>128) {
      return NextResponse.json({error:"A valid session command and idempotency key are required"},{status:400});
    }
    const {data,error}=await supabase.rpc("dashboard_request_gaming_session_command",{
      p_club:club,p_command_type:command,p_idempotency_key:idempotencyKey,
    });
    if (error) return NextResponse.json({error:error.message},{status:403});
    return NextResponse.json(data,{headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
  }
  if (resource==="weekly-preview" || resource==="weekly-preview-regenerate" || resource==="weekly-approval") {
    let body:unknown;
    try { body=await request.json(); } catch { return NextResponse.json({error:"A valid weekly report request is required"},{status:400}); }
    if (!body || typeof body!=="object" || Array.isArray(body))
      return NextResponse.json({error:"A valid weekly report request is required"},{status:400});
    const b=body as Record<string,unknown>;
    if (resource==="weekly-preview" || resource==="weekly-preview-regenerate") {
      if (typeof b.weekKey!=="string" || !/^\d{4}-\d{2}-\d{2}$/.test(b.weekKey))
        return NextResponse.json({error:"A valid reporting week is required"},{status:400});
      const {data,error}=await supabase.rpc(resource==="weekly-preview-regenerate"
        ?"dashboard_regenerate_weekly_preview":"dashboard_request_weekly_preview",{p_club:club,p_week_key:b.weekKey});
      if (error) return NextResponse.json({error:error.message},{status:409});
      return NextResponse.json(data,{headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
    }
    if (typeof b.previewId!=="string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(b.previewId)
      || typeof b.idempotencyKey!=="string" || b.idempotencyKey.trim().length<8 || b.idempotencyKey.length>128
      || b.confirmed!==true) {
      return NextResponse.json({error:"An explicit confirmation and valid preview are required"},{status:400});
    }
    const {data,error}=await supabase.rpc("dashboard_confirm_weekly_preview",{
      p_club:club,p_preview_id:b.previewId,p_idempotency_key:b.idempotencyKey,p_confirmed:true,
    });
    if (error) return NextResponse.json({error:error.message},{status:409});
    return NextResponse.json(data,{headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
  }
  if (resource==="incident-action") {
    let body:unknown;
    try { body=await request.json(); } catch { return NextResponse.json({error:"A valid incident action is required"},{status:400}); }
    if (!body || typeof body!=="object" || Array.isArray(body))
      return NextResponse.json({error:"A valid incident action is required"},{status:400});
    const b=body as Record<string,unknown>;
    if (typeof b.id!=="string" || typeof b.action!=="string"
      || !["acknowledged","resolved","archived","reopened"].includes(b.action)) {
      return NextResponse.json({error:"A valid incident action is required"},{status:400});
    }
    const {data,error}=await supabase.rpc("dashboard_mutate_incident",{
      p_club:club,p_incident_id:b.id,p_action:b.action,
      p_resolution_note:typeof b.note==="string"?b.note:null,
    });
    if (error) return NextResponse.json({error:error.message},{status:403});
    return NextResponse.json(data,{headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
  }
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
  if (resource==="identity") {
    const club=process.env.DASHBOARD_CLUB_ID;
    if (!club) return NextResponse.json({error:"Dashboard club is not configured"},{status:503});
    const {data:authorized,error}=await supabase.rpc("dashboard_is_authorized",{p_club:club});
    if (error || authorized!==true) return NextResponse.json({error:"Dashboard access denied"},{status:403});
    return NextResponse.json({
      email:user.email ?? null,
      identity:user.user_metadata?.display_name ?? user.user_metadata?.name ?? user.email ?? user.id,
      administrator:true,
      club,
    });
  }
  const target=rpcByResource[resource];
  if (!target && resource!=="weekly-preview-graphic") return NextResponse.json({error:"Unknown dashboard resource"},{status:404});
  if (resource==="weekly-preview" && !/^\d{4}-\d{2}-\d{2}$/.test(request.nextUrl.searchParams.get("weekKey") ?? ""))
    return NextResponse.json({error:"A valid reporting week is required"},{status:400});
  const club=process.env.DASHBOARD_CLUB_ID;
  if (!club) return NextResponse.json({error:"Dashboard club is not configured"},{status:503});

  const {data:authorized,error:authorizationError}=await supabase.rpc("dashboard_is_authorized",{p_club:club});
  if (authorizationError || authorized!==true) return NextResponse.json({error:"Dashboard access denied or unavailable"},{status:403});
  if (resource==="weekly-preview-graphic") {
    const previewId=request.nextUrl.searchParams.get("previewId");
    if (!previewId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(previewId))
      return NextResponse.json({error:"A valid preview is required"},{status:400});
    const {data,error}=await supabase.rpc("dashboard_get_weekly_preview_graphic",{p_club:club,p_preview_id:previewId});
    if (error || typeof data!=="string") return NextResponse.json({error:"Preview graphic unavailable"},{status:404});
    const image=Buffer.from(data,"base64");
    if (image.length<8 || !image.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))
      return NextResponse.json({error:"Preview graphic is invalid"},{status:500});
    return new NextResponse(new Uint8Array(image),{headers:{
      "Content-Type":"image/png","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",
    }});
  }
  if (!target) return NextResponse.json({error:"Unknown dashboard resource"},{status:404});
  const {data,error}=await supabase.rpc(target.name,target.args(club,request));
  if (error) return NextResponse.json({error:"Dashboard data access denied or unavailable"},{status:403});
  return NextResponse.json(data,{headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
}
