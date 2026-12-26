import { createPublicClient as createClient } from "@/lib/supabase/public";
import { publicDemo } from "@/lib/public-demo";

const publicDemoEnabled = () => process.env.NODE_ENV !== "production"
  && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE === "true";

export type PublicOverview = {
  club?: { name?: string; established?: number; platform?: string };
  totals?: {
    matchesPlayed?: number; wins?: number; draws?: number; losses?: number;
    winPercentage?: number; goalsFor?: number; goalsAgainst?: number; goalDifference?: number;
  };
  division?: { division?: number; label?:string; season?: number; observedAt?: string; source?: string };
  highestDivision?: string;
  eaSnapshot?:{matchesPlayed?:number;gamesPlayed?:number;wins?:number;draws?:number;losses?:number;winPercentage?:number;goalsFor?:number;goalsAgainst?:number;skillRating?:number;promotions?:number;relegations?:number;division?:number;season?:number;observedAt?:string};
  spotlight?:{topScorer?:{playerId:string;name:string;value:number};topAssister?:{playerId:string;name:string;value:number};highestRating?:{playerId:string;name:string;value:number};manOfTheSession?:{playerId:string;name:string;period:string;startAt:string};manOfTheWeek?:{playerId:string;name:string;weekKey:string}};
  latestMatch?: {
    id?: string; completedAt?: string; opponentName?: string; clubScore?: number;
    completedAtChicago?: string;
    opponentScore?: number; result?: "win"|"draw"|"loss"; competitionType?: string;
  };
  recentMatches?: Array<{
    id:string; completed_at:string; opponent_name:string; club_score:number;
    completed_at_chicago?:string;
    opponent_score:number; result:"win"|"draw"|"loss"; competition_type:string;
  }>;
  latestDataAt?: string;
};

export async function getPublicOverview() {
  if (publicDemoEnabled()) return publicDemo.overview as PublicOverview;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("public_club_overview");
  if (error) throw new Error("Public club data is temporarily unavailable.");
  return data as PublicOverview;
}

export async function getPublicMatches(input: {
  limit?:number; offset?:number; search?:string; competition?:string; result?:string; sort?:string; from?:string; to?:string;
}) {
  if(publicDemoEnabled()) {
    const matches=publicDemo.overview.recentMatches.map(m=>({
      id:m.id,completedAt:m.completed_at,opponentName:m.opponent_name,
      clubScore:m.club_score,opponentScore:m.opponent_score,result:m.result,competitionType:m.competition_type,
    })).filter(m=>!input.search||m.opponentName.toLowerCase().includes(input.search.toLowerCase()));
    return {matches,total:matches.length,limit:input.limit??25,offset:input.offset??0};
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("public_list_matches", {
    p_limit: input.limit ?? 25, p_offset: input.offset ?? 0,
    p_search: input.search || null, p_competition: input.competition || null,
    p_result: input.result || null, p_sort: input.sort || "date_desc",
    p_from: input.from || null, p_to: input.to || null,
  });
  if (error) throw new Error("Public match data is temporarily unavailable.");
  return data as {
    matches:Array<{id:string;completedAt:string;opponentName:string;clubScore:number;opponentScore:number;result:string;competitionType:string}>;
    total:number; limit:number; offset:number;
  };
}

export async function getPublicMatch(id: string): Promise<{match?:{id:string;completedAt:string;completedAtChicago?:string;opponentName:string;clubScore:number;opponentScore:number;result:string;competitionType:string};players:Array<{id:string;name:string;preferredName?:string;accountName?:string;matchPosition?:string;goals?:number;assists?:number;rating?:number;shots?:number;tackleAttempts?:number;completedPasses?:number;passAccuracy?:number;tackles?:number;interceptions?:number;saves?:number;cleanSheet?:boolean;manOfTheMatch?:boolean}>}> {
  if(publicDemoEnabled()) return {
    match:{id,completedAt:"2026-12-20T18:30:00Z",opponentName:"Northbridge FC",clubScore:4,opponentScore:2,result:"win",competitionType:"league"},
    players:[
      {id:"demo-ace",name:"Ace",matchPosition:"Forward",goals:3,assists:1,rating:9.4,shots:6,completedPasses:38,passAccuracy:88,tackleAttempts:2,tackles:1,interceptions:1,saves:0,manOfTheMatch:true},
      {id:"demo-nova",name:"Nova",matchPosition:"Midfielder",goals:1,assists:2,rating:8.9,shots:3,completedPasses:52,passAccuracy:91,tackleAttempts:4,tackles:3,interceptions:2,saves:0,manOfTheMatch:false},
      {id:"demo-keeper",name:"Keeper",matchPosition:"Goalkeeper",goals:0,assists:0,rating:8.2,shots:0,completedPasses:22,passAccuracy:82,tackles:0,interceptions:0,saves:5,cleanSheet:false,manOfTheMatch:false},
    ],
  };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("public_get_match", { p_match_id: id });
  if (error) throw new Error("Match not found or temporarily unavailable.");
  return data as {
    match?:{id:string;completedAt:string;completedAtChicago?:string;opponentName:string;clubScore:number;opponentScore:number;result:string;competitionType:string};
    players:Array<{id:string;name:string;preferredName?:string;accountName?:string;matchPosition?:string;goals?:number;assists?:number;rating?:number;shots?:number;completedPasses?:number;passAccuracy?:number;tackles?:number;interceptions?:number;saves?:number;cleanSheet?:boolean;manOfTheMatch?:boolean}>;
  };
}

type PublicPlayerStats = {appearances?:number;goals?:number;assists?:number;goalsPerMatch?:number;assistsPerMatch?:number;averageRating?:number;manOfTheMatch?:number;asOf?:string};
type PublicDirectoryPlayer = PublicPlayerStats & {id:string;name:string;username?:string;accountName?:string;active?:boolean;position?:string;archive?:PublicPlayerStats};

export async function getPublicPlayers(search?: string): Promise<{players:PublicDirectoryPlayer[];total:number}> {
  if(publicDemoEnabled()) {
    const players=publicDemo.players.filter(p=>!search||p.name.toLowerCase().includes(search.toLowerCase())).map(p=>({
      ...p,archive:{...p},appearances:p.appearances+12,goals:p.goals+18,assists:p.assists+7,
      asOf:"2026-12-20T18:30:00Z",
    }));
    return {players,total:players.length};
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("public_list_players", {
    p_limit: 250, p_offset: 0, p_search: search || null,
  });
  if (error) throw new Error("Public squad data is temporarily unavailable.");
  return data as {
    players:PublicDirectoryPlayer[];
    total:number;
  };
}

export async function getPublicPlayer(id: string, period="all", from?:string, to?:string) {
  if(publicDemoEnabled()) {
    const p=publicDemo.players.find(p=>p.id===id)??publicDemo.players[0];
    const recentAll=[
      {completedAt:"2026-12-20T18:30:00Z",goals:3,assists:1,rating:9.4,matchPosition:"Forward"},
      {completedAt:"2026-12-19T17:15:00Z",goals:1,assists:1,rating:8.7,matchPosition:"Forward"},
      {completedAt:"2026-12-18T20:10:00Z",goals:2,assists:0,rating:8.8,matchPosition:"Forward"},
    ];
    const recent=period==="last5"||period==="last10"||period==="all" ? recentAll : recentAll.slice(0,1);
    const factor=period==="last5"||period==="last10"||period==="all" ? 1 : 1/3;
    const periodStats={
      appearances:Math.max(1,Math.round(p.appearances*factor)),
      goals:Math.max(0,Math.round(p.goals*factor)),
      assists:Math.max(0,Math.round(p.assists*factor)),
      averageRating:p.averageRating,
    };
    return {
      player:{id:p.id,name:p.name,position:p.id==="demo-keeper"?"Goalkeeper":p.id==="demo-guard"?"Defender":"Forward"},
      period,
      stats:{...periodStats,goalsPerMatch:Number((periodStats.goals/periodStats.appearances).toFixed(2)),assistsPerMatch:Number((periodStats.assists/periodStats.appearances).toFixed(2)),completedPasses:p.id==="demo-keeper"?780:920,passAttempts:p.id==="demo-keeper"?860:1060,passAccuracy:p.id==="demo-keeper"?90.7:86.8,tackles:p.id==="demo-guard"?82:31,interceptions:p.id==="demo-guard"?41:18,saves:p.id==="demo-keeper"?96:0,cleanSheets:p.id==="demo-keeper"?14:3,manOfTheMatch:p.manOfTheMatch},
      eaReported:{matchesPlayed:p.appearances+12,goals:p.goals+18,assists:p.assists+7,
        goalsPerMatch:Number(((p.goals+18)/(p.appearances+12)).toFixed(2)),
        assistsPerMatch:Number(((p.assists+7)/(p.appearances+12)).toFixed(2)),
        averageRating:p.averageRating,manOfTheMatch:p.manOfTheMatch,asOf:"2026-12-20T18:30:00Z",
        scope:"Demo EA member endpoint cumulative totals; cross-club career coverage is not verified."},
      recent,
      positionDistribution:[{position:"Forward",matches:periodStats.appearances}],
      manOfTheSession:[{period:"demo-session-1",startAt:"2026-12-20T16:00:00Z",playerId:p.id,playerName:p.name}],
      manOfTheWeek:[{period:"2026-12-14",playerId:p.id,playerName:p.name}],
      coverage:"Demo period data; replacement statistics are calculated from archived matches only.",
    };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("public_get_player_profile", {
    p_player_id:id,p_period:period,p_from:from||null,p_to:to||null,
  });
  if (error) throw new Error("Player not found or temporarily unavailable.");
  return data as {
    player?:{id:string;name:string;position?:string};
    period?:string;
    stats?:{appearances?:number;goals?:number;assists?:number;goalsPerMatch?:number;assistsPerMatch?:number;averageRating?:number;completedPasses?:number;passAttempts?:number;passAccuracy?:number;shots?:number;tackles?:number;interceptions?:number;saves?:number;cleanSheets?:number;manOfTheMatch?:number};
    eaReported?:{matchesPlayed?:number;goals?:number;assists?:number;goalsPerMatch?:number;assistsPerMatch?:number;goalContributions?:number;goalContributionsPerMatch?:number;averageRating?:number;manOfTheMatch?:number;asOf?:string;scope?:string}|null;
    recent:Array<{completedAt:string;goals?:number;assists?:number;rating?:number;matchPosition?:string}>;
    positionDistribution?:Array<{position:string;matches:number}>;
    manOfTheSession?:Array<{period:string;startAt?:string;playerId:string;playerName:string}>;
    manOfTheWeek?:Array<{period:string;intervalStartAt?:string;playerId:string;playerName:string}>;
    coverage:string;
  };
}

export async function getPublicLeaderboard(category = "goals", period="all", from?:string, to?:string) {
  if(publicDemoEnabled()) {
    const rows=publicDemo.players.map(p=>({...p,appearances:p.appearances+(period==="ea"?12:0),goals:p.goals+(period==="ea"?18:0),assists:p.assists+(period==="ea"?7:0),passes:p.id==="demo-keeper"?780:920,passAttempts:p.id==="demo-keeper"?860:1060,passAccuracy:p.id==="demo-keeper"?90.7:86.8,tackles:p.id==="demo-guard"?82:31,interceptions:p.id==="demo-guard"?41:18,saves:p.id==="demo-keeper"?96:0,cleanSheets:p.id==="demo-keeper"?14:3}));
    return {category,eligibility:{minimumAppearances:category==="average_rating"||category==="pass_accuracy"?2:1,minimumPassAttempts:category==="pass_accuracy"?20:null},rows};
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("public_leaderboard", {
    p_category:category,p_period:period,p_from:from||null,p_to:to||null,
  });
  if (error) throw new Error("Public leaderboard data is temporarily unavailable.");
  return data as {
    category:string;
    eligibility:{minimumAppearances:number;minimumPassAttempts?:number|null};
    rows:Array<{id:string;name:string;appearances:number;goals?:number;assists?:number;averageRating?:number;passes?:number;passAccuracy?:number;tackles?:number;interceptions?:number;saves?:number;manOfTheMatch?:number;cleanSheets?:number}>;
  };
}

export async function getPublicReports() {
  if(publicDemoEnabled()) return {
    sessions:[{id:"demo-session-1",startAt:"2026-12-20T16:00:00Z",endAt:"2026-12-20T20:00:00Z",wins:3,draws:1,losses:0,goalsFor:10,goalsAgainst:4,coverageIncomplete:false,manOfTheSession:{playerId:"demo-nova",playerName:"Nova"}}],
    weekly:[{weekKey:"2026-12-14",intervalStartAt:"2026-12-14T06:00:00Z",intervalEndAt:"2026-12-21T06:00:00Z",status:"queued",matchCount:6,matchIds:["demo-match-044","demo-match-045","demo-match-046","demo-match-047","demo-match-048"],manOfTheWeek:{playerId:"demo-ace",playerName:"Ace"}}],
  };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("public_reports");
  if (error) throw new Error("Public reports are temporarily unavailable.");
  return data as {
    sessions:Array<{id:string;startAt:string;startAtChicago?:string;endAt?:string;endAtChicago?:string;wins:number;draws:number;losses:number;goalsFor:number;goalsAgainst:number;coverageIncomplete?:boolean;manOfTheSession?:{playerId:string;playerName:string}}>;
    weekly:Array<{weekKey:string;intervalStartAt:string;intervalStartChicago?:string;intervalEndAt:string;intervalEndChicago?:string;matchCount:number;manOfTheWeek?:{playerId:string;playerName:string}}>;
  };
}

export async function getPublicReportDetail(type:"session"|"weekly",id:string) {
  if(publicDemoEnabled()) {
    if(type==="weekly") return {type:"weekly",weekKey:id,intervalStartChicago:"2026-12-14T06:00:00-06:00",intervalEndChicago:"2026-12-21T06:00:00-06:00",matchCount:5,matchIds:["demo-match-044","demo-match-045","demo-match-046","demo-match-047","demo-match-048"],matchesDetail:[
      {id:"demo-match-048",completedAtChicago:"2026-12-20T12:30:00-06:00",opponentName:"Northbridge FC",clubScore:4,opponentScore:2,result:"win"},
    ]};
    return {type:"session",id,startAtChicago:"2026-12-20T10:00:00-06:00",endAtChicago:"2026-12-20T14:00:00-06:00",matches:4,wins:3,draws:1,losses:0,goalsFor:10,goalsAgainst:4,goalDifference:6,coverageIncomplete:false,matchIds:["demo-match-045","demo-match-046","demo-match-047","demo-match-048"],matchesDetail:[{id:"demo-match-048",completedAtChicago:"2026-12-20T12:30:00-06:00",opponentName:"Northbridge FC",clubScore:4,opponentScore:2,result:"win"}]};
  }
  const supabase=await createClient();
  const {data,error}=await supabase.rpc("public_report_detail",{p_type:type,p_id:id});
  if(error) throw new Error("Report detail is temporarily unavailable.");
  return data as Record<string,unknown>;
}

export async function getPublicComparison(playerA:string,playerB:string,source="ea"): Promise<{coverage:string;players:Array<Record<string,string|number>>}> {
  if (publicDemoEnabled()) {
    const a=publicDemo.players.find(p=>p.id===playerA) ?? publicDemo.players[0];
    const b=publicDemo.players.find(p=>p.id===playerB) ?? publicDemo.players[1];
    const stats=(p:typeof publicDemo.players[number])=>{
      const appearances=p.appearances+(source==="ea"?12:0);
      const goals=p.goals+(source==="ea"?18:0);
      const assists=p.assists+(source==="ea"?7:0);
      const shared={id:p.id,name:p.name,appearances,goals,assists,goalContributions:goals+assists,
        goalsPerMatch:Number((goals/appearances).toFixed(2)),assistsPerMatch:Number((assists/appearances).toFixed(2)),
        averageRating:p.averageRating,manOfTheMatch:p.manOfTheMatch};
      return source==="ea"?{...shared,asOf:"2026-12-20T18:30:00Z"}:{...shared,
        completedPasses:p.id==="demo-keeper"?780:920,passAttempts:p.id==="demo-keeper"?860:1060,
        passAccuracy:p.id==="demo-keeper"?90.7:86.8,tackles:p.id==="demo-guard"?82:31,
        interceptions:p.id==="demo-guard"?41:18,saves:p.id==="demo-keeper"?96:0,cleanSheets:p.id==="demo-keeper"?14:3};
    };
    return {coverage:source==="ea"?"Synthetic demo EA cumulative totals.":"Synthetic demo archive totals.",players:[stats(a),stats(b)]};
  }
  const supabase=await createClient();
  const {data,error}=await supabase.rpc("public_player_comparison",{p_player_a:playerA,p_player_b:playerB,p_source:source});
  if(error) throw new Error("Comparison data is temporarily unavailable.");
  return data as {coverage:string;players:Array<Record<string,string|number>>};
}

export async function getPublicChemistry(minMatches=2) {
  if (publicDemoEnabled()) return {
    minimumSharedMatches:minMatches,
    pairs:[
      {playerA:"demo-ace",playerAName:"Ace",playerB:"demo-nova",playerBName:"Nova",matches:21,wins:14,draws:4,losses:3,winPercentage:66.7,goalsForPerMatch:2.8,goalsAgainstPerMatch:1.4,goalDifference:30},
      {playerA:"demo-nova",playerAName:"Nova",playerB:"demo-guard",playerBName:"Guard",matches:18,wins:10,draws:5,losses:3,winPercentage:55.6,goalsForPerMatch:2.3,goalsAgainstPerMatch:1.2,goalDifference:20},
    ],
    withWithout:[
      {playerId:"demo-ace",playerName:"Ace",withMatches:38,withWins:22,withWinPercentage:57.9,withGoalsForPerMatch:2.6,withGoalsAgainstPerMatch:1.5,withoutMatches:10,withoutWins:4,withoutWinPercentage:40,withoutGoalsForPerMatch:1.8,withoutGoalsAgainstPerMatch:2.1},
      {playerId:"demo-nova",playerName:"Nova",withMatches:35,withWins:21,withWinPercentage:60,withGoalsForPerMatch:2.5,withGoalsAgainstPerMatch:1.4,withoutMatches:13,withoutWins:5,withoutWinPercentage:38.5,withoutGoalsForPerMatch:1.7,withoutGoalsAgainstPerMatch:2},
    ],
    lineups:[
      {playerIds:["demo-ace","demo-nova","demo-guard","demo-keeper"],players:[{id:"demo-ace",name:"Ace"},{id:"demo-nova",name:"Nova"},{id:"demo-guard",name:"Guard"},{id:"demo-keeper",name:"Keeper"}],matches:12,wins:8,draws:2,losses:2,winPercentage:66.7,goalsForPerMatch:2.8,goalsAgainstPerMatch:1.3},
    ],
  };
  const supabase=await createClient();
  const {data,error}=await supabase.rpc("public_club_chemistry",{p_min_matches:minMatches});
  if(error) throw new Error("Chemistry data is temporarily unavailable.");
  return data as {
    minimumSharedMatches:number;
    pairs:Array<{playerA:string;playerAName:string;playerB:string;playerBName:string;matches:number;wins:number;draws:number;losses:number;winPercentage:number;goalsForPerMatch:number;goalsAgainstPerMatch:number;goalDifference:number}>;
    withWithout:Array<{playerId:string;playerName:string;withMatches:number;withWins:number;withWinPercentage:number;withGoalsForPerMatch:number;withGoalsAgainstPerMatch:number;withoutMatches:number;withoutWins:number;withoutWinPercentage:number;withoutGoalsForPerMatch:number;withoutGoalsAgainstPerMatch:number}>;
    lineups:Array<{playerIds:string[];players?:Array<{id:string;name:string}>;matches:number;wins:number;draws:number;losses:number;winPercentage:number;goalsForPerMatch:number;goalsAgainstPerMatch:number}>;
  };
}

export async function getPublicHeadToHead(search?:string) {
  if(publicDemoEnabled()) return {opponents:[
    {name:"Northbridge FC",matches:8,wins:5,draws:1,losses:2,goalsFor:21,goalsAgainst:12,goalDifference:9,winPercentage:62.5,latestMatch:"2026-12-20T18:30:00Z"},
    {name:"Atlas Eleven",matches:6,wins:3,draws:2,losses:1,goalsFor:14,goalsAgainst:9,goalDifference:5,winPercentage:50,latestMatch:"2026-12-19T17:15:00Z"},
  ].filter(r=>!search||r.name.toLowerCase().includes(search.toLowerCase()))};
  const supabase=await createClient();
  const {data,error}=await supabase.rpc("public_head_to_head",{p_search:search||null});
  if(error) throw new Error("Opponent history is temporarily unavailable.");
  return data as {opponents:Array<Record<string,string|number>>};
}

export async function getPublicRecords() {
  if(publicDemoEnabled()) return {
    team:{
      biggestVictory:{value:7,matchId:"demo-match-031"},
      heaviestDefeat:{value:4,matchId:"demo-match-019"},
      mostGoalsScored:{value:8,matchId:"demo-match-031"},
      highestScoringMatch:{value:11,matchId:"demo-match-031"},
    },
    players:{
      mostGoalsInMatch:{value:5,playerId:"demo-ace",matchId:"demo-match-031"},
      mostAssistsInMatch:{value:4,playerId:"demo-nova",matchId:"demo-match-031"},
      mostSavesInMatch:{value:12,playerId:"demo-keeper",matchId:"demo-match-027"},
      highestMatchRating:{value:10,playerId:"demo-ace",matchId:"demo-match-031"},
    },
    coverage:"Demo archive records. Replacement data is limited to the stored archive.",
  };
  const supabase=await createClient();
  const {data,error}=await supabase.rpc("public_club_records");
  if(error) throw new Error("Club records are temporarily unavailable.");
  return data as {team:Record<string,{value:number;matchId:string}>;players:Record<string,{value:number;playerId:string;matchId:string}>;coverage:string};
}

export async function getPublicAwards(month?:string) {
  if(publicDemoEnabled()) return {
    motm:[{playerId:"demo-ace",playerName:"Ace",awards:9},{playerId:"demo-nova",playerName:"Nova",awards:7}],
    manOfTheSession:[{playerId:"demo-nova",playerName:"Nova",awards:4},{playerId:"demo-ace",playerName:"Ace",awards:3}],
    manOfTheWeek:[{playerId:"demo-ace",playerName:"Ace",awards:5},{playerId:"demo-nova",playerName:"Nova",awards:2}],
    goldenBoot:[{playerId:"demo-ace",playerName:"Ace",value:31},{playerId:"demo-nova",playerName:"Nova",value:8}],
    playmaker:[{playerId:"demo-nova",playerName:"Nova",value:24},{playerId:"demo-ace",playerName:"Ace",value:14}],
    defender:[{playerId:"demo-guard",playerName:"Guard",value:82}],
    goalkeeper:[{playerId:"demo-keeper",playerName:"Keeper",value:96,cleanSheets:14}],
    coverage:"Demo awards. These totals use an explicit archived-match method.",
  };
  const supabase=await createClient();
  const {data,error}=await supabase.rpc("public_awards",{p_month:month||null});
  if(error) throw new Error("Awards data is temporarily unavailable.");
  return data as {motm:Array<Record<string,string|number>>;manOfTheSession:Array<Record<string,string|number>>;manOfTheWeek:Array<Record<string,string|number>>;goldenBoot:Array<Record<string,string|number>>;playmaker:Array<Record<string,string|number>>;defender:Array<Record<string,string|number>>;goalkeeper:Array<Record<string,string|number>>;coverage:string};
}
