import type { Metadata } from "next";
import Link from "next/link";

export const publicMetadata: Metadata = {
  title: { default: "Fr3sh FC", template: "%s · Fr3sh FC" },
  description: "Fr3sh FC club statistics, match archive, players and records.",
};

export function PublicFooter() {
  return (
    <footer className="border-t border-white/8 px-5 py-8 text-xs text-[#777b80]">
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-3">
        <span>Fr3sh FC · EA Sports FC Clubs analytics</span>
        <div className="flex gap-4"><a href="https://x.com/fr3shfc" target="_blank" rel="noreferrer" className="hover:text-white">@fr3shfc</a><Link href="/login" className="hover:text-white">Admin login</Link></div>
      </div>
    </footer>
  );
}
