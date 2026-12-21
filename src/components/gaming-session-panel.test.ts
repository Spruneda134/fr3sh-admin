import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GamingSessionPanel } from "./gaming-session-panel";

const mocks=vi.hoisted(()=>({live:vi.fn()}));
vi.mock("@/lib/use-live-dashboard",()=>({useLiveDashboard:mocks.live}));
vi.mock("@/components/ui",()=>({Card:({children}:{children:ReactNode})=>createElement("div",null,children)}));

describe("gaming session actions",()=>{
  afterEach(()=>{ vi.unstubAllEnvs(); vi.clearAllMocks(); });
  function render(data:unknown) {
    vi.stubEnv("NEXT_PUBLIC_DASHBOARD_DEMO_MODE","false");
    mocks.live.mockReturnValue({data,loading:false,error:null,refresh:vi.fn()});
    return renderToStaticMarkup(createElement(GamingSessionPanel));
  }
  it("only offers start when there is no active session and hides old statistics",()=>{
    const html=render({session:{active:false,wins:55},commands:[]});
    expect(html).toContain("Start session");
    expect(html).not.toContain("End session");
    expect(html).not.toContain("55");
    expect(html).not.toContain("Return to automatic");
  });
  it("only offers end when active and disables it while a command is processing",()=>{
    const html=render({session:{active:true,wins:3},commands:[{id:"1",commandType:"end_session_recap",status:"processing"}]});
    expect(html).toContain("End session &amp; recap");
    expect(html).not.toContain("Start session");
    expect(html).toContain("disabled");
    expect(html).toContain("Ending");
  });
});
