import { NextResponse, after } from "next/server";
export const maxDuration = 300;
import { getJob, saveJob } from "@/lib/jobStore";
import { isWorking, runDirections } from "@/lib/work";
// 15 재처리: 디오 응답이 없던 작업을 다시 돌린다 (뒤에서)
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const job = await getJob((await params).id);
  if (!job) return NextResponse.json({ error: "없음" }, { status: 404 });
  if (isWorking(job)) return NextResponse.json({ error: "작업 중" }, { status: 409 });
  job.working = "방향 잡는 중"; job.workStarted = Date.now();
  job.messages.push({ from: "디오", text: "다시 읽는 중입니다(1~2분).", at: Date.now() });
  await saveJob(job);
  const copy = structuredClone(job);
  after(() => runDirections(copy));
  return NextResponse.json(job);
}
