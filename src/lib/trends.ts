// 오늘의 화제: 기사(구글 뉴스 RSS)와 쇼츠·유튜브(YouTube Data API, 조회수순)
export type Topic = "btc" | "ai";
export type Media = "news" | "shorts" | "youtube";
export interface TrendItem { title: string; url: string; source: string; date: string; views?: number; thumb?: string }

const Q: Record<Topic, { news: string; yt: string }> = {
  btc: { news: "비트코인 OR 암호화폐", yt: "비트코인" },
  ai: { news: "인공지능 OR AI", yt: "AI 인공지능" },
};

const decode = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
const tag = (x: string, t: string) => decode(x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1] ?? "");

async function news(topic: Topic): Promise<TrendItem[]> {
  const q = encodeURIComponent(`${Q[topic].news} when:1d`);
  const r = await fetch(`https://news.google.com/rss/search?q=${q}&hl=ko&gl=KR&ceid=KR:ko`, { next: { revalidate: 1800 } });
  if (!r.ok) throw new Error(`구글 뉴스 응답 ${r.status}`);
  const xml = await r.text();
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 15).map(([, it]) => {
    const source = tag(it, "source");
    const title = tag(it, "title").replace(new RegExp(`\\s+-\\s+${source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`), "");
    return { title, url: tag(it, "link"), source, date: new Date(tag(it, "pubDate")).toISOString() };
  });
}

async function youtube(topic: Topic, shorts: boolean): Promise<TrendItem[]> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error("유튜브 키(YOUTUBE_API_KEY)가 아직 연결되지 않았습니다.");
  const after = new Date(Date.now() - (shorts ? 3 : 7) * 864e5).toISOString();
  const p = new URLSearchParams({ part: "snippet", type: "video", order: "viewCount", maxResults: "15", regionCode: "KR", relevanceLanguage: "ko", publishedAfter: after, q: Q[topic].yt + (shorts ? " #shorts" : ""), videoDuration: shorts ? "short" : "medium", key });
  const s = await fetch(`https://www.googleapis.com/youtube/v3/search?${p}`, { next: { revalidate: 1800 } });
  const sj = await s.json();
  if (!s.ok) throw new Error(`유튜브 오류(${s.status}): ${sj?.error?.message ?? ""}`);
  const ids: string[] = (sj.items ?? []).map((i: { id: { videoId: string } }) => i.id.videoId).filter(Boolean);
  if (!ids.length) return [];
  const v = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${ids.join(",")}&key=${key}`, { next: { revalidate: 1800 } });
  const vj = await v.json();
  type V = { id: string; snippet: { title: string; channelTitle: string; publishedAt: string; thumbnails: { medium?: { url: string } } }; statistics: { viewCount?: string } };
  return ((vj.items ?? []) as V[]).map((x) => ({
    title: decode(x.snippet.title), source: x.snippet.channelTitle, date: x.snippet.publishedAt,
    url: shorts ? `https://www.youtube.com/shorts/${x.id}` : `https://youtu.be/${x.id}`,
    views: Number(x.statistics.viewCount ?? 0), thumb: x.snippet.thumbnails.medium?.url,
  })).sort((a, b) => (b.views ?? 0) - (a.views ?? 0));
}

export function getTrends(topic: Topic, media: Media) {
  return media === "news" ? news(topic) : youtube(topic, media === "shorts");
}
