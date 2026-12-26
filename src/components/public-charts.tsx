"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function PlayerTrendChart({rows}:{rows:Array<{completedAt:string;goals?:number;assists?:number;rating?:number}>}) {
  const data=[...rows].reverse().map((row,index)=>({
    period:`${index+1}`,
    rating:row.rating,
    goals:row.goals,
    assists:row.assists,
  }));
  return <div className="h-64" role="img" aria-label="Recent player goals, assists and rating">
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data}>
        <CartesianGrid stroke="#ffffff" strokeOpacity={0.06} vertical={false}/>
        <XAxis dataKey="period" stroke="#777b80" fontSize={11}/>
        <YAxis stroke="#777b80" fontSize={11}/>
        <Tooltip contentStyle={{background:"#202124",border:"1px solid rgba(255,255,255,.1)",borderRadius:6,fontSize:12}}/>
        <Line type="monotone" dataKey="rating" name="Rating" stroke="#d7b84a" strokeWidth={2} dot={{r:3}}/>
        <Line type="monotone" dataKey="goals" name="Goals" stroke="#63c174" strokeWidth={2} dot={false}/>
        <Line type="monotone" dataKey="assists" name="Assists" stroke="#72a7d8" strokeWidth={2} dot={false}/>
      </LineChart>
    </ResponsiveContainer>
  </div>;
}

export function ComparisonChart({players}:{players:Array<Record<string,string|number>>}) {
  const categories=[
    ["Goals","goals"],["Assists","assists"],["Avg rating","averageRating"],
    ["Pass accuracy","passAccuracy"],["Tackles","tackles"],["Saves","saves"],
  ];
  const data=categories.map(([label,key])=>({
    metric:String(label),
    [String(players[0]?.name??"Player 1")]:Number(players[0]?.[key]??0),
    [String(players[1]?.name??"Player 2")]:Number(players[1]?.[key]??0),
  }));
  const a=String(players[0]?.name??"Player 1");
  const b=String(players[1]?.name??"Player 2");
  return <div className="h-72" role="img" aria-label="Side-by-side player comparison chart">
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{left:18,right:12}}>
        <CartesianGrid stroke="#ffffff" strokeOpacity={0.06} horizontal={false}/>
        <XAxis type="number" stroke="#777b80" fontSize={11}/>
        <YAxis type="category" dataKey="metric" width={90} stroke="#777b80" fontSize={11}/>
        <Tooltip contentStyle={{background:"#202124",border:"1px solid rgba(255,255,255,.1)",borderRadius:6,fontSize:12}}/>
        <Bar dataKey={a} fill="#d7b84a" radius={[0,3,3,0]}/>
        <Bar dataKey={b} fill="#72a7d8" radius={[0,3,3,0]}/>
      </BarChart>
    </ResponsiveContainer>
  </div>;
}
