import { NextResponse } from "next/server";
import { getJob, saveJob } from "@/lib/jobStore";
// 승인은 '공유·게시해도 된다'는 기록일 뿐, 이 단계에서 외부로 자동 게시하지 않는다.
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const job = await getJob((await params).id);
  if (!job) return NextResponse.json({ error: "없음" }, { status: 404 });
  if (job.status !== "승인 대기") return NextResponse.json({ error: "승인 대기 상태가 아닙니다" }, { status: 409 });
  job.status = "승인 완료";
  job.messages.push({ from: "디오", text: "승인을 기록했습니다. 이제 공유 세트를 보낼 수 있습니다.", at: Date.now() });
  await saveJob(job);
  return NextResponse.json(job);
}
