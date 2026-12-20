import { NextResponse } from "next/server";
import { all } from "@/lib/store";
// 13 지식 검색(1단계: 문단 단위 키워드 검색). Supabase 연결 후 pgvector 의미 검색을 함께 쓴다.
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") || "").trim();
  if (!q) return NextResponse.json([]);
  const terms = q.split(/\s+/).filter(Boolean);
  const hits: { sourceId: string; title: string; para: number; text: string; score: number }[] = [];
  for (const s of await all("sources")) {
    if (s.visibility === "삭제") continue;
    String(s.body || "").split(/\n\s*\n/).forEach((p, i) => {
      const score = terms.reduce((a, t) => a + (p.split(t).length - 1), 0);
      if (score) hits.push({ sourceId: s.id, title: String(s.title || s.url || "제목 없음"), para: i + 1, text: p.slice(0, 400), score });
    });
  }
  return NextResponse.json(hits.sort((a, b) => b.score - a.score).slice(0, 30));
}
