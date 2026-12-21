import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import { renderAsset } from "@/lib/render/render";
import type { Job } from "@/lib/types";
export const dynamic = "force-dynamic";
export const maxDuration = 300;
// 렌더 점검: 시험용 카드 1장(PNG)과 ?mp4=1이면 짧은 영상을 서버에서 만들어 보고 크기·시간만 알려 준다.
export async function GET(req: Request) {
  const scenes = ["시험 장면 1", "시험 장면 2"];
  const job = { id: "render-test-" + Date.now(), outputs: { instagram: { cards: ["렌더 점검\n한글 글꼴 확인"], caption: "", visuals: [{ kind: "bars", title: "막대 그래프 점검", items: [{ label: "가", value: "70%" }, { label: "나", value: "30%" }] }] },
    tiktok: { scenes, script: "", post: "", visuals: [{ kind: "number", title: "숫자 점검", big: "21", unit: "백만 개" }, { kind: "end", title: "끝" }] },
    youtube: { titles: ["점검"], description: "", outline: ["00:00 도입", "01:00 본론"], slides: [{ kind: "cover", title: "유튜브 점검" }, { kind: "check", title: "체크", items: [{ label: "맞음" }, { label: "틀림", bad: true }] }] },
    summary: { kicker: "점검", tone: "기본", title: "렌더 점검", lead: "시험", stats: [], remember: [], closing: "", source: "" } } } as unknown as Job;
  const out: Record<string, string> = {};
  for (const name of ["card-1.png", ...(new URL(req.url).searchParams.get("mp4") ? ["short.mp4", "youtube.mp4"] : [])]) {
    const t = Date.now();
    try { const p = await renderAsset(job, name); out[name] = `정상 ${(await fs.stat(p)).size}바이트, ${((Date.now() - t) / 1000).toFixed(1)}초`; }
    catch (e) { out[name] = "오류: " + String((e as Error).message).slice(0, 200); }
  }
  return NextResponse.json(out);
}
