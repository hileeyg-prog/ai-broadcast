import { saveJob as rawSave, getJob } from "./jobStore";
import { proposeDirections, makeOutputs, checkOutputs, research, reviewOutputs, scoutFacts } from "./dio";
import { enrichMaterial } from "./enrich";
import type { Job } from "./types";
import { budgetToday } from "./budget";

// 5분(Vercel 한도) 넘게 '작업 중'이면 멈춘 것으로 본다.
export const STALE_MS = 320_000;
export function isWorking(job: Job) {
  return !!job.working && Date.now() - (job.workStarted ?? 0) < STALE_MS;
}
function errText(e: unknown) {
  const m = String((e as Error)?.message ?? e);
  if (/credit balance is too low/i.test(m)) return "Claude API 충전금이 다 떨어졌습니다. console.anthropic.com → Billing에서 충전하면 바로 다시 됩니다";
  return m.slice(0, 160);
}

// 작업 중에 작가가 남긴 메모를 잃지 않도록, 저장 직전에 저장소의 작가 메시지를 합친다.
async function saveJob(job: Job) {
  try {
    const cur = await getJob(job.id);
    for (const m of cur?.messages ?? []) {
      if (m.from === "작가" && !job.messages.some((x) => x.at === m.at && x.text === m.text)) job.messages.push(m);
    }
    job.messages.sort((a, b) => a.at - b.at);
  } catch { /* 합치기 실패해도 저장은 한다 */ }
  await rawSave(job);
}
function authorNotes(job: Job) { return job.messages.filter((m) => m.from === "작가").map((m) => m.text).join("\n"); }

// 진행 단계를 기록하고 바로 저장해 대화 화면에 보이게 한다.
async function step(job: Job, label: string, detail?: string) {
  const now = Date.now();
  job.progress ??= [];
  const last = job.progress[job.progress.length - 1];
  if (last && !last.done) last.done = now;
  job.progress.push({ label, at: now, detail });
  job.working = label;
  await saveJob(job).catch(() => {});
}
function finishSteps(job: Job) { const last = job.progress?.[job.progress.length - 1]; if (last && !last.done) last.done = Date.now(); }

// 하루 한도를 넘었으면 멈추고 알린다.
async function stopIfOver(job: Job) {
  const b = await budgetToday().catch(() => null);
  if (!b?.over) return false;
  job.messages.push({ from: "디오", text: `오늘 쓴 비용이 ${b.spent.toLocaleString("ko-KR")}원으로 하루 한도 ${b.cap.toLocaleString("ko-KR")}원에 닿아 작업을 멈췄습니다. 내일 다시 하시거나, 관리자 화면 16 환경 설정의 '하루 비용 한도'를 올려 주세요.`, at: Date.now() });
  job.working = undefined; job.workStarted = undefined;
  await saveJob(job);
  return true;
}

// 방향 3안 잡기 (처음 맡길 때, 또는 방향 고르기 전 의견을 받았을 때)
export async function runDirections(job: Job, notes: string[] = [], feedback = "") {
  if (await stopIfOver(job)) return;
  job.progress = [];
  try {
    await step(job, "자료 읽기", [job.memo.slice(0, 60), ...job.links.slice(0, 2)].filter(Boolean).join(" · "));
    // 제미나이가 영상을 보는 동안 디오는 제목·설명란으로 먼저 웹 검색을 한다(동시 진행).
    const quick = await enrichMaterial(job, notes, undefined, { gemini: false });
    await step(job, "웹 검색으로 최신 보도·공식 자료 찾기", "보통 30~50초");
    const [material, scouted] = await Promise.all([
      enrichMaterial(job, notes, (l, d) => step(job, l, d)),
      scoutFacts(quick).catch((e) => { console.error("scout", e); return []; }),
    ]);
    const seen = job.analyses?.[job.analyses.length - 1];
    await step(job, "방향 3안 정리", (seen ? "영상 요지: " + seen.text.replace(/\s+/g, " ").slice(0, 120) + "… / " : "") + `웹 검색 팩트 ${scouted.length}개 확보, 보통 20~40초`);
    const r = await proposeDirections(material, feedback || authorNotes(job), scouted);
    finishSteps(job);
    job.directions = r.directions; job.chosen = undefined; job.status = "제작 중";
    const fail = job.analysisErrors?.length ? `(제미나이 영상 분석 실패: ${job.analysisErrors.join(" / ").slice(0, 200)})\n` : "";
    const gem = (job.analyses?.length ? "제미나이가 영상을 직접 보고 정리한 내용까지 함께 읽었습니다.\n" : "") + fail;
    job.messages.push({ from: "디오", text: feedback
      ? `${gem}말씀 반영해서 방향을 다시 잡았습니다.\n${r.summary}\n\n아래에서 하나 골라 주세요.`
      : `${gem}자료를 읽었습니다.\n${r.summary}\n\n방향 세 가지를 골라 보세요.`, at: Date.now() });
  } catch (e) {
    console.error("runDirections", e);
    finishSteps(job);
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
  if (await stopIfOver(job)) return;
  job.progress = [];
  try {
    if (!d) throw new Error("고른 방향이 없습니다");
    // 같은 방향으로 이미 취재해 둔 근거가 있으면 다시 검색하지 않는다(멈춘 뒤 다시 누를 때 비용 절약).
    if (job.researchFor === d.title && (job.research?.length ?? 0) >= 4) {
      await step(job, "저장해 둔 취재 근거로 이어 하기", `근거 ${job.research!.length}개, 다시 검색하지 않음`);
    } else {
      await step(job, "취재: 웹 검색으로 근거 모으기", "숫자·인용·기관 발표·언론 보도 8~12개, 보통 1~2분");
      try { job.research = await research(await enrichMaterial(job), d, authorNotes(job)); job.researchFor = d.title; }
      catch (e) { console.error("research", e); job.research = d.facts ?? []; }
    }
    await step(job, "채널 글쓰기·만화 대본 (두 갈래 동시)", `근거 ${job.research!.length}개 확보: ` + job.research!.slice(0, 3).map((f) => f.source).join(", ") + " 등");
    job.workStarted = Date.now();
    await saveJob(job);
    if (origin && process.env.APP_SECRET) {
      const r = await fetch(`${origin}/api/jobs/${job.id}/continue`, { method: "POST", headers: { "x-internal": process.env.APP_SECRET } }).catch(() => null);
      if (r?.ok) return;
    }
    await runWrite(job);
  } catch (e) {
    console.error("runOutputs", e);
    finishSteps(job);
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
    let o = await makeOutputs(await enrichMaterial(job), d, authorNotes(job), job.research);
    if (Date.now() - t0 < 200_000) {
      await step(job, "편집장 검수: 제목·근거·출처 점검", "약 20~40초");
      try { o = await reviewOutputs(o); } catch (e) { console.error("review", e); }
    }
    finishSteps(job);
    job.outputs = o;
    job.checks = checkOutputs(job.outputs);
    job.status = "승인 대기";
    const rv = o.review ? ` 편집장 검수 ${o.review.score}/10점, 고칠 점은 '근거' 탭에 적어 두었습니다.` : "";
    job.messages.push({ from: "디오", text: `결과물을 만들었습니다. 근거 ${o.sources?.length ?? 0}개를 썼습니다.${rv} '결과 확인'에서 채널별로 보시고 승인해 주세요.`, at: Date.now() });
  } catch (e) {
    console.error("runWrite", e);
    finishSteps(job);
    job.messages.push({ from: "디오", text: "결과물을 만들지 못했습니다. 방향 번호를 한 번 더 눌러 주세요. (" + errText(e) + ")", at: Date.now() });
  }
  job.working = undefined; job.workStarted = undefined;
  await saveJob(job);
}
