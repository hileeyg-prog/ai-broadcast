"use client";
import DioBox from "@/components/DioBox";
import { useRows } from "@/components/Crud";
export default function P() {
  const d = useRows("drafts");
  return (<><h1>04 AI 글쓰기 스튜디오</h1><p className="note">칼럼·블로그·대본·채굴체·교열·번역. 작가 지속 규칙과 문체 예문(16 환경 설정)이 함께 들어갑니다.</p>
    <DioBox modes={["칼럼", "블로그", "대본", "채굴체", "교열", "번역"]} onDone={d.reload} />
    <h2 style={{ fontSize: 18 }}>지난 글</h2>
    {d.rows.map((r) => <details key={r.id} className="card"><summary><span className="pill">{String(r.mode)}</span> {String(r.input).slice(0, 60)} <span className="note">{new Date(r.createdAt).toLocaleString("ko-KR")}</span></summary><pre className="copy">{String(r.output)}</pre></details>)}
    {d.rows.length === 0 && <p className="note">아직 없습니다.</p>}</>);
}
