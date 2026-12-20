"use client";
import Crud, { type R, useRows } from "@/components/Crud";
async function dio(mode: string, text: string) {
  const r = await fetch("/api/admin/dio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode, text }) });
  const j = await r.json(); if (!r.ok) alert(j.error); return r.ok ? String(j.out).trim() : null;
}
export default function P() {
  const act = (r: R, api: ReturnType<typeof useRows>) => <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
    <button className="sbtn" onClick={async () => { const c = await dio("질문분류", String(r.question)); if (c) api.patch(r.id, { category: c }); }}>분류</button>
    <button className="sbtn" onClick={async () => { const d = await dio("답글초안", String(r.question)); if (d) api.patch(r.id, { draft: d, state: "답글 초안" }); }}>답글 초안</button>
    {r.draft ? <button className="sbtn" onClick={() => navigator.clipboard.writeText(String(r.draft))}>초안 복사</button> : null}
    <select value={String(r.state)} onChange={(e) => api.patch(r.id, { state: e.target.value })}>{["새 질문", "답글 초안", "답함", "강의 문의", "후속편 후보"].map((v) => <option key={v}>{v}</option>)}</select></div>;
  return (<><h1>14 독자 커뮤니티</h1><p className="note">카톡방·댓글 질문을 모아 분류하고 답글 초안을 받습니다. 답글은 작가가 직접 올립니다. 자주 나오는 질문은 &lsquo;후속편 후보&rsquo;로 두면 Q&amp;A 100선 회차로 이어집니다.</p>
    <Crud col="community" addLabel="질문 넣기" columns={["question", "asker", "category", "draft", "state"]} defaults={{ state: "새 질문", category: "" }} fields={[
      { key: "question", label: "질문", type: "textarea" }, { key: "asker", label: "질문한 곳", type: "select", options: ["카톡방", "유튜브 댓글", "인스타 댓글", "강의 현장", "기타"] }]}
      render={{ asker: (r) => String(r.asker), draft: (r) => String(r.draft ?? "").slice(0, 200) }} actions={act} /></>);
}
