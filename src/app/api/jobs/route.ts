import { NextResponse, after } from "next/server";
export const maxDuration = 300;
import { saveJob, listJobs } from "@/lib/jobStore";
import { dioConnected } from "@/lib/dio";
import { runDirections } from "@/lib/work";
import type { Job } from "@/lib/types";

export async function GET() { return NextResponse.json({ jobs: await listJobs(), dio: dioConnected() }); }

// 자료를 받으면 바로 저장하고 돌려준다. 디오는 뒤에서 읽고 방향 3안을 저장한다.
export async function POST(req: Request) {
  const body = (await req.json()) as { memo: string; links: string[]; notes: string[] };
  const job: Job = {
    id: crypto.randomUUID(), status: "접수", createdAt: Date.now(),
    memo: (body.memo || "").slice(0, 20000), links: (body.links || []).slice(0, 10),
    messages: [{ from: "디오", text: "자료를 받았습니다. 링크와 영상을 읽고 웹에서 팩트를 찾는 중입니다. 진행 상황은 아래에 보이고, 기다리는 동안 메모를 남기시면 반영합니다.", at: Date.now() }],
    costWon: 0, working: "방향 잡는 중", workStarted: Date.now(),
  };
  try { await saveJob(job); }
  catch (e) {
    console.error("saveJob", e);
    return NextResponse.json({ error: "저장 서버에 쓰지 못했습니다: " + String((e as Error).message ?? e).slice(0, 200) }, { status: 500 });
  }
  const notes = body.notes || [];
  after(() => runDirections(structuredClone(job), notes));
  return NextResponse.json(job);
}
