"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity, BarChart3, Bell, ChevronLeft, Database, Gauge, LayoutDashboard,
  Menu, Newspaper, Settings, ShieldCheck, SlidersHorizontal, WalletCards, History, Send, X,
} from "lucide-react";

const links = [
  ["/dashboard", "Overview", LayoutDashboard, "Operations"],
  ["/dashboard/health", "System Health", Activity, "Operations"],
  ["/dashboard/metrics", "API Metrics", BarChart3, "Operations"],
  ["/dashboard/publishing", "Publishing Queue", Newspaper, "Publishing"],
  ["/dashboard/published", "Published Posts", Send, "Publishing"],
  ["/dashboard/reports", "Reports", Gauge, "Publishing"],
  ["/dashboard/incidents", "Incidents", ShieldCheck, "Monitoring"],
  ["/dashboard/notifications", "Notifications", Bell, "Monitoring"],
  ["/dashboard/data-integrity", "Data Integrity", Database, "Monitoring"],
  ["/dashboard/controls", "Bot Controls", SlidersHorizontal, "Management"],
  ["/dashboard/billing", "Usage & Billing", WalletCards, "Management"],
  ["/dashboard/audit", "Audit History", History, "Management"],
  ["/dashboard/settings", "Settings", Settings, "Management"],
] as const;

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const isDemo = process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE === "true";
  const [identity,setIdentity]=useState<{identity?:string;administrator?:boolean}|null>(null);
  useEffect(()=>{
    if (isDemo) return;
    let active=true;
    fetch("/api/dashboard/identity",{cache:"no-store"})
      .then(async response=>response.ok?response.json():null)
      .then(value=>{if(active)setIdentity(value);})
      .catch(()=>{if(active)setIdentity(null);});
    return ()=>{active=false};
  },[isDemo]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 1023px)");
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);


  useEffect(() => {
    const close = () => setMobileOpen(false);
    window.addEventListener("popstate", close);
    return () => window.removeEventListener("popstate", close);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previous?.focus();
    };
  }, [mobileOpen]);

  return (
    <div className="min-h-screen bg-[#101113] text-[#f4f1e8]">
      {mobileOpen && <button type="button" className="fixed inset-0 z-35 bg-black/70 lg:hidden" aria-label="Close navigation backdrop" onClick={() => setMobileOpen(false)} />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 border-r border-white/8 bg-[#17181a] transition-all ${collapsed ? "w-[76px]" : "w-[248px]"} ${mobileOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}
        aria-label="Dashboard sidebar"
        aria-hidden={isMobile && !mobileOpen}
        inert={isMobile && !mobileOpen ? true : undefined}
      >
        <div className="flex h-20 items-center border-b border-white/8 px-5">
          <Image src="/crest.webp" alt="Fr3sh FC crest" width={44} height={44} className="shrink-0 object-contain" />
          {!collapsed && <div className="ml-3 min-w-0"><div className="font-semibold">Fr3sh FC</div><div className="text-xs text-[#96999d]">Operations</div></div>}
          {!collapsed && <Link href="/" className="ml-auto hidden text-[10px] text-[#85898d] hover:text-white lg:block" title="View Club Site">Club site</Link>}
          <button className="ml-auto lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X size={18}/></button>
        </div>
        <nav className="space-y-1 p-3" aria-label="Dashboard navigation">
          {links.map(([href, label, Icon, group], index) => {
            const active = pathname === href;
            const showGroup = index === 0 || links[index-1][3] !== group;
            return <div key={href}>{showGroup && !collapsed && <div className="mb-1 mt-3 px-3 text-[10px] font-semibold uppercase tracking-wider text-[#686b6f]">{group}</div>}<Link href={href} title={collapsed ? label : undefined} className={`flex h-11 items-center rounded-md px-3 text-sm transition-colors ${active ? "bg-[#d7b84a]/12 text-[#e4ca67]" : "text-[#aaaeb2] hover:bg-white/5 hover:text-white"}`}>
              <Icon size={18} className="shrink-0" /><span className={collapsed ? "hidden" : "ml-3"}>{label}</span>
            </Link></div>;
          })}
        </nav>
        <button onClick={() => setCollapsed(!collapsed)} className="absolute bottom-5 left-5 hidden h-9 w-9 items-center justify-center rounded-md border border-white/8 text-[#92969a] hover:text-white lg:flex" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
          <ChevronLeft size={16} className={collapsed ? "rotate-180" : ""}/>
        </button>
      </aside>
      <div className={`transition-all ${collapsed ? "lg:pl-[76px]" : "lg:pl-[248px]"}`}>
        <header className="sticky top-0 z-30 flex h-16 items-center border-b border-white/8 bg-[#101113]/95 px-5 backdrop-blur">
          <button className="mr-3 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={21}/></button>
          {isDemo && <div className="rounded-full border border-[#d7b84a]/30 bg-[#d7b84a]/8 px-2 py-1 text-[10px] font-medium text-[#dfc75f]">DEMO</div>}
          <div className="ml-auto flex items-center gap-3">
            <button className="relative h-9 w-9 rounded-md border border-white/8 text-[#aaaeb2]" aria-label="Notifications"><Bell size={16} className="mx-auto"/></button>
            <div className="h-8 w-px bg-white/8"/>
            <div className="text-right"><div className="text-xs font-medium">{isDemo?"Demo Admin":identity?.identity??"Dashboard"}</div><div className="text-[10px] text-[#85898d]">{isDemo?"Synthetic data":identity?.administrator?"Authenticated administrator":"Checking authentication"}</div></div>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#d7b84a] text-xs font-bold text-[#171717]">{isDemo?"DA":identity?.administrator?"AD":"FC"}</div>
          </div>
        </header>
        <main className="p-5 md:p-7">{children}</main>
      </div>
    </div>
  );
}
