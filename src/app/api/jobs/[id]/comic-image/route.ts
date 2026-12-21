import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { getJob, saveJob } from "@/lib/jobStore";
import { db } from "@/lib/db";
// 작가가 챗GPT·제미나이로 그린 만화 A면 그림을 올려 두고 보여 준다.
const BUCKET = "comics";
const local = (id: string) => path.join(process.cwd(), ".data", "comics", id + ".img");
type P = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: P) {
  const { id } = await params; const s = db();
  try {
    if (s) {
      const { data, error } = await s.storage.from(BUCKET).download(id);
      if (error || !data) throw error;
      return new Response(data, { headers: { "Content-Type": data.type || "image/png", "Cache-Control": "private, max-age=60" } });
    }
    return new Response(new Uint8Array(await fs.readFile(local(id))), { headers: { "Content-Type": "image/png" } });
  } catch { return new Response("없음", { status: 404 }); }
}

export async function POST(req: Request, { params }: P) {
  const { id } = await params;
  const job = await getJob(id);
  if (!job?.outputs?.comic) return NextResponse.json({ error: "만화가 있는 작업이 아닙니다" }, { status: 404 });
  const f = (await req.formData()).get("file");
  if (!(f instanceof File) || !f.type.startsWith("image/")) return NextResponse.json({ error: "그림 파일을 골라 주세요" }, { status: 400 });
  if (f.size > 4_000_000) return NextResponse.json({ error: "그림이 너무 큽니다(4MB 이하)" }, { status: 413 });
  const buf = Buffer.from(await f.arrayBuffer());
  const s = db();
  if (s) {
    await s.storage.createBucket(BUCKET, { public: false }).catch(() => null); // 이미 있으면 무시
    const { error } = await s.storage.from(BUCKET).upload(id, buf, { contentType: f.type, upsert: true });
    if (error) return NextResponse.json({ error: "저장하지 못했습니다: " + error.message }, { status: 500 });
  } else {
    await fs.mkdir(path.dirname(local(id)), { recursive: true }); await fs.writeFile(local(id), buf);
  }
  job.outputs.comic.image = `comic-image?v=${Date.now()}`;
  await saveJob(job);
  return NextResponse.json(job);
}
