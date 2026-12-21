"use client";
import { useState } from "react";
import type { TrendItem } from "@/lib/trends";

const MEDIA = [
  { id: "news", icon: "📰", label: "기사", hint: "최근 24시간 주요 기사" },
  { id: "shorts", icon: "🎬", label: "쇼츠", hint: "최근 3일 조회수순" },
  { id: "youtube", icon: "▶️", label: "유튜브", hint: "최근 7일 조회수순" },
] as const;
const views = (n?: number) => n == null ? "" : n >= 1e4 ? `조회 ${(n / 1e4).toFixed(n >= 1e5 ? 0 : 1)}만` : `조회 ${n.toLocaleString("ko-KR")}`;
const ago = (d: string) => { const h = Math.round((Date.now() - +new Date(d)) / 36e5); return h < 1 ? "방금" : h < 24 ? `${h}시간 전` : `${Math.round(h / 24)}일 전`; };

// 첫 화면 아래: 오늘 화제를 고르면 그 링크로 바로 디오에게 맡긴다
export default function TodayTrends({ onPick, busy }: { onPick: (it: TrendItem, kind: string) => void; busy: boolean }) {
  const [topic, setTopic] = useState<"btc" | "ai">("btc");
  const [media, setMedia] = useState<string | null>(null);
  const [items, setItems] = useState<TrendItem[]>([]);
  const [state, setState] = useState("");
  const [region, setRegion] = useState<"kr" | "global">("kr");

  async function open(t: "btc" | "ai", m: string, rg = region) {
    setTopic(t); setMedia(m); setRegion(rg); setItems([]); setState(rg === "global" && m !== "news" ? "해외 영상을 불러와 한글로 옮기는 중…" : "불러오는 중…");
    try {
      const r = await fetch(`/api/trends?topic=${t}&media=${m}&region=${rg}`, { cache: "no-store" });
      const j = await r.json();
      setItems(j.items ?? []);
      setState(j.error ? j.error : (j.items?.length ? "" : "지금은 목록이 비어 있습니다."));
    } catch { setState("목록을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요."); }
  }
  const cur = MEDIA.find((x) => x.id === media);

  return (
    <section className="trends">
      <h2>🔥 오늘의 화제에서 고르기</h2>
      <div className="seg" role="tablist">
        {(["btc", "ai"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={topic === t} className={topic === t ? "on" : ""} onClick={() => media ? open(t, media) : setTopic(t)}>{t === "btc" ? "₿ 비트코인" : "🤖 AI"}</button>
        ))}
      </div>
      <div className="grid3">
        {MEDIA.map((m) => <button key={m.id} className={"btn" + (media === m.id ? " on" : "")} onClick={() => open(topic, m.id)}><i>{m.icon}</i>{m.label}</button>)}
      </div>
      {media && media !== "news" && <div className="seg small" role="tablist">
        {(["kr", "global"] as const).map((rg) => <button key={rg} role="tab" aria-selected={region === rg} className={region === rg ? "on" : ""} onClick={() => open(topic, media, rg)}>{rg === "kr" ? "🇰🇷 국내" : "🌍 해외(한글 번역)"}</button>)}
      </div>}
      {media && <p className="note">{topic === "btc" ? "비트코인" : "AI"} · {cur?.hint}. 고르면 디오가 바로 작업을 시작합니다.</p>}
      {state && <p className="note">{state}</p>}
      <ul className="trend-list">
        {items.map((it, i) => (
          <li key={it.url}>
            <button disabled={busy} onClick={() => onPick(it, cur?.label ?? "")}>
              <span className="rank">{i + 1}</span>
              {it.thumb && <img src={it.thumb} alt="" loading="lazy" />}
              <span className="tt"><b>{it.title}</b>{it.original && <small className="orig">{it.original}</small>}<small>{it.source} · {ago(it.date)}{it.views != null ? " · " + views(it.views) : ""}</small></span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
