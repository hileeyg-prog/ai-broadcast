// 디오에게 넘기기 전에 자료를 보강한다: 유튜브 링크는 제미나이가 영상을 보고 정리한 내용을 붙인다.
import type { Job } from "./types";
import { analyzeYouTube, geminiConnected, youtubeLinks, youtubeMeta } from "./gemini";
import { insert } from "./store";

export async function enrichMaterial(job: Job, extraNotes: string[] = [], onStep?: (label: string, detail?: string) => Promise<void>): Promise<string> {
  job.analyses ??= [];
  job.analysisErrors = [];
  const notes: string[] = [];
  // 링크 칩뿐 아니라 글 안에 붙여 넣은 주소도 찾는다.
  const inMemo = job.memo.match(/https?:\/\/[^\s)>\]]+/g) ?? [];
  const urls = [...new Set(youtubeLinks([...job.links, ...inMemo]))];
  // 영상 여러 개는 동시에 본다.
  const todo = urls.slice(0, 3).filter((u) => !job.analyses!.some((x) => x.url === u));
  if (todo.length && geminiConnected() && onStep) await onStep(`제미나이가 영상 ${todo.length}개를 보는 중`, "영상 길이에 따라 30초~2분");
  await Promise.all(todo.map(async (url) => {
    if (!geminiConnected()) return;
    try {
      job.analyses!.push({ url, by: "제미나이", text: await analyzeYouTube(url), at: Date.now() });
      await insert("costs", { service: "제미나이 영상 분석", won: 0, jobId: job.id });
    } catch (e) {
      const msg = String((e as Error).message).slice(0, 160);
      console.error("gemini", url, msg);
      job.analysisErrors!.push(msg);
      notes.push(`[제미나이 분석 실패: ${url}] ${msg}`);
    }
  }));
  // 영상의 실제 제목·설명란(유튜브 공식 API). 이것이 주제의 기준이다.
  const metas = await Promise.all(urls.slice(0, 3).map((u) => youtubeMeta(u).catch(() => null)));
  metas.forEach((m, i) => { if (m) notes.unshift(`[유튜브 공식 정보: ${urls[i]}]\n제목: ${m.title}\n채널: ${m.channel} · 올린 날 ${m.date}\n설명란: ${m.description || "없음"}`); });
  for (const url of urls.slice(0, 3)) {
    const a = job.analyses.find((x) => x.url === url);
    if (a) notes.push(`[${a.by}가 영상을 직접 보고 정리한 내용: ${url}]\n${a.text}`);
    else if (!geminiConnected()) notes.push(`[유튜브 링크 ${url}: 제미나이 미연결이라 영상 내용은 웹 검색으로만 확인]`);
  }
  return [job.memo, ...job.links.map((l) => "링크: " + l), ...extraNotes, ...notes].filter(Boolean).join("\n\n");
}
