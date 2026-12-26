"use client";

import { Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function PublicPerformanceChart({ rows }: { rows:Array<{completed_at:string;completed_at_chicago?:string;opponent_name?:string;club_score:number;opponent_score:number}> }) {
  const data=[...rows].reverse().map(row=>({
    date:new Date(row.completed_at_chicago ?? row.completed_at).toLocaleDateString("en-US",{timeZone:"America/Chicago",month:"short",day:"numeric"}),
    for:row.club_score,
    against:row.opponent_score,
    opponent:row.opponent_name,
  }));
  if (!data.length) return <div className="flex h-52 items-center justify-center text-sm text-[#777b80]">No archived match data yet.</div>;
  return (
    <div className="h-52" role="img" aria-label="Goals scored and conceded in recent archived matches">
      <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
        <LineChart data={data}>
          <XAxis dataKey="date" stroke="#777b80" fontSize={11}/>
          <YAxis allowDecimals={false} stroke="#777b80" fontSize={11}/>
          <Tooltip contentStyle={{background:"#202124",border:"1px solid rgba(255,255,255,.1)",borderRadius:6,fontSize:12}} labelFormatter={(_,payload)=>payload?.[0]?.payload?.opponent?`${payload[0].payload.date} · ${payload[0].payload.opponent} ${payload[0].payload.for}-${payload[0].payload.against}`:undefined}/>
          <Legend/>
          <Line type="monotone" dataKey="for" name="Goals for" stroke="#d7b84a" strokeWidth={2} dot={{r:3}}/>
          <Line type="monotone" dataKey="against" name="Goals against" stroke="#e26767" strokeWidth={2} dot={{r:3}}/>
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
