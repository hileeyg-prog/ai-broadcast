import { NextResponse } from "next/server";
import { execFile } from "child_process";
import { promisify } from "util";
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
export const runtime = "nodejs";
export const maxDuration = 300;
const run = promisify(execFile);
// 07 전사: 작업자 서버의 Whisper(faster-whisper)로 받아쓴다. 결과는 [시작-끝] 문장 형식.
export async function POST(req: Request) {
  const fd = await req.formData(); const f = fd.get("audio");
  if (!(f instanceof File) || f.size > 200 * 1024 * 1024) return NextResponse.json({ error: "200MB 이하 음성 파일을 올려 주세요" }, { status: 400 });
  const dir = path.join(process.cwd(), ".data", "audio"); await fs.mkdir(dir, { recursive: true });
  const p = path.join(dir, crypto.randomUUID() + path.extname(f.name || ".m4a").slice(0, 6));
  await fs.writeFile(p, Buffer.from(await f.arrayBuffer()));
  try {
    const { stdout } = await run(process.env.PYTHON_PATH || "python3", [path.join(process.cwd(), "worker", "transcribe.py"), p], { timeout: 290000, maxBuffer: 20 * 1024 * 1024 });
    return NextResponse.json({ text: stdout });
  } catch { return NextResponse.json({ error: "받아쓰기 작업자(Whisper)를 쓸 수 없습니다" }, { status: 503 }); }
}
