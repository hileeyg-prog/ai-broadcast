"use client";
import { useState } from "react";
import Link from "next/link";
import { useJob } from "@/lib/useJob";

export default function Talk() {
  const { job, setJob, loading } = useJob();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  if (loading) return <p>불러오는 중…</p>;
  if (!job) return <Empty />;

  async function send(body: { text?: string; chosen?: number }) {
    setBusy(true);
    const r = await fetch(`/api/jobs/${job!.id}/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setJob(await r.json()); setText(""); setBusy(false);
  }
  return (
    <>
      <h1>디오와 대화하기</h1>
      <p className="sub"><span className="status">{job.status}</span></p>
      {job.messages.map((m, i) => <div key={i} className={"bubble " + (m.from === "디오" ? "dio" : "me")}>{m.text}</div>)}
      {job.directions && (
        <div className="card">
          <p className="note">방향을 하나 고르세요</p>
          {job.directions.map((d, i) => (
            <button key={i} className={"opt" + (job.chosen === i ? " on" : "")} disabled={busy} onClick={() => send({ chosen: i })}>
              <b>{i + 1}. {d.title}</b><br /><span className="note">독자: {d.reader} · {d.claim}</span>
            </button>
          ))}
        </div>
      )}
      <div className="card" style={{ display: "flex", gap: 8 }}>
        <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="고칠 점을 말해 주세요" />
        <button className="btn primary" style={{ width: 90 }} disabled={busy || !text.trim()} onClick={() => send({ text })}>보내기</button>
      </div>
      {busy && <p className="note">디오가 만드는 중입니다. 1분쯤 걸릴 수 있어요.</p>}
      {job.outputs && <Link className="btn gold" href="/result">결과 확인하기 →</Link>}
    </>
  );
}
function Empty() {
  return <><h1>디오와 대화하기</h1><p className="sub">아직 맡긴 작업이 없습니다.</p><Link className="btn primary" href="/">자료 넣으러 가기</Link></>;
}
