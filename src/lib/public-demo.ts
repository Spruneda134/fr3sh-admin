export const publicDemo = {
  overview: {
    club: {name:"Fr3sh FC",established:2023,platform:"EA Sports FC 27 Clubs"},
    totals:{matchesPlayed:48,wins:26,draws:9,losses:13,winPercentage:54.2,goalsFor:112,goalsAgainst:78,goalDifference:34},
    division:{division:3,season:6,observedAt:"2026-12-20T18:30:00Z",source:"currentSeasonLeaderboard/search"},
    eaSnapshot:{gamesPlayed:48,wins:26,draws:9,losses:13,goalsFor:112,goalsAgainst:78,skillRating:1850,promotions:4,relegations:2,observedAt:"2026-12-20T18:30:00Z"},
    spotlight:{topScorer:{playerId:"demo-ace",name:"Ace",value:31},topAssister:{playerId:"demo-nova",name:"Nova",value:24},highestRating:{playerId:"demo-ace",name:"Ace",value:8.6},manOfTheSession:{playerId:"demo-nova",name:"Nova",period:"demo-session-1",startAt:"2026-12-20T16:00:00Z"},manOfTheWeek:{playerId:"demo-ace",name:"Ace",weekKey:"2026-12-14"}},
    latestMatch:{id:"demo-match-048",completedAt:"2026-12-20T18:30:00Z",opponentName:"Northbridge FC",clubScore:4,opponentScore:2,result:"win" as const,competitionType:"league"},
    recentMatches:[
      {id:"demo-match-048",completed_at:"2026-12-20T18:30:00Z",opponent_name:"Northbridge FC",club_score:4,opponent_score:2,result:"win" as const,competition_type:"league"},
      {id:"demo-match-047",completed_at:"2026-12-19T17:15:00Z",opponent_name:"Atlas Eleven",club_score:2,opponent_score:2,result:"draw" as const,competition_type:"league"},
      {id:"demo-match-046",completed_at:"2026-12-18T20:10:00Z",opponent_name:"Kingside",club_score:3,opponent_score:1,result:"win" as const,competition_type:"friendly"},
      {id:"demo-match-045",completed_at:"2026-12-14T18:45:00Z",opponent_name:"West End Union",club_score:1,opponent_score:3,result:"loss" as const,competition_type:"league"},
    ],
    latestDataAt:"2026-12-20T18:30:00Z",
  },
  players:[
    {id:"demo-ace",name:"Ace",appearances:38,goals:31,assists:14,averageRating:8.6,manOfTheMatch:9},
    {id:"demo-nova",name:"Nova",appearances:35,goals:8,assists:24,averageRating:8.4,manOfTheMatch:7},
    {id:"demo-keeper",name:"Keeper",appearances:31,goals:0,assists:2,averageRating:8.1,manOfTheMatch:5},
    {id:"demo-guard",name:"Guard",appearances:29,goals:3,assists:5,averageRating:7.9,manOfTheMatch:4},
  ],
};
