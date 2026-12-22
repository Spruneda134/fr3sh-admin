import { expect, test } from "@playwright/test";

test.skip(process.env.PLAYWRIGHT_APPROVAL_MODE !== "true", "Run with PLAYWRIGHT_APPROVAL_MODE=true.");

test("reviews and explicitly confirms a historical report", async ({ page }, testInfo) => {
  const weekKey="2024-01-01";
  const previewId="11111111-1111-1111-1111-111111111111";
  const regeneratedId="22222222-2222-2222-2222-222222222222";
  const gaps=[{id:"gap-1",startAt:"2024-01-03T00:00:00Z",endAt:"2024-01-04T00:00:00Z",status:"confirmed"}];
  const discrepancies=[{scope:"club",subject:"club",metric:"gamesPlayed",eaDelta:99,archivedDelta:95}];
  let preview:unknown=null;
  let approval:{id:string;weekKey:string;status:string}|null=null;
  let confirmation:unknown;
  let releaseRegeneration:()=>void=()=>{};
  const regenerationGate=new Promise<void>(resolve=>{releaseRegeneration=resolve;});
  await page.route("**/api/dashboard/identity",route=>route.fulfill({json:{identity:"Example administrator",administrator:true,club:"example"}}));
  await page.route("**/api/dashboard/reports**",route=>route.fulfill({json:{
    sessions:[],weekly:[{weekKey,intervalStartAt:"2024-01-01T06:00:00Z",intervalEndAt:"2024-01-08T06:00:00Z",
      status:"withheld",reason:"synchronization has unresolved failures or discrepancies",matchCount:1,
      completenessIssues:{gaps,discrepancies}}],
  }}));
  await page.route("**/api/dashboard/weekly-preview**",async route=>{
    if(route.request().method()==="POST") preview={id:previewId,status:"ready",completedAt:"2024-01-08T18:00:00Z",review:{
      intervalStartAt:"2024-01-01T06:00:00Z",intervalEndAt:"2024-01-08T06:00:00Z",
      gaps,discrepancies,
      matches:[{id:"match-1",completedAt:"2024-01-02T18:00:00Z",opponentName:"Rivals",
        clubScore:2,opponentScore:1,result:"win"}],
      teamStats:{wins:1,draws:0,losses:0,goalsFor:2,goalsAgainst:1},
      ranking:[{playerId:"player-a",name:"Ace",score:85}],
      graphicDigest:"a".repeat(64),
      teamPost:"FR3SH FC | WEEKLY RECAP\nBased on recorded matches.\n1 matches | 1W 0D 0L",
      standoutPost:"WEEKLY STANDOUTS\nBased on recorded matches.\nGoals: Ace (1)",
    }};
    await route.fulfill({json:preview});
  });
  await page.route("**/api/dashboard/weekly-preview-graphic**",route=>route.fulfill({
    contentType:"image/png",body:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lxsAAAAASUVORK5CYII=","base64"),
  }));
  await page.route("**/api/dashboard/weekly-preview-regenerate",async route=>{
    await regenerationGate;
    const previous=preview as {review:Record<string,unknown>};
    preview={id:regeneratedId,status:"ready",completedAt:"2024-01-08T19:00:00Z",
      review:{...previous.review,teamPost:"Updated recap\nBased on recorded matches.",standoutPost:"Updated standouts\nBased on recorded matches."}};
    await route.fulfill({json:{id:regeneratedId,status:"requested"}});
  });
  await page.route("**/api/dashboard/weekly-approvals**",route=>route.fulfill({json:approval?[approval]:[]}));
  await page.route("**/api/dashboard/weekly-approval",async route=>{
    confirmation=route.request().postDataJSON();
    approval={id:"command",weekKey,status:"pending"};
    await route.fulfill({json:approval});
  });
  await page.goto("/dashboard/reports");
  await page.getByRole("button",{name:"Weekly Reports"}).click();
  await expect(page.getByText("No verified outcome data is available for this comparison.")).toBeVisible();
  await expect(page.getByText("club · club · gamesPlayed: EA 99, archived 95")).toBeVisible();
  await page.getByRole("button",{name:"Review & Approve Report"}).click();
  await expect(page.getByText("Coverage gaps to approve")).toBeVisible();
  await expect(page.getByText("Available verified matches (1)")).toBeVisible();
  const panel=page.locator("section").filter({has:page.getByRole("heading",{name:"Weekly publication approval"})});
  await expect(panel.getByText("Ace · 85 points")).toBeVisible();
  await expect(page.getByText("Preliminary worker preview · not a finalized or published report.")).toBeVisible();
  await expect(page.getByRole("img",{name:"Generated weekly team recap graphic"})).toBeVisible();
  await expect(page.getByText(/Preview generated:/)).toBeVisible();
  const confirm=page.getByRole("button",{name:"Queue approved report"});
  await expect(confirm).toBeDisabled();
  await page.getByRole("checkbox").check();
  await page.getByRole("button",{name:"Regenerate preview"}).click();
  await expect(page.getByRole("button",{name:"Requesting preview..."})).toBeDisabled();
  releaseRegeneration();
  await expect(page.getByText("Preview regenerated. Review both posts and the graphic before confirming.")).toBeVisible();
  await expect(page.getByText("Updated recap",{exact:false})).toBeVisible();
  await expect(page.getByText("Updated standouts",{exact:false})).toBeVisible();
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await expect(confirm).toBeDisabled();
  expect(confirmation).toBeUndefined();
  await page.getByRole("checkbox").check();
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.addStyleTag({content:"nextjs-portal { display: none !important; }"});
  await page.screenshot({path:testInfo.outputPath("historical-weekly-preview.png"),fullPage:true,caret:"initial"});
  await panel.screenshot({path:testInfo.outputPath("historical-weekly-approval-panel.png"),caret:"initial"});
  await confirm.click();
  await expect(page.getByText("pending",{exact:true})).toBeVisible();
  expect(confirmation).toMatchObject({previewId:regeneratedId,confirmed:true});
  expect(confirmation).toHaveProperty("idempotencyKey");
  await expect(page.getByRole("button",{name:"Queue approved report"})).toHaveCount(0);
});

test("explains rejected reviews and omits approval for published reports", async ({page})=>{
  let published=false;
  let requested=false;
  await page.route("**/api/dashboard/identity",route=>route.fulfill({json:{identity:"Example administrator",administrator:true,club:"example"}}));
  await page.route("**/api/dashboard/reports**",route=>route.fulfill({json:{sessions:[],weekly:[{
    weekKey:"2024-01-01",status:published?"queued":"withheld",reason:"synchronization unavailable",
    approval:published?{status:"published"}:null,completenessIssues:{gaps:[],discrepancies:[]}
  }]}}));
  await page.route("**/api/dashboard/weekly-approvals**",route=>route.fulfill({json:[]}));
  await page.route("**/api/dashboard/weekly-preview**",async route=>{
    if(route.request().method()==="POST") requested=true;
    await route.fulfill({json:requested?{status:"rejected",detail:"synchronization has unresolved failures or pending verification"}:null});
  });
  await page.route("**/api/dashboard/weekly-preview-regenerate",route=>route.fulfill({status:409,json:{error:"REPORT_NOT_ELIGIBLE"}}));
  await page.goto("/dashboard/reports");
  await page.getByRole("button",{name:"Weekly Reports"}).click();
  await expect(page.getByText("Withholding reason: synchronization unavailable")).toBeVisible();
  await page.getByRole("button",{name:"Check review eligibility"}).click();
  await expect(page.getByText("Preview unavailable: synchronization has unresolved failures or pending verification")).toBeVisible();
  await page.getByRole("button",{name:"Regenerate preview"}).click();
  await expect(page.getByRole("alert").filter({hasText:"REPORT_NOT_ELIGIBLE"})).toBeVisible();
  await expect(page.getByRole("button",{name:"Queue approved report"})).toHaveCount(0);
  published=true;
  await page.reload();
  await page.getByRole("button",{name:"Weekly Reports"}).click();
  await expect(page.getByRole("heading",{name:"Weekly publication approval"})).toHaveCount(0);
});
