import { NextResponse, after } from "next/server";
import { getJob } from "@/lib/jobStore";
import { runWrite } from "@/lib/work";
export const maxDuration = 300;
// 취재를 마친 작업의 글쓰기 단계를 새 서버 호출에서 이어 간다(내부 전용).
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!process.env.APP_SECRET || req.headers.get("x-internal") !== process.env.APP_SECRET) return NextResponse.json({ error: "거부" }, { status: 403 });
  const job = await getJob((await params).id);
  if (!job) return NextResponse.json({ error: "없음" }, { status: 404 });
  after(() => runWrite(job));
  return NextResponse.json({ ok: true });
}
