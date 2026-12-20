import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const redirect = request.nextUrl.searchParams.get("next") ?? "/dashboard";
  if (!code) return NextResponse.redirect(new URL("/login", request.url));
  if (!/^\/(?![\/\\])[^\\]*$/u.test(redirect) || [...redirect].some(char=>char.charCodeAt(0)<32)) {
    return new NextResponse("Invalid redirect destination", {status:400});
  }
  const response = NextResponse.redirect(new URL(redirect, request.url));
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies) => cookies.forEach(({name,value,options}) => response.cookies.set(name,value,options)),
    }}
  );
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL("/login", request.url));
  return response;
}
