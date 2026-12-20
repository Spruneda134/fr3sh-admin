import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "./proxy";

const getUser = vi.fn();
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({ auth: { getUser } }),
}));

describe("dashboard authentication", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    getUser.mockReset();
  });

  it("does not allow either demo flag to bypass authentication in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DASHBOARD_DEMO_MODE", "true");
    vi.stubEnv("NEXT_PUBLIC_DASHBOARD_DEMO_MODE", "true");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.invalid");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
    getUser.mockResolvedValue({ data: { user: null } });

    const response = await proxy(new NextRequest("https://dashboard.invalid/dashboard"));
    expect(getUser).toHaveBeenCalledOnce();
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://dashboard.invalid/login");
  });

  it("does not let the public demo flag bypass authentication by itself", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DASHBOARD_DEMO_MODE", "false");
    vi.stubEnv("NEXT_PUBLIC_DASHBOARD_DEMO_MODE", "true");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.invalid");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
    getUser.mockResolvedValue({ data: { user: null } });

    const response = await proxy(new NextRequest("https://dashboard.invalid/dashboard"));
    expect(getUser).toHaveBeenCalledOnce();
    expect(response.status).toBe(307);
  });
});
