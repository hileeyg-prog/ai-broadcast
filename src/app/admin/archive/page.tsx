"use client";
import { useState } from "react";
import { useRows } from "@/components/Crud";
type H = { sourceId: string; title: string; para: number; text: string; score: number };
export default function P() {
  const [q, setQ] = useState(""); const [hits, setHits] = useState<H[] | null>(null);
  const src = useRows("sources");
  const go = async (e: React.FormEvent) => { e.preventDefault(); setHits(await (await fetch(`/api/admin/search?q=${encodeURIComponent(q)}`)).json()); };
  const mark = (t: string) => {
    const ks = q.split(/\s+/).filter(Boolean).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (!ks.length) return t;
    return t.split(new RegExp(`(${ks.join("|")})`, "g")).map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p));
  };
  return (<><h1>13 디지털 자산 보관소</h1>
    <p className="note">원본 {src.rows.length}건 · 문단 단위 검색. Supabase 연결 뒤에는 의미 검색(pgvector)이 함께 붙습니다. 디오가 참조한 대목은 여기서 원문까지 찾아볼 수 있습니다.</p>
    <form className="form" onSubmit={go}><label className="wide">지식 검색<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="예) 금융주권, 1BTC, 실록" /></label><div><button className="sbtn p">검색</button></div></form>
    {hits?.length === 0 && <p className="note">찾은 대목이 없습니다.</p>}
    {hits?.map((h, i) => <div className="card" key={i}><span className="note">{h.title} · {h.para}번째 문단</span><p style={{ margin: "6px 0 0" }}>{mark(h.text)}</p></div>)}
    <div className="card"><b>백업</b><p className="note">모든 작업·원본·설정을 JSON 한 파일로 내려받습니다.</p><a className="sbtn" href="/api/admin/export" download>백업 내려받기</a></div></>);
}
