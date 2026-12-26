import { DashboardShell } from "@/components/dashboard-shell";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Operations", template: "%s · Fr3sh FC Operations" },
  robots: { index:false, follow:false, nocache:true },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
