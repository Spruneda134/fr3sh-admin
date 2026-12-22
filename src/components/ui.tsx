import type { LucideIcon } from "lucide-react";

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-lg border border-white/8 bg-[#191a1c] ${className}`}>{children}</section>;
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-xl font-semibold tracking-tight">{title}</h1>{description && <p className="mt-1 text-sm text-[#96999d]">{description}</p>}</div>{action}</div>;
}

export function StatusBadge({ state }: { state: string }) {
  const colors: Record<string, string> = {
    healthy: "border-green-500/25 bg-green-500/10 text-green-400",
    degraded: "border-amber-500/25 bg-amber-500/10 text-amber-400",
    unhealthy: "border-red-500/25 bg-red-500/10 text-red-400",
    warning: "border-amber-500/25 bg-amber-500/10 text-amber-400",
    high: "border-orange-500/25 bg-orange-500/10 text-orange-400",
    critical: "border-red-500/25 bg-red-500/10 text-red-400",
    active: "border-red-500/25 bg-red-500/10 text-red-400",
    acknowledged: "border-amber-500/25 bg-amber-500/10 text-amber-400",
    resolved: "border-green-500/25 bg-green-500/10 text-green-400",
    archived: "border-white/10 bg-white/5 text-[#aaa]",
    published: "border-green-500/25 bg-green-500/10 text-green-400",
    queued: "border-[#d7b84a]/25 bg-[#d7b84a]/10 text-[#dfc75f]",
    pending: "border-[#d7b84a]/25 bg-[#d7b84a]/10 text-[#dfc75f]",
    processing: "border-blue-500/25 bg-blue-500/10 text-blue-400",
    failed: "border-red-500/25 bg-red-500/10 text-red-400",
    rejected: "border-red-500/25 bg-red-500/10 text-red-400",
    disabled: "border-white/10 bg-white/5 text-[#aaa]",
  };
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${colors[state] ?? colors.disabled}`}>{state}</span>;
}

export function MetricCard({ label, value, detail, icon: Icon }: { label: string; value: string | number; detail: string; icon: LucideIcon }) {
  return <Card className="p-4"><div className="flex items-start justify-between"><div><div className="text-xs text-[#92969a]">{label}</div><div className="mt-2 text-2xl font-semibold">{value}</div><div className="mt-1 text-xs text-[#777b80]">{detail}</div></div><div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#d7b84a]/10 text-[#d7b84a]"><Icon size={17}/></div></div></Card>;
}
