"use client";
import Crud, { useRows } from "@/components/Crud";
import { useJobs, titleOf } from "@/lib/useJobs";
export default function P() {
  const { jobs, reload } = useJobs(); const costs = useRows("costs");
  const m = new Date().getMonth(); const month = costs.rows.filter((c) => new Date(c.createdAt).getMonth() === m);
  const retry = async (id: string) => { const r = await fetch(`/api/jobs/${id}/retry`, { method: "POST" }); if (!r.ok) alert((await r.json()).error); reload(); };
  return (<><h1>15 AI 자동화 관리</h1>
    <div className="kpis"><div className="kpi"><span className="note">모델</span><b style={{ fontSize: 18 }}>디오 = Claude (DIO_MODEL)</b></div>
      <div className="kpi"><span className="note">이번 달 호출</span><b>{month.length}</b></div>
      <div className="kpi"><span className="note">이번 달 비용</span><b>{month.reduce((a, c) => a + Number(c.won || 0), 0).toLocaleString("ko-KR")}원</b></div></div>
    <h2 style={{ fontSize: 18 }}>작업 큐</h2>
    <table className="t" style={{ marginBottom: 16 }}><thead><tr><th>작업</th><th>상태</th><th>접수</th><th /></tr></thead><tbody>
      {jobs.map((j) => <tr key={j.id}><td>{titleOf(j)}</td><td><span className="pill">{j.status}</span></td><td className="note">{new Date(j.createdAt).toLocaleString("ko-KR")}</td>
        <td>{j.status === "접수" && !j.directions && <button className="sbtn" onClick={() => retry(j.id)}>재처리</button>}</td></tr>)}
    </tbody></table>
    <h2 style={{ fontSize: 18 }}>지속 규칙 (&lsquo;앞으로도 이렇게&rsquo;)</h2>
    <p className="note">켜 둔 규칙은 디오가 모든 작업에 따릅니다. 끄면 바로 빠집니다.</p>
    <Crud col="rules" addLabel="규칙 추가" columns={["body", "active"]} defaults={{ active: true }} fields={[{ key: "body", label: "규칙", wide: true }]}
      render={{ active: (r) => (r.active === false ? "꺼짐" : "켜짐") }}
      actions={(r, api) => <button className="sbtn" onClick={() => api.patch(r.id, { active: r.active === false })}>{r.active === false ? "켜기" : "끄기"}</button>} />
    <h2 style={{ fontSize: 18 }}>경보</h2>
    <Crud col="alerts" addLabel="경보 기록" columns={["level", "message", "resolved"]} defaults={{ resolved: false }} fields={[
      { key: "level", label: "수준", type: "select", options: ["안내", "경고", "장애"] }, { key: "message", label: "내용", wide: true }]}
      render={{ resolved: (r) => (r.resolved ? "해결" : "열림") }}
      actions={(r, api) => !r.resolved && <button className="sbtn" onClick={() => api.patch(r.id, { resolved: true })}>해결</button>} />
    <h2 style={{ fontSize: 18 }}>비용 기록</h2>
    <table className="t"><thead><tr><th>서비스</th><th>원</th><th>시각</th></tr></thead><tbody>
      {costs.rows.slice(0, 50).map((c) => <tr key={c.id}><td>{String(c.service)}</td><td>{Number(c.won).toLocaleString()}</td><td className="note">{new Date(c.createdAt).toLocaleString("ko-KR")}</td></tr>)}
      {costs.rows.length === 0 && <tr><td colSpan={3} className="note">아직 없습니다.</td></tr>}</tbody></table></>);
}
