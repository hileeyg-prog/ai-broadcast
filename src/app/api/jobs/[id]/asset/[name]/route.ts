import { promises as fs } from "fs";
import { getJob } from "@/lib/jobStore";
import { renderAsset, ASSETS } from "@/lib/render/render";
export const runtime = "nodejs";
export const maxDuration = 300;
export async function GET(_: Request, { params }: { params: Promise<{ id: string; name: string }> }) {
  const { id, name } = await params;
  if (!ASSETS.test(name)) return new Response("없음", { status: 404 });
  const job = await getJob(id);
  if (!job?.outputs) return new Response("없음", { status: 404 });
  try {
    const buf = await fs.readFile(await renderAsset(job, name));
    return new Response(new Uint8Array(buf), { headers: { "Content-Type": name.endsWith(".mp4") ? "video/mp4" : "image/png", "Cache-Control": "private, max-age=3600" } });
  } catch (e) { return new Response("만들지 못했습니다: " + (e as Error).message, { status: 500 }); }
}
