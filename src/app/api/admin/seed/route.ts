import { NextResponse } from "next/server";
import { all, insert, getSettings, setSetting } from "@/lib/store";
// 처음 한 번: 시리즈·채널·기본 설정을 넣는다(이미 있으면 건너뜀)
export async function POST() {
  const series = await all("series");
  for (const [name, total, description] of [["채굴 연대기", 100, "비트코인 채굴의 역사 100편"], ["Q&A 100선", 100, "독자 질문 100가지"], ["권토중래", 100, "비트코인 마이닝 연재"], ["People & AI", 50, "사람과 AI 인터뷰"]] as const)
    if (!series.find((s) => s.name === name)) await insert("series", { name, total, description });
  const ch = await all("channels");
  for (const name of ["인스타그램", "틱톡", "유튜브", "카카오톡 오픈채팅(250명)", "블로그"])
    if (!ch.find((c) => c.name === name)) await insert("channels", { name, account: "", state: name.startsWith("카카오") ? "수동 공유" : "연결 전", note: name === "틱톡" ? "심사 전엔 나만 보기로만 게시" : name === "유튜브" ? "심사 전엔 비공개로만 업로드" : name === "인스타그램" ? "비즈니스 계정 필요" : "" });
  const st = await getSettings();
  const defaults: Record<string, string> = {
    brand: "AI시대 비트코인 · CRYPTO ACADEMY", publisher: "이용갑(유량작가)", editor: "디오",
    disclosure: "교육 목적 · 투자 권유 아님 · AI가 제작을 도왔습니다", budget_cap: "250000", budget_alert: "200000",
    retention_days: "365", publishing_paused: "false", style: "",
  };
  for (const [k, v] of Object.entries(defaults)) if (!(k in st)) await setSetting(k, v);
  return NextResponse.json({ ok: true });
}
