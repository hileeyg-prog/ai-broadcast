import { saveJob } from "./jobStore";
import { proposeDirections, makeOutputs, checkOutputs, research, reviewOutputs } from "./dio";
import { enrichMaterial } from "./enrich";
import type { Job } from "./types";

// 5분(Vercel 한도) 넘게 '작업 중'이면 멈춘 것으로 본다.
export const STALE_MS = 320_000;
export function isWorking(job: Job) {
  return !!job.working && Date.now() - (job.workStarted ?? 0) < STALE_MS;
}
function errText(e: unknown) { return String((e as Error)?.message ?? e).slice(0, 160); }

// 방향 3안 잡기 (처음 맡길 때, 또는 방향 고르기 전 의견을 받았을 때)
export async function runDirections(job: Job, notes: string[] = [], feedback = "") {
  try {
    const r = await proposeDirections(await enrichMaterial(job, notes), feedback);
    job.directions = r.directions; job.chosen = undefined; job.status = "제작 중";
    const fail = job.analysisErrors?.length ? `(제미나이 영상 분석 실패: ${job.analysisErrors.join(" / ").slice(0, 200)})\n` : "";
    const gem = (job.analyses?.length ? "제미나이가 영상을 직접 보고 정리한 내용까지 함께 읽었습니다.\n" : "") + fail;
    job.messages.push({ from: "디오", text: feedback
      ? `${gem}말씀 반영해서 방향을 다시 잡았습니다.\n${r.summary}\n\n아래에서 하나 골라 주세요.`
      : `${gem}자료를 읽었습니다.\n${r.summary}\n\n방향 세 가지를 골라 보세요.`, at: Date.now() });
  } catch (e) {
    console.error("runDirections", e);
    job.messages.push({ from: "디오", text: (e as Error).message === "NO_KEY"
      ? "아직 디오의 두뇌(Claude API 키)가 연결되지 않았습니다. 자료는 잘 받아 두었습니다."
      : "자료를 읽다가 문제가 생겼습니다. 잠시 뒤 다시 보내 주세요. (" + errText(e) + ")", at: Date.now() });
  }
  job.working = undefined; job.workStarted = undefined;
  await saveJob(job);
}

// 고른 방향으로 채널별 결과물 만들기: ①취재(웹 검색으로 근거 모으기) → ②글쓰기·검수.
// 두 단계를 서로 다른 서버 호출에서 돌려 각각 5분 한도를 따로 쓴다.
export async function runOutputs(job: Job, origin?: string) {
  const d = job.directions?.[job.chosen ?? -1];
  try {
    if (!d) throw new Error("고른 방향이 없습니다");
    const extra = job.messages.filter((m) => m.from === "작가").map((m) => m.text).join("\n");
    try { job.research = await research(await enrichMaterial(job), d, extra); }
    catch (e) { console.error("research", e); job.research = d.facts ?? []; }
    job.messages.push({ from: "디오", text: `취재를 마쳤습니다. 근거 ${job.research.length}개(숫자·인용·기관 발표·보도)를 모았습니다. 이제 채널별로 씁니다.`, at: Date.now() });
    job.working = "글쓰기"; job.workStarted = Date.now();
    await saveJob(job);
    if (origin && process.env.APP_SECRET) {
      const r = await fetch(`${origin}/api/jobs/${job.id}/continue`, { method: "POST", headers: { "x-internal": process.env.APP_SECRET } }).catch(() => null);
      if (r?.ok) return;
    }
    await runWrite(job);
  } catch (e) {
    console.error("runOutputs", e);
    job.messages.push({ from: "디오", text: "결과물을 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요. (" + errText(e) + ")", at: Date.now() });
    job.working = undefined; job.workStarted = undefined;
    await saveJob(job);
  }
}

export async function runWrite(job: Job) {
  const t0 = Date.now();
  const d = job.directions?.[job.chosen ?? -1];
  try {
    if (!d) throw new Error("고른 방향이 없습니다");
    const extra = job.messages.filter((m) => m.from === "작가").map((m) => m.text).join("\n");
    let o = await makeOutputs(await enrichMaterial(job), d, extra, job.research);
    if (Date.now() - t0 < 200_000) { try { o = await reviewOutputs(o); } catch (e) { console.error("review", e); } }
    job.outputs = o;
    job.checks = checkOutputs(job.outputs);
    job.status = "승인 대기";
    const rv = o.review ? ` 편집장 검수 ${o.review.score}/10점, 고칠 점은 '근거' 탭에 적어 두었습니다.` : "";
    job.messages.push({ from: "디오", text: `결과물을 만들었습니다. 근거 ${o.sources?.length ?? 0}개를 썼습니다.${rv} '결과 확인'에서 채널별로 보시고 승인해 주세요.`, at: Date.now() });
  } catch (e) {
    console.error("runWrite", e);
    job.messages.push({ from: "디오", text: "결과물을 만들지 못했습니다. 방향 번호를 한 번 더 눌러 주세요. (" + errText(e) + ")", at: Date.now() });
  }
  job.working = undefined; job.workStarted = undefined;
  await saveJob(job);
}
