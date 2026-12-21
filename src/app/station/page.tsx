"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Job } from "@/lib/types";

const CAP = 250000, ALERT = 200000;
export default function Station() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [dio, setDio] = useState<boolean | null>(null);
  const [series, setSeries] = useState<{ id: string; name: string; total: number; done: number }[]>([]);
  const router = useRouter();
  const [ask, setAsk] = useState<string | null>(null);
  async function del(id: string) {
    const r = await fetch(`/api/jobs/${id}`, { method: "DELETE" });
    if (!r.ok) { alert((await r.json().catch(() => ({}))).error ?? "지우지 못했습니다"); return; }
    setJobs((js) => js.filter((j) => j.id !== id)); setAsk(null);
    if (localStorage.getItem("currentJob") === id) localStorage.removeItem("currentJob");
  }
  useEffect(() => {
    fetch("/api/jobs").then((r) => r.json()).then((d) => { setJobs(d.jobs); setDio(d.dio); });
    fetch("/api/admin/overview").then((r) => r.json()).then((o) => setSeries(o.series));
  }, []);
  const month = new Date().getMonth();
  const spent = jobs.filter((j) => new Date(j.createdAt).getMonth() === month).reduce((a, j) => a + j.costWon, 0);
  const pct = Math.min(100, (spent / CAP) * 100);
  return (
    <>
      <h1>방송국 둘러보기</h1>
      <div className="card">
        <p className="note">이번 달 비용 (상한 25만 원, 20만 원에서 알림)</p>
        <b style={{ fontSize: 28 }}>{spent.toLocaleString("ko-KR")}원</b>
        <div style={{ height: 12, background: "var(--line)", borderRadius: 6, marginTop: 8 }} role="meter" aria-valuenow={spent} aria-valuemax={CAP} aria-label="이번 달 비용">
          <div style={{ width: `${pct}%`, height: 12, borderRadius: 6, background: spent >= ALERT ? "var(--red)" : "var(--blue)" }} />
        </div>
      </div>
      <div className="card">
        <p className="note">연결 상태</p>
        <div>{dio ? "✅" : "⏳"} 디오(Claude API) {dio ? "연결됨" : "연결 전"}</div>
        <div>⏳ 인스타그램 · 틱톡 · 유튜브 자동 게시: 2단계</div>
        <div>⏳ 작가 목소리 복제: 가입 후 연결</div>
      </div>
      {series.length > 0 && <div className="card"><p className="note">시리즈 진행률</p>
        {series.map((x) => <div key={x.id} style={{ margin: "6px 0" }}>{x.name} <b>{x.done}/{x.total}</b>
          <div style={{ height: 8, background: "var(--line)", borderRadius: 4 }}><div style={{ width: `${(x.done / x.total) * 100}%`, height: 8, borderRadius: 4, background: "var(--gold)" }} /></div></div>)}</div>}
      <a className="btn" href="/admin/dashboard" style={{ marginBottom: 14 }}>관리자 화면 (PC) →</a>
      <h2 style={{ fontSize: 20 }}>지난 작업</h2>
      {jobs.length === 0 && <p className="note">아직 작업이 없습니다.</p>}
      {jobs.map((j) => (
        <div key={j.id} className="job-row">
          <button className="opt" onClick={() => { localStorage.setItem("currentJob", j.id); router.push(j.outputs ? "/result" : "/talk"); }}>
            <span className="status">{j.status}</span> <span className="note">{new Date(j.createdAt).toLocaleDateString("ko-KR")}</span><br />
            <b>{j.directions?.[j.chosen ?? 0]?.title || j.memo.slice(0, 40) || "제목 없음"}</b>
          </button>
          {ask === j.id
            ? <div className="del-ask">이 작업을 지울까요? 되살릴 수 없습니다. <button className="sbtn danger" onClick={() => del(j.id)}>지우기</button> <button className="sbtn" onClick={() => setAsk(null)}>취소</button></div>
            : <button className="del-btn" aria-label="이 작업 지우기" onClick={() => setAsk(j.id)}>🗑 지우기</button>}
        </div>
      ))}
    </>
  );
}
