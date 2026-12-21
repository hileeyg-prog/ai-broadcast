"use client";
import { useEffect, useState } from "react";
const F: [string, string, boolean?][] = [["brand", "브랜드"], ["publisher", "발행인"], ["editor", "AI 편집장 이름"], ["disclosure", "고지 문구(모든 결과물 끝)"],
  ["budget_cap", "월 비용 상한(원)"], ["daily_cap_won", "하루 비용 한도(원, 기본 5000)"], ["budget_alert", "알림 기준(원)"], ["retention_days", "자료 보존 기간(일)"], ["style", "유량체 문체 예문 (디오가 따라 씁니다)", true]];
export default function P() {
  const [s, setS] = useState<Record<string, string>>({}); const [msg, setMsg] = useState("");
  useEffect(() => { fetch("/api/admin/settings").then((r) => r.json()).then(setS); }, []);
  const save = async (e: React.FormEvent) => { e.preventDefault(); setS(await (await fetch("/api/admin/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(s) })).json()); setMsg("저장했습니다"); };
  return (<><h1>16 환경 설정</h1>
    <form className="form" onSubmit={save}>
      {F.map(([k, l, big]) => <label key={k} className={big ? "wide" : ""}>{l}{big ? <textarea value={s[k] ?? ""} onChange={(e) => setS({ ...s, [k]: e.target.value })} placeholder="예문 5개를 빈 줄로 구분해 넣어 주세요" /> : <input value={s[k] ?? ""} onChange={(e) => setS({ ...s, [k]: e.target.value })} />}</label>)}
      <div className="wide" style={{ display: "flex", gap: 10, alignItems: "center" }}><button className="sbtn p">저장</button>{msg && <span className="note">{msg}</span>}</div>
    </form>
    <div className="card"><b>접근 권한</b><p className="note">작가 한 명만 씁니다. Supabase 연결 뒤 로그인한 작가 계정만 모든 자료를 읽고 씁니다(행 단위 보안).</p>
      <b>복구</b><p className="note">13 보관소의 &lsquo;백업 내려받기&rsquo;로 전체를 저장할 수 있습니다. Supabase는 매일 자동 백업됩니다.</p></div></>);
}
