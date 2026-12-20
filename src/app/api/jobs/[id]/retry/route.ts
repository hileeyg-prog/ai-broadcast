import { NextResponse } from "next/server";
export const maxDuration = 300;
import { getJob, saveJob } from "@/lib/jobStore";
import { proposeDirections } from "@/lib/dio";
import { enrichMaterial } from "@/lib/enrich";
// 15 재처리: 디오 응답이 없던 작업을 다시 돌린다
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const job = await getJob((await params).id);
  if (!job) return NextResponse.json({ error: "없음" }, { status: 404 });
  try {
    const r = await proposeDirections(await enrichMaterial(job));
    job.directions = r.directions; job.status = "제작 중";
    job.messages.push({ from: "디오", text: `다시 읽었습니다.\n${r.summary}\n\n방향 세 가지를 골라 보세요.`, at: Date.now() });
    await saveJob(job); return NextResponse.json(job);
  } catch (e) { return NextResponse.json({ error: (e as Error).message === "NO_KEY" ? "디오 연결 전" : "재처리 실패" }, { status: 503 }); }
}
