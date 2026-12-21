import { NextResponse } from "next/server";
import { getJob, saveJob, deleteJob } from "@/lib/jobStore";
import { isWorking } from "@/lib/work";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const j = await getJob((await params).id);
  if (!j) return NextResponse.json({ error: "없음" }, { status: 404 });
  // 작업이 서버 시간 한도(5분)를 넘겨 멈췄으면, 조용히 두지 않고 작가에게 알린다.
  if (j.working && !isWorking(j)) {
    const was = j.working;
    j.working = undefined; j.workStarted = undefined;
    j.messages.push({ from: "디오", text: `${was} 도중 시간이 너무 오래 걸려 멈췄습니다. ${j.directions?.length ? "방향 번호를 한 번 더 눌러 주세요." : "자료를 다시 보내 주세요."} 넣은 자료는 그대로 있습니다.`, at: Date.now() });
    try { await saveJob(j); } catch { /* 다음 조회 때 다시 시도 */ }
  }
  return NextResponse.json(j);
}

// 방송국 '지난 작업' 지우기. 승인되어 예약·발행된 작업은 지우지 않는다.
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const j = await getJob((await params).id);
  if (!j) return NextResponse.json({ error: "없음" }, { status: 404 });
  if (["예약 확인", "발행 확인"].includes(j.status)) return NextResponse.json({ error: "예약·발행된 작업은 지울 수 없습니다" }, { status: 409 });
  await deleteJob(j.id);
  return NextResponse.json({ ok: true });
}
