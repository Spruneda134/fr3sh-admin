"use client";

import { useLiveDashboard } from "@/lib/use-live-dashboard";
import { PlaceholderPage } from "@/components/placeholder-page";
import { StatusBadge } from "@/components/ui";

export default function PublishedPage(){
  const live=useLiveDashboard("publishing",{status:"published",limit:50,offset:0});
  const isDemo=process.env.NODE_ENV!=="production" && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE==="true";
  const payload=!isDemo?live.data as {items?:Array<Record<string,unknown>>}|null:null;
  const liveRows=(payload?.items??[]).map(post=>[
    String(post.event_id??"Unknown"),String(post.text??""),post.published_at?String(post.published_at):"Unavailable",
    post.graphic_decision&&typeof post.graphic_decision==="object"?
      String((post.graphic_decision as Record<string,unknown>).outcome??"Unknown"):"Unknown",
    post.x_tweet_id?<a key={String(post.id)} className="text-[#d7b84a]" href={`https://x.com/i/web/status/${String(post.x_tweet_id)}`}>View post ↗</a>:<StatusBadge key={String(post.id)} state="disabled"/>,
  ]);
  const demoRows=[
    ["MATCH_WIN","Fr3sh FC 3-1 Example FC","Dec 20 9:42 AM","ready","View post ↗"],
  ];
  return <PlaceholderPage title="Published Posts" description="Stored publication history with known X post links" columns={["Event","Text","Published","Graphic","Post"]} rows={isDemo?demoRows:liveRows}/>;
}
