"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";

const links = [
  ["/", "Overview"], ["/matches", "Matches"], ["/squad", "Squad"],
  ["/leaderboards", "Leaderboards"], ["/compare", "Compare"],
  ["/chemistry", "Chemistry"], ["/reports", "Reports"],
  ["/records", "Records"], ["/awards", "Awards"], ["/head-to-head", "Head-to-head"],
] as const;

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const firstLink = useRef<HTMLAnchorElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const isDemo = process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_DASHBOARD_DEMO_MODE === "true";

  useEffect(() => {
    const onPop = () => setOpen(false);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement|null;
    const onKey = (event:KeyboardEvent) => {
      if (event.key==="Escape") setOpen(false);
    };
    const overflow=document.body.style.overflow;
    document.body.style.overflow="hidden";
    document.addEventListener("keydown",onKey);
    closeButton.current?.focus();
    return () => {
      document.removeEventListener("keydown",onKey);
      document.body.style.overflow=overflow;
      previous?.focus();
    };
  }, [open]);

  return (
    <div className="min-h-screen bg-[#101113] text-[#f4f1e8]">
      {open && <button className="fixed inset-0 z-40 bg-black/70 lg:hidden" aria-label="Close navigation" onClick={() => setOpen(false)} />}
      <header className="sticky top-0 z-30 border-b border-white/8 bg-[#101113]/95 backdrop-blur">
        {isDemo&&<div className="border-b border-[#d7b84a]/20 bg-[#d7b84a]/8 px-4 py-1 text-center text-[10px] font-bold uppercase tracking-[0.18em] text-[#dfc75f]">Demo data</div>}
        <div className="mx-auto flex h-16 max-w-[1180px] items-center px-4 lg:px-6">
          <Link href="/" className="flex items-center gap-2" aria-label="Fr3sh FC home">
            <Image src="/crest.webp" alt="" width={38} height={38} className="object-contain"/>
            <span className="text-sm font-bold tracking-wide">FR3SH FC</span>
          </Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Public navigation">
            {links.slice(1).map(([href,label]) => (
              <Link key={href} href={href} className={`ml-1 rounded-md px-3 py-2 text-xs ${pathname===href?"bg-[#d7b84a]/12 text-[#e4ca67]":"text-[#a7aaad] hover:bg-white/5 hover:text-white"}`}>{label}</Link>
            ))}
          </nav>
          <Link href="/login" className="ml-auto hidden text-xs text-[#85898d] hover:text-white lg:block">Admin login</Link>
          <button ref={closeButton} className="ml-auto flex h-9 w-9 items-center justify-center lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="public-mobile-nav" aria-label={open?"Close navigation":"Open navigation"}>
            {open?<X size={20}/>:<Menu size={20}/>}
          </button>
        </div>
      </header>
      <aside id="public-mobile-nav" className={`fixed inset-y-0 right-0 z-50 w-[280px] border-l border-white/8 bg-[#17181a] transition-transform lg:hidden ${open?"translate-x-0":"translate-x-full"}`} aria-hidden={!open} inert={!open?true:undefined}>
        <div className="flex h-16 items-center border-b border-white/8 px-5"><span className="text-sm font-bold">FR3SH FC</span></div>
        <nav className="p-3" aria-label="Mobile public navigation">
          {links.map(([href,label],index) => (
            <Link ref={index===0?firstLink:undefined} key={href} href={href} tabIndex={open?0:-1} onClick={() => setOpen(false)} className={`block rounded-md px-3 py-3 text-sm ${pathname===href?"bg-[#d7b84a]/12 text-[#e4ca67]":"text-[#aaaeb2] hover:bg-white/5"}`}>{label}</Link>
          ))}
        </nav>
      </aside>
      <main>{children}</main>
    </div>
  );
}
