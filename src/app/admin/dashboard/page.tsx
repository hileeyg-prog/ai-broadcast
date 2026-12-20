"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
type O = { byStatus: Record<string, number>; total: number; monthWon: number; cap: number; alertAt: number; paused: boolean; dio: boolean;
  waiting: { id: string; title: string; why: string }[]; stuck: { id: string; title: string; why: string }[];
  today: { id: string; channel: string; at: string; jobId: string }[]; alerts: { id: string; level: string; message: string }[];
  series: { id: string; name: string; total: number; done: number; inProgress: number }[] };
const ST = ["접수", "제작 중", "검증 중", "승인 대기", "승인 완료", "예약 확인", "발행 확인"];
export default function D() {
  const [o, setO] = useState<O | null>(null);
  const load = () => fetch("/api/admin/overview").then((r) => r.json()).then(setO);
  useEffect(() => { load(); }, []);
  if (!o) return <p>불러오는 중…</p>;
  const pause = async () => { await fetch("/api/admin/pause", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ paused: !o.paused, reason: "관리자 화면" }) }); load(); };
  return (<>
    <h1>01 종합 대시보드</h1>
    <div style={{ display: "flex", gap: 10, marginBottom: 14, alignItems: "center", flexWrap: "wrap" }}>
      <span className="pill" style={{ background: o.dio ? "#DFF3E4" : "#FCE9C9" }}>디오 {o.dio ? "연결됨" : "연결 전"}</span>
      <span className="pill" style={{ background: o.paused ? "#F8D7D3" : "#DFF3E4" }}>발행 {o.paused ? "일시 정지" : "정상"}</span>
      <button className={"sbtn" + (o.paused ? " p" : " r")} onClick={pause}>{o.paused ? "발행 재개" : "모든 발행 일시 정지"}</button>
      {o.series.length === 0 && <button className="sbtn" onClick={async () => { await fetch("/api/admin/seed", { method: "POST" }); load(); }}>기본 시리즈·채널·설정 넣기</button>}
    </div>
    <div className="kpis">
      {ST.map((s) => <div className="kpi" key={s}><span className="note">{s}</span><b>{o.byStatus[s] || 0}</b></div>)}
      <div className="kpi"><span className="note">이번 달 비용</span><b style={{ color: o.monthWon >= o.alertAt ? "var(--red)" : undefined }}>{o.monthWon.toLocaleString("ko-KR")}원</b><div className="bar"><i style={{ width: `${Math.min(100, (o.monthWon / o.cap) * 100)}%`, background: o.monthWon >= o.alertAt ? "var(--red)" : undefined }} /></div></div>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))", gap: 14 }}>
      <div className="card"><b>대기 사유</b>{[...o.waiting, ...o.stuck].map((w) => <div key={w.id}><Link href={`/result?job=${w.id}`}>{w.title}</Link> <span className="note">· {w.why}</span></div>)}{o.waiting.length + o.stuck.length === 0 && <p className="note">없음</p>}</div>
      <div className="card"><b>오늘의 일정</b>{o.today.map((t) => <div key={t.id}>{t.at.slice(11, 16)} {t.channel}</div>)}{o.today.length === 0 && <p className="note">예약 없음</p>}</div>
      <div className="card"><b>경보·장애</b>{o.alerts.map((a) => <div key={a.id}>⚠️ [{a.level}] {a.message}</div>)}{o.alerts.length === 0 && <p className="note">없음</p>}</div>
      <div className="card"><b>시리즈 진행률</b>{o.series.map((s) => <div key={s.id} style={{ margin: "6px 0" }}>{s.name} {s.done}/{s.total} <span className="note">(제작 중 {s.inProgress})</span><div className="bar"><i style={{ width: `${(s.done / s.total) * 100}%` }} /></div></div>)}</div>
    </div>
  </>);
}
