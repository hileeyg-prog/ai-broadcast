import { NextResponse } from "next/server";
export const maxDuration = 300;
import { getJob, saveJob } from "@/lib/jobStore";
import { makeOutputs, checkOutputs, proposeDirections } from "@/lib/dio";
import { enrichMaterial } from "@/lib/enrich";

// 작가가 방향을 고르거나 고쳐 말하면, 결과물을 만들고 검증해 '승인 대기'로 올린다.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const job = await getJob((await params).id);
  if (!job) return NextResponse.json({ error: "없음" }, { status: 404 });
  const { text, chosen } = (await req.json()) as { text?: string; chosen?: number };
  if (text) job.messages.push({ from: "작가", text: text.slice(0, 4000), at: Date.now() });
  if (typeof chosen === "number") job.chosen = chosen;
  const d = job.directions?.[job.chosen ?? -1];
  if (!d && text) {
    // 아직 방향을 고르기 전: 작가 의견을 반영해 방향 3안을 다시 낸다.
    try {
      const feedback = job.messages.filter((m) => m.from === "작가").map((m) => m.text).join("\n");
      const r = await proposeDirections(await enrichMaterial(job), feedback);
      job.directions = r.directions; job.chosen = undefined;
      job.messages.push({ from: "디오", text: `${job.analyses?.length ? "제미나이 영상 분석을 함께 반영했습니다.\n" : ""}말씀 반영해서 방향을 다시 잡았습니다.\n${r.summary}\n\n아래에서 하나 골라 주세요.`, at: Date.now() });
    } catch (e) {
      console.error("redirect", e);
      job.messages.push({ from: "디오", text: "의견을 반영하다가 문제가 생겼습니다. 잠시 뒤 다시 보내 주세요. (" + String((e as Error).message).slice(0, 160) + ")", at: Date.now() });
    }
  } else if (d) {
    try {
      const material = await enrichMaterial(job);
      const extra = job.messages.filter((m) => m.from === "작가").map((m) => m.text).join("\n");
      job.outputs = await makeOutputs(material, d, extra);
      job.status = "검증 중";
      job.checks = checkOutputs(job.outputs);
      job.status = "승인 대기";
      job.messages.push({ from: "디오", text: "결과물을 만들었습니다. '결과 확인'에서 채널별로 보시고 승인해 주세요.", at: Date.now() });
    } catch (e) {
      console.error("makeOutputs", e);
      job.messages.push({ from: "디오", text: "결과물을 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요. (" + String((e as Error).message).slice(0, 160) + ")", at: Date.now() });
    }
  }
  try { await saveJob(job); }
  catch (e) { return NextResponse.json({ error: "저장 서버에 쓰지 못했습니다: " + String((e as Error).message ?? e).slice(0, 200) }, { status: 500 }); }
  return NextResponse.json(job);
}
