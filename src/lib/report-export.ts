export type ReportRecord = Record<string, unknown>;

const columns: Array<[string, "player" | "statistics" | "components", string]> = [
  ["Rank", "player", "rank"], ["Player", "player", "name"], ["Performance score", "player", "score"],
  ["Positions", "components", "position"], ["Appearances", "components", "appearances"],
  ["Rated appearances", "components", "ratedAppearances"], ["Average rating", "statistics", "averageRating"],
  ["Goals", "statistics", "goals"], ["Assists", "statistics", "assists"],
  ["Successful passes", "statistics", "passes"], ["Pass attempts", "statistics", "passAttempts"],
  ["Passing accuracy (%)", "statistics", "passingAccuracy"], ["Successful tackles", "statistics", "tackles"],
  ["Saves", "statistics", "saves"], ["Penalty saves", "statistics", "penaltySaves"],
  ["Clean sheets", "statistics", "cleanSheets"], ["Man of the Match", "statistics", "motm"],
  ["Rating component", "components", "averageRating"], ["Position contribution", "components", "positionContribution"],
  ["Consistency and participation", "components", "consistencyParticipation"],
  ["Man of the Match component", "components", "manOfTheMatch"],
  ["Overall component", "components", "overall"], ["Data coverage", "components", "dataCoverage"],
];

function object(value: unknown): ReportRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as ReportRecord : {};
}

function csvCell(value: unknown): string {
  let text = typeof value === "string" || typeof value === "number" ? String(value) : "";
  if (/^[\s]*[=+\-@\t\r]/u.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function reportIsIncomplete(report: ReportRecord): boolean {
  if (typeof report.coverageIncomplete === "boolean") return report.coverageIncomplete;
  return (report.status === "withheld" && report.reason === "a recorded coverage gap overlaps the reporting interval")
    || report.approval != null;
}

export function reportCsv(report: ReportRecord, period: string): string {
  const ranking = Array.isArray(report.performance) ? report.performance : [];
  const header = ["Period", "Coverage", "Scoring model", ...columns.map(([label]) => label)];
  const rows = (ranking.length ? ranking : [null]).map((entry, index) => {
    const player = object(entry);
    const sources = { player, statistics: object(player.statistics), components: object(player.components) };
    return [period, `${report.preliminary === true ? "Preliminary preview; " : ""}${reportIsIncomplete(report) ? "Incomplete: available archived matches only" : "Coverage not marked incomplete"}`,
      report.modelVersion, ...columns.map(([, source, key]) => key === "rank" && entry !== null ? player.rank ?? index + 1 : sources[source][key])];
  });
  return [header, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
