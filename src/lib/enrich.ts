// 디오에게 넘기기 전에 자료를 보강한다: 유튜브 링크는 제미나이가 영상을 보고 정리한 내용을 붙인다.
import type { Job } from "./types";
import { analyzeYouTube, geminiConnected, youtubeLinks } from "./gemini";
import { insert } from "./store";

export async function enrichMaterial(job: Job, extraNotes: string[] = []): Promise<string> {
  job.analyses ??= [];
  job.analysisErrors = [];
  const notes: string[] = [];
  // 링크 칩뿐 아니라 글 안에 붙여 넣은 주소도 찾는다.
  const inMemo = job.memo.match(/https?:\/\/[^\s)>\]]+/g) ?? [];
  const urls = [...new Set(youtubeLinks([...job.links, ...inMemo]))];
  for (const url of urls.slice(0, 3)) {
    let a = job.analyses.find((x) => x.url === url);
    if (!a && geminiConnected()) {
      try {
        a = { url, by: "제미나이", text: await analyzeYouTube(url), at: Date.now() };
        job.analyses.push(a);
        await insert("costs", { service: "제미나이 영상 분석", won: 0, jobId: job.id });
      } catch (e) {
        const msg = String((e as Error).message).slice(0, 160);
        console.error("gemini", url, msg);
        job.analysisErrors.push(msg);
        notes.push(`[제미나이 분석 실패: ${url}] ${msg}`);
      }
    }
    if (a) notes.push(`[${a.by}가 영상을 직접 보고 정리한 내용: ${url}]\n${a.text}`);
    else if (!geminiConnected()) notes.push(`[유튜브 링크 ${url}: 제미나이 미연결이라 영상 내용은 웹 검색으로만 확인]`);
  }
  return [job.memo, ...job.links.map((l) => "링크: " + l), ...extraNotes, ...notes].filter(Boolean).join("\n\n");
}
