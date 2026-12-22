import { describe, expect, it } from "vitest";
import { reportCsv, reportIsIncomplete } from "./report-export";

describe("report exports", () => {
  it("quotes names, prevents spreadsheet formulas, and retains missing values and scoring components", () => {
    const csv = reportCsv({ modelVersion: "v2", performance: [{
      name: '=HYPERLINK("example")', score: 85, playerId: "private-id",
      statistics: { goals: 0 }, components: { position: "ST, CAM", positionContribution: 42 }
    }] }, "Session");
    expect(csv).toContain('"\'=HYPERLINK(""example"")"');
    expect(csv).toContain('"ST, CAM"');
    expect(csv).toContain('"Position contribution"');
    expect(csv).toContain('"42"');
    expect(csv).not.toContain("private-id");
    expect(csv.split("\r\n")[1]).toContain('"0"');
  });

  it("labels withheld and approved weeks incomplete", () => {
    const gap = { status: "withheld", reason: "a recorded coverage gap overlaps the reporting interval" };
    expect(reportIsIncomplete(gap)).toBe(true);
    expect(reportIsIncomplete({ status: "withheld", reason: "too few matches" })).toBe(false);
    expect(reportIsIncomplete({ status: "queued", approval: { status: "queued" } })).toBe(true);
    expect(reportIsIncomplete({ coverageIncomplete: false })).toBe(false);
    expect(reportIsIncomplete({ coverageIncomplete: false, approval: { status: "rejected" } })).toBe(false);
    expect(reportCsv({ ...gap, performance: [] }, "Week"))
      .toContain("Incomplete: available archived matches only");
    expect(reportCsv({ preliminary:true, coverageIncomplete:true }, "Week"))
      .toContain("Preliminary preview; Incomplete: available archived matches only");
  });

  it("includes every player in a large leaderboard and preserves long names", () => {
    const longName = "Long player name ".repeat(20);
    const performance = Array.from({length:150}, (_,index)=>({name:index===149?longName:`Player ${index}`,score:index}));
    const csv=reportCsv({performance}, "Session");
    expect(csv).toContain(longName);
    expect(csv.trimEnd().split("\r\n")).toHaveLength(151);
  });
});
