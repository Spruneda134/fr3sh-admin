import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";

vi.mock("@supabase/ssr",()=>({createServerClient:vi.fn()}));

describe("authentication callback",()=>{
  it("rejects external redirect destinations before exchanging the code",async()=>{
    const response=await GET(new NextRequest("https://dashboard.invalid/auth/callback?code=example&next=https%3A%2F%2Fother.invalid"));
    expect(response.status).toBe(400);
  });
});
