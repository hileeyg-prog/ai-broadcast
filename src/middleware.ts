import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, gateOn, validToken } from "@/lib/session";
const OPEN = ["/login", "/api/login", "/api/health", "/manifest.webmanifest", "/sw.js", "/icons/", "/_next/", "/favicon"];
export async function middleware(req: NextRequest) {
  if (!gateOn()) return NextResponse.next();
  const p = req.nextUrl.pathname;
  if (OPEN.some((o) => p.startsWith(o))) return NextResponse.next();
  if (p.endsWith("/continue") && process.env.APP_SECRET && req.headers.get("x-internal") === process.env.APP_SECRET) return NextResponse.next();
  if (await validToken(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  if (p.startsWith("/api/")) return NextResponse.json({ error: "잠겨 있습니다" }, { status: 401 });
  const u = req.nextUrl.clone(); u.pathname = "/login"; u.search = ""; return NextResponse.redirect(u);
}
export const config = { matcher: "/((?!_next/static|_next/image).*)" };
