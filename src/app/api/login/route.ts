import { NextResponse } from "next/server";
import { COOKIE, makeToken } from "@/lib/session";
const tries = new Map<string, { n: number; t: number }>();
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "?";
  const t = tries.get(ip); if (t && t.n >= 5 && Date.now() - t.t < 10 * 60e3) return NextResponse.json({ error: "10분 뒤에 다시 시도해 주세요" }, { status: 429 });
  const { code } = (await req.json()) as { code: string };
  if (!process.env.APP_PASSCODE || String(code ?? "").trim() !== process.env.APP_PASSCODE.trim()) {
    tries.set(ip, { n: (t?.n ?? 0) + 1, t: Date.now() }); return NextResponse.json({ error: "암호가 맞지 않습니다" }, { status: 401 });
  }
  tries.delete(ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await makeToken(), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 90 * 86400 });
  return res;
}
