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
});
