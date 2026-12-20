import { NextResponse } from "next/server";
import { all, insert, update, remove, isCol, hash } from "@/lib/store";
import { getJob } from "@/lib/jobStore";
type P = { params: Promise<{ col: string }> };
const bad = () => NextResponse.json({ error: "없는 항목" }, { status: 404 });
// 입력값 크기 제한: 문자열 2만 자, 필드 40개
function clean(b: Record<string, unknown>) {
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(b).slice(0, 40)) {
    if (["id", "createdAt", "updatedAt"].includes(k)) continue;
    o[k] = typeof v === "string" ? v.slice(0, 20000) : v;
  }
  return o;
}
export async function GET(_: Request, { params }: P) {
  const { col } = await params; if (!isCol(col)) return bad();
  return NextResponse.json((await all(col)).sort((a, b) => b.createdAt - a.createdAt));
}
export async function POST(req: Request, { params }: P) {
  const { col } = await params; if (!isCol(col)) return bad();
  const b = clean(await req.json());
  if (col === "sources") {                      // 02: 중복 확인
    const h = hash(String(b.body || b.url || ""));
    const dup = (await all("sources")).find((r) => r.hash === h);
    if (dup) return NextResponse.json({ error: "이미 있는 자료입니다", dup }, { status: 409 });
    b.hash = h;
  }
  if (col === "schedule") {                     // 09: 승인된 결과물만, 같은 결과물·같은 채널 중복 예약 방지
    const job = await getJob(String(b.jobId || ""));
    if (!job || !["승인 완료", "예약 확인", "발행 확인"].includes(job.status)) return NextResponse.json({ error: "승인 완료된 결과물만 예약할 수 있습니다" }, { status: 409 });
    const dup = (await all("schedule")).find((r) => r.jobId === b.jobId && r.channel === b.channel && r.state !== "취소");
    if (dup) return NextResponse.json({ error: "같은 채널에 이미 예약된 결과물입니다" }, { status: 409 });
  }
  return NextResponse.json(await insert(col, b));
}
export async function PATCH(req: Request, { params }: P) {
  const { col } = await params; if (!isCol(col)) return bad();
  const b = await req.json() as { id: string } & Record<string, unknown>;
  const r = await update(col, String(b.id), clean(b)); return r ? NextResponse.json(r) : bad();
}
export async function DELETE(req: Request, { params }: P) {
  const { col } = await params; if (!isCol(col)) return bad();
  const id = new URL(req.url).searchParams.get("id"); if (!id) return bad();
  await remove(col, id); return NextResponse.json({ ok: true });
}
