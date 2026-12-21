import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import { renderAsset } from "@/lib/render/render";
import type { Job } from "@/lib/types";
export const dynamic = "force-dynamic";
export const maxDuration = 300;
// 렌더 점검: 시험용 카드 1장(PNG)과 ?mp4=1이면 짧은 영상을 서버에서 만들어 보고 크기·시간만 알려 준다.
export async function GET(req: Request) {
  const scenes = ["시험 장면 1", "시험 장면 2"];
  const job = { id: "render-test-" + Date.now(), outputs: { instagram: { cards: ["렌더 점검\n한글 글꼴 확인"], caption: "" }, tiktok: { scenes, script: "", post: "" },
    summary: { kicker: "점검", tone: "기본", title: "렌더 점검", lead: "시험", stats: [], remember: [], closing: "", source: "" } } } as unknown as Job;
  const out: Record<string, string> = {};
  for (const name of ["card-1.png", ...(new URL(req.url).searchParams.get("mp4") ? ["short.mp4"] : [])]) {
    const t = Date.now();
    try { const p = await renderAsset(job, name); out[name] = `정상 ${(await fs.stat(p)).size}바이트, ${((Date.now() - t) / 1000).toFixed(1)}초`; }
    catch (e) { out[name] = "오류: " + String((e as Error).message).slice(0, 200); }
  }
  return NextResponse.json(out);
}
