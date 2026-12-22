import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST } from "./route";

const mocks=vi.hoisted(()=>({getUser:vi.fn(),rpc:vi.fn()}));
vi.mock("@/lib/supabase/server",()=>({
  createClient:async()=>({auth:{getUser:mocks.getUser},rpc:mocks.rpc}),
}));

describe("dashboard resource authorization",()=>{
  afterEach(()=>{ vi.unstubAllEnvs(); vi.clearAllMocks(); });
  function configure(){
    vi.stubEnv("NODE_ENV","production");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL","https://project.invalid");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY","test-key");
    vi.stubEnv("DASHBOARD_CLUB_ID","common-gen5:55725");
    mocks.getUser.mockResolvedValue({data:{user:{id:"user"}}});
  }
  it("rejects an authenticated user without club access before reading a resource",async()=>{
    configure();
    mocks.rpc.mockResolvedValue({data:false,error:null});
    const response=await GET(new NextRequest("https://dashboard.invalid/api/dashboard/overview"),{params:Promise.resolve({resource:"overview"})});
    expect(response.status).toBe(403);
    expect(mocks.rpc).toHaveBeenCalledOnce();
    expect(mocks.rpc).toHaveBeenCalledWith("dashboard_is_authorized",{p_club:"common-gen5:55725"});
  });
  it("rejects a missing or null configuration revision instead of coercing it to zero",async()=>{
    configure();
    mocks.rpc.mockResolvedValue({data:true,error:null});
    const request=new NextRequest("https://dashboard.invalid/api/dashboard/controls",{
      method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({revision:null,changes:{BOT_ENABLED:false}}),
    });
    const response=await POST(request,{params:Promise.resolve({resource:"controls"})});
    expect(response.status).toBe(400);
    expect(mocks.rpc).toHaveBeenCalledOnce();
  });
  it("submits a validated session command using the authorized club",async()=>{
    configure();
    mocks.rpc.mockResolvedValueOnce({data:true,error:null}).mockResolvedValueOnce({data:{id:"command",status:"pending"},error:null});
    const request=new NextRequest("https://dashboard.invalid/api/dashboard/session",{
      method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({command:"end_session_recap",idempotencyKey:"command-key-1"}),
    });
    const response=await POST(request,{params:Promise.resolve({resource:"session"})});
    expect(response.status).toBe(200);
    expect(mocks.rpc).toHaveBeenLastCalledWith("dashboard_request_gaming_session_command",{
      p_club:"common-gen5:55725",p_command_type:"end_session_recap",p_idempotency_key:"command-key-1",
    });
  });
  it("rejects unauthorized and malformed session commands before the command RPC",async()=>{
    configure();
    mocks.rpc.mockResolvedValueOnce({data:false,error:null});
    const request=()=>new NextRequest("https://dashboard.invalid/api/dashboard/session",{
      method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({command:"start_session",idempotencyKey:"command-key-1"}),
    });
    expect((await POST(request(),{params:Promise.resolve({resource:"session"})})).status).toBe(403);
    mocks.rpc.mockResolvedValueOnce({data:true,error:null});
    const invalid=new NextRequest("https://dashboard.invalid/api/dashboard/session",{
      method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({command:"unknown",idempotencyKey:"short"}),
    });
    expect((await POST(invalid,{params:Promise.resolve({resource:"session"})})).status).toBe(400);
    expect(mocks.rpc).toHaveBeenCalledTimes(2);
  });
  it("requests a club-scoped weekly preview and requires explicit confirmation",async()=>{
    configure();
    mocks.rpc.mockResolvedValueOnce({data:true,error:null}).mockResolvedValueOnce({data:{id:"preview",status:"requested"},error:null});
    const request=new NextRequest("https://dashboard.invalid/api/dashboard/weekly-preview",{
      method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({weekKey:"2024-01-01"}),
    });
    expect((await POST(request,{params:Promise.resolve({resource:"weekly-preview"})})).status).toBe(200);
    expect(mocks.rpc).toHaveBeenLastCalledWith("dashboard_request_weekly_preview",{
      p_club:"common-gen5:55725",p_week_key:"2024-01-01",
    });
    mocks.rpc.mockResolvedValueOnce({data:true,error:null});
    const noConfirmation=new NextRequest("https://dashboard.invalid/api/dashboard/weekly-approval",{
      method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        previewId:"11111111-1111-1111-1111-111111111111",idempotencyKey:"approval-key",confirmed:false,
      }),
    });
    expect((await POST(noConfirmation,{params:Promise.resolve({resource:"weekly-approval"})})).status).toBe(400);
    expect(mocks.rpc).toHaveBeenCalledTimes(3);
  });
  it("forwards a confirmed preview and surfaces stale evidence",async()=>{
    configure();
    mocks.rpc.mockResolvedValueOnce({data:true,error:null}).mockResolvedValueOnce({data:null,error:{message:"PREVIEW_STALE"}});
    const request=new NextRequest("https://dashboard.invalid/api/dashboard/weekly-approval",{
      method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        previewId:"11111111-1111-1111-1111-111111111111",idempotencyKey:"approval-key",confirmed:true,
      }),
    });
    const response=await POST(request,{params:Promise.resolve({resource:"weekly-approval"})});
    expect(response.status).toBe(409);
    expect(mocks.rpc).toHaveBeenLastCalledWith("dashboard_confirm_weekly_preview",{
      p_club:"common-gen5:55725",p_preview_id:"11111111-1111-1111-1111-111111111111",
      p_idempotency_key:"approval-key",p_confirmed:true,
    });
  });
  it("requests regeneration without approving and serves its authorized PNG",async()=>{
      configure();
      const id="11111111-1111-1111-1111-111111111111";
      mocks.rpc.mockResolvedValueOnce({data:true,error:null}).mockResolvedValueOnce({data:{id,status:"requested"},error:null});
      const request=new NextRequest("https://dashboard.invalid/api/dashboard/weekly-preview-regenerate",{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({weekKey:"2024-01-01"}),
      });
      expect((await POST(request,{params:Promise.resolve({resource:"weekly-preview-regenerate"})})).status).toBe(200);
      expect(mocks.rpc).toHaveBeenLastCalledWith("dashboard_regenerate_weekly_preview",{
        p_club:"common-gen5:55725",p_week_key:"2024-01-01",
      });
      const png=Buffer.from([137,80,78,71,13,10,26,10,1,2]);
      mocks.rpc.mockResolvedValueOnce({data:true,error:null}).mockResolvedValueOnce({data:png.toString("base64"),error:null});
      const response=await GET(new NextRequest(`https://dashboard.invalid/api/dashboard/weekly-preview-graphic?previewId=${id}`),
        {params:Promise.resolve({resource:"weekly-preview-graphic"})});
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("image/png");
      expect(Buffer.from(await response.arrayBuffer())).toEqual(png);
      expect(mocks.rpc).toHaveBeenLastCalledWith("dashboard_get_weekly_preview_graphic",{p_club:"common-gen5:55725",p_preview_id:id});
  });
});
