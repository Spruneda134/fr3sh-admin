import { Suspense } from "react";
import { PublicShell } from "@/components/public-shell";
import { PublicFooter } from "@/app/public-layout";

export const instant = false;

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <><Suspense fallback={null}><PublicShell>{children}</PublicShell></Suspense><PublicFooter /></>;
}
