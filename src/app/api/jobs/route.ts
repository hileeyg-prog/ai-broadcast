import { NextResponse } from "next/server";
export const maxDuration = 300;
import { saveJob, listJobs } from "@/lib/jobStore";
import { proposeDirections, dioConnected } from "@/lib/dio";
import { enrichMaterial } from "@/lib/enrich";
import type { Job } from "@/lib/types";

export async function GET() { return NextResponse.json({ jobs: await listJobs(), dio: dioConnected() }); }

export async function POST(req: Request) {
  const body = (await req.json()) as { memo: string; links: string[]; notes: string[] };
  const job: Job = {
    id: crypto.randomUUID(), status: "접수", createdAt: Date.now(),
    memo: (body.memo || "").slice(0, 20000), links: (body.links || []).slice(0, 10),
    messages: [], costWon: 0,
  };
  try {
    const material = await enrichMaterial(job, body.notes || []);
    const r = await proposeDirections(material);
    job.directions = r.directions;
    job.messages.push({ from: "디오", text: `${job.analyses?.length ? "제미나이가 영상을 직접 보고 정리한 내용까지 함께 읽었습니다.\n" : ""}자료를 읽었습니다.\n${r.summary}\n\n방향 세 가지를 골라 보세요.`, at: Date.now() });
    job.status = "제작 중";
  } catch (e) {
    console.error("proposeDirections", e);
    job.messages.push({ from: "디오", text: (e as Error).message === "NO_KEY"
      ? "아직 디오의 두뇌(Claude API 키)가 연결되지 않았습니다. 자료는 잘 받아 두었고, 연결되면 바로 방향 3안을 드립니다."
      : "자료를 읽다가 문제가 생겼습니다. 잠시 뒤 다시 맡겨 주세요. (" + ((e as Error).message || "").slice(0, 160) + ")", at: Date.now() });
  }
  try { await saveJob(job); }
  catch (e) {
    console.error("saveJob", e);
    return NextResponse.json({ error: "저장 서버에 쓰지 못했습니다: " + ((e as Error).message || String(e)).slice(0, 200) }, { status: 500 });
  }
  return NextResponse.json(job);
}
