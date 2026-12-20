"use client";
import { useState } from "react";
import Link from "next/link";
import { useJob } from "@/lib/useJob";

export default function Talk() {
  const { job, setJob, loading, working } = useJob();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  if (loading) return <p>불러오는 중…</p>;
  if (!job) return <Empty />;
  const busy = sending || working;

  async function send(body: { text?: string; chosen?: number }) {
    setSending(true); setErr("");
    // 보낸 말은 바로 화면에 보이게 한다.
    if (body.text) setJob({ ...job!, messages: [...job!.messages, { from: "작가", text: body.text, at: Date.now() }] });
    setText("");
    try {
      const r = await fetch(`/api/jobs/${job!.id}/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const t = await r.text();
      let j: { id?: string; error?: string } = {};
      try { j = JSON.parse(t); } catch { /* JSON 아님 */ }
      if (!r.ok || !j.id) setErr(`디오에게 전하지 못했습니다 (${r.status}). ${j.error ?? (r.status === 504 ? "시간이 너무 오래 걸렸습니다." : t.slice(0, 100))}`);
      else setJob(j as typeof job);
    } catch { setErr("디오에게 전하지 못했습니다. 인터넷 연결을 확인해 주세요."); }
    setSending(false);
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
              {!!d.facts?.length && (
                <ul className="facts">
                  {d.facts.map((f, k) => (
                    <li key={k}>{f.text} <span className="src">— {f.source}{f.date ? ", " + f.date : ""}{f.url && /^https:\/\//.test(f.url) ? <> · <a href={f.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>원문</a></> : null}</span></li>
                  ))}
                </ul>
              )}
            </button>
          ))}
        </div>
      )}
      <div className="card" style={{ display: "flex", gap: 8 }}>
        <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="고칠 점을 말해 주세요" />
        <button className="btn primary" style={{ width: 90 }} disabled={busy || !text.trim()} onClick={() => send({ text })}>보내기</button>
      </div>
      {busy && <p className="note working">⏳ 디오가 {job.working ?? "작업"}입니다. 끝나면 이 화면에 저절로 나타나요. 그동안 결과 확인·방송국 화면을 보셔도 됩니다.</p>}
      {err && <p className="note" style={{ color: "#C0392B" }}>{err}</p>}
      {!!job.directions?.length && job.chosen == null && !busy && <p className="note">방향을 고르기 전에 의견을 보내면, 디오가 의견을 반영해 방향 3안을 다시 냅니다.</p>}
      {job.outputs && <Link className="btn gold" href="/result">결과 확인하기 →</Link>}
    </>
  );
}
function Empty() {
  return <><h1>디오와 대화하기</h1><p className="sub">아직 맡긴 작업이 없습니다.</p><Link className="btn primary" href="/">자료 넣으러 가기</Link></>;
}
