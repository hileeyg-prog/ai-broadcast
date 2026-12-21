import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import { getJob, saveJob } from "@/lib/jobStore";
import { assetDir } from "@/lib/render/render";
import type { VoiceSrc } from "@/lib/types";
const OK = ["육성", "AI", "없음"];
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const job = await getJob((await params).id);
  if (!job?.outputs) return NextResponse.json({ error: "없음" }, { status: 404 });
  const { voice } = (await req.json()) as { voice: string[] };
  if (!Array.isArray(voice) || voice.length !== job.outputs.tiktok.scenes.length || !voice.every((v) => OK.includes(v))) return NextResponse.json({ error: "잘못된 값" }, { status: 400 });
  job.outputs.tiktok.voice = voice as VoiceSrc[];
  // 표기가 바뀌므로 장면·영상은 다시 만든다
  await Promise.all([`scene-${job.outputs.tiktok.scenes.length}.png`, "short.mp4"].map((f) => fs.rm(`${assetDir(job.id)}/${f}`, { force: true })));
  await saveJob(job);
  return NextResponse.json(job);
}
