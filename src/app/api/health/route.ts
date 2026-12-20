import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// 연결 점검용. 비밀 값은 돌려주지 않고 '있음/없음'과 오류 요약만 보인다. 요금이 드는 호출은 하지 않는다.
export async function GET() {
  const env = {
    SUPABASE_URL: !!process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    APP_PASSCODE: !!process.env.APP_PASSCODE,
    APP_SECRET: !!process.env.APP_SECRET,
    ANTHROPIC_API_KEY: !!process.env.ANTHROPIC_API_KEY,
  };
  // 키 모양만 확인(앞 글자 종류와 길이). 키 자체는 보이지 않는다.
  const shape = (v?: string) => (v ? { start: v.slice(0, 10).replace(/[A-Za-z0-9]{4}$/, "****"), len: v.length, spaces: v !== v.trim() } : null);
  const keys = { supabase: shape(process.env.SUPABASE_SERVICE_ROLE_KEY), claude: shape(process.env.ANTHROPIC_API_KEY) };
  let supabase = "설정 없음";
  const d = db();
  if (d) {
    const { error, status } = await d.from("jobs").select("id").limit(1);
    supabase = error ? `오류(${status}): ` + [error.code, error.message, error.hint].filter(Boolean).join(" / ").slice(0, 200) : "정상";
  }
  let claude = "키 없음";
  if (process.env.ANTHROPIC_API_KEY) {
    try { await new Anthropic().models.list({ limit: 1 }); claude = "정상"; }
    catch (e) { claude = "오류: " + String((e as Error).message).slice(0, 160); }
  }
  return NextResponse.json({ env, keys, supabase, claude, model: process.env.DIO_MODEL || "claude-sonnet-5-5" });
}
