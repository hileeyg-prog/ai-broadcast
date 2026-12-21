// 제미나이(구글) 협업: 클로드가 직접 보지 못하는 유튜브 영상을 제미나이가 보고 요지를 정리한다.
// GEMINI_API_KEY가 있을 때만 동작. 모델은 GEMINI_MODEL(기본 gemini-3.8-flash).
const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
export const geminiConnected = () => !!process.env.GEMINI_API_KEY;

export function youtubeLinks(links: string[]): string[] {
  return links.filter((l) => /^https?:\/\/(www\.|m\.)?(youtube\.com\/(watch|shorts|live)|youtu\.be\/)/i.test(l.trim()));
}
// youtu.be/ID, shorts/ID → watch?v=ID 로 통일
export function videoId(u: string): string {
  const c = canonical(u); const m = c.match(/[?&]v=([^&]+)/); return m ? m[1] : "";
}
// 유튜브 공식 API로 영상의 실제 제목·채널·설명란을 가져온다(YOUTUBE_API_KEY 필요).
export async function youtubeMeta(u: string): Promise<{ title: string; channel: string; date: string; description: string } | null> {
  const key = process.env.YOUTUBE_API_KEY; const id = videoId(u);
  if (!key || !id) return null;
  const r = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${id}&key=${key}`);
  if (!r.ok) return null;
  const s = (await r.json())?.items?.[0]?.snippet;
  return s ? { title: s.title, channel: s.channelTitle, date: String(s.publishedAt).slice(0, 10), description: String(s.description ?? "").slice(0, 1500) } : null;
}
function canonical(u: string): string {
  try {
    const x = new URL(u.trim());
    let id = x.searchParams.get("v") ?? "";
    if (x.hostname.endsWith("youtu.be")) id = x.pathname.slice(1);
    const m = x.pathname.match(/\/(shorts|live)\/([^/?]+)/); if (m) id = m[2];
    return id ? `https://www.youtube.com/watch?v=${id}` : u;
  } catch { return u; }
}

const PROMPT = `영상을 열 수 없거나 내용을 확인할 수 없으면 다른 말 없이 ACCESS_FAIL 한 단어만 답하라. 추측해서 쓰지 않는다.
이 유튜브 영상을 끝까지 보고, 한국어로 아래 형식대로 정리하라. 영상에 없는 내용은 쓰지 않는다. 화면이나 음성에서 확인한 것만 쓴다.
[영상] 제목 / 채널(진행자) / 화면에 보이는 날짜가 있으면 날짜
[요지] 3문장
[핵심 발언] 직접 인용 3~5개. 각 줄: "인용문" (MM:SS, 말한 사람)
[숫자·데이터] 영상에 나온 숫자와 그 출처(영상이 밝힌 기관·자료) 목록. 각 줄에 MM:SS
[주장과 근거] 영상의 핵심 주장 2~3개와 영상이 댄 근거
[확인 필요] 영상이 출처 없이 말한 숫자나 주장
[저작권] 화면·설명에 재배포 금지 등 고지가 보이면 그대로 적고, 없으면 "보이지 않음"`;

// 구글 쪽이 붐빌 때(503·429) 잠시 쉬었다 최대 3번 다시 시도한다.
export async function analyzeYouTube(url: string): Promise<string> {
  let last: unknown;
  for (let i = 0; i < 3; i++) {
    try { return await analyzeOnce(url); }
    catch (e) {
      last = e;
      if (!/high demand|overloaded|UNAVAILABLE|503|429|RESOURCE_EXHAUSTED|try again/i.test(String((e as Error).message))) throw e;
      await new Promise((r) => setTimeout(r, 4000 * (i + 1)));
    }
  }
  throw last;
}
let thinkingOk = true; // 생각을 짧게(thinkingLevel low). 모델이 거부하면 다음부터 빼고 보낸다.
async function analyzeOnce(url: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("NO_GEMINI_KEY");
  const call = () => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({ contents: [{ parts: [{ file_data: { file_uri: canonical(url) } }, { text: PROMPT }] }], generationConfig: { mediaResolution: "MEDIA_RESOLUTION_LOW", ...(thinkingOk ? { thinkingConfig: { thinkingLevel: "low" } } : {}) } }),
  });
  let r = await call();
  if (r.status === 400 && thinkingOk) { thinkingOk = false; r = await call(); }
  const j = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[]; error?: { message?: string } };
  if (!r.ok) throw new Error("제미나이 오류(" + r.status + "): " + (j.error?.message ?? "").toString().slice(0, 200));
  const text = (j.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("").trim();
  if (!text) throw new Error("제미나이가 빈 답을 주었습니다(비공개 영상이거나 일시 오류).");
  if (/^ACCESS_FAIL/.test(text)) throw new Error("제미나이가 이 영상을 열지 못했습니다(유튜브 공식 정보와 웹 검색으로 대신합니다).");
  return text;
}
