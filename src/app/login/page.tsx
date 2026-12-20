"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";

export default function LoginPage() {
  const router = useRouter();
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setError("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError("Invalid credentials or expired session.");
    else router.push("/dashboard");
    setLoading(false);
  }

  return <main className="flex min-h-screen items-center justify-center bg-[#101113] px-5">
    <form onSubmit={submit} className="w-full max-w-sm rounded-lg border border-white/8 bg-[#191a1c] p-6">
      <Image src="/crest.webp" alt="Fr3sh FC crest" width={56} height={56} className="mx-auto"/>
      <h1 className="mt-4 text-center text-xl font-semibold text-[#f4f1e8]">Fr3sh FC Operations</h1>
      <p className="mt-1 text-center text-sm text-[#96999d]">Administrator sign in</p>
      <label className="mt-6 block text-xs text-[#aaa]">Email<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 h-10 w-full rounded-md border border-white/10 bg-[#111214] px-3 text-sm outline-none focus:border-[#d7b84a]"/></label>
      <label className="mt-4 block text-xs text-[#aaa]">Password<input required type="password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 h-10 w-full rounded-md border border-white/10 bg-[#111214] px-3 text-sm outline-none focus:border-[#d7b84a]"/></label>
      {error && <p role="alert" className="mt-3 text-xs text-red-400">{error}</p>}
      <button disabled={loading} className="mt-5 h-10 w-full rounded-md bg-[#d7b84a] text-sm font-semibold text-[#171717] disabled:opacity-60">{loading ? "Signing in..." : "Sign in"}</button>
    </form>
  </main>;
}
