import { NextResponse, after } from "next/server";
export const maxDuration = 300;
import { getJob, saveJob } from "@/lib/jobStore";
import { isWorking, runDirections, runOutputs } from "@/lib/work";

// 작가의 말이나 방향 선택을 바로 저장하고, 디오는 뒤에서 작업한다.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const job = await getJob((await params).id);
  if (!job) return NextResponse.json({ error: "없음" }, { status: 404 });
  const { text, chosen } = (await req.json()) as { text?: string; chosen?: number };
  if (isWorking(job)) {
    // 작업 중에는 메모만 받아 두고, 디오가 다음 단계(방향·글쓰기)에 반영한다.
    if (!text || typeof chosen === "number") return NextResponse.json({ error: "디오가 아직 작업 중입니다. 끝나면 다시 골라 주세요." }, { status: 409 });
    job.messages.push({ from: "작가", text: text.slice(0, 4000), at: Date.now() });
    await saveJob(job);
    return NextResponse.json(job);
  }
  if (text) job.messages.push({ from: "작가", text: text.slice(0, 4000), at: Date.now() });
  if (typeof chosen === "number") job.chosen = chosen;
  const hasDir = !!job.directions?.[job.chosen ?? -1];
  if (!hasDir && !text) return NextResponse.json(job);
  job.working = hasDir ? "취재 중(웹 검색으로 근거 모으기)" : "방향 다시 잡는 중";
  job.workStarted = Date.now();
  if (hasDir) job.status = "검증 중";
  job.messages.push({ from: "디오", text: hasDir
    ? "알겠습니다. 먼저 웹 검색으로 근거를 모으고, 이어서 다섯 채널을 씁니다(모두 4~6분). 진행 상황은 아래에 보입니다."
    : "말씀 반영해서 방향을 다시 잡는 중입니다(1분 안팎).", at: Date.now() });
  try { await saveJob(job); }
  catch (e) { return NextResponse.json({ error: "저장 서버에 쓰지 못했습니다: " + String((e as Error).message ?? e).slice(0, 200) }, { status: 500 }); }
  const copy = structuredClone(job);
  const feedback = job.messages.filter((m) => m.from === "작가").map((m) => m.text).join("\n");
  after(() => (hasDir ? runOutputs(copy, new URL(req.url).origin) : runDirections(copy, [], feedback)));
  return NextResponse.json(job);
}
