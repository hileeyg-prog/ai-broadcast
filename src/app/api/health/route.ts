import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// 연결 점검용. 비밀 값은 돌려주지 않고 '있음/없음'과 오류 요약만 보인다. 요금이 드는 호출은 하지 않는다.
export async function GET(req: Request) {
  const env = {
    SUPABASE_URL: !!process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    APP_PASSCODE: !!process.env.APP_PASSCODE,
    APP_SECRET: !!process.env.APP_SECRET,
    ANTHROPIC_API_KEY: !!process.env.ANTHROPIC_API_KEY,
    GEMINI_API_KEY: !!process.env.GEMINI_API_KEY,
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
  let gemini = "키 없음";
  if (process.env.GEMINI_API_KEY) {
    // 무료 호출: 모델 정보만 조회한다.
    const m = process.env.GEMINI_MODEL || "gemini-3.8-flash";
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}`, { headers: { "x-goog-api-key": process.env.GEMINI_API_KEY } });
    gemini = r.ok ? "정상 (" + m + ")" : "오류: " + r.status + " " + (await r.text()).slice(0, 160);
  }
  // ?yt=1 이면 구글 공식 예시 공개 영상 하나로 제미나이 유튜브 분석을 시험한다(입력값 없음, 무료 미리보기).
  let geminiYoutube: string | undefined;
  if (new URL(req.url).searchParams.get("yt") === "1" && process.env.GEMINI_API_KEY) {
    try {
      const { analyzeYouTube } = await import("@/lib/gemini");
      const t = await analyzeYouTube("https://www.youtube.com/watch?v=9hE5-98ZeCg");
      geminiYoutube = "정상: " + t.slice(0, 80);
    } catch (e) { geminiYoutube = "실패: " + String((e as Error).message).slice(0, 300); }
  }
  return NextResponse.json({ env, keys, gemini, geminiYoutube, supabase, claude, model: process.env.DIO_MODEL || "claude-sonnet-5-5" });
}
