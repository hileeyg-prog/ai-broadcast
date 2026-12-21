"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useJob } from "@/lib/useJob";

export default function Talk() {
  const { job, setJob, loading, working } = useJob();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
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
      <div className="card srcbox">
        <p className="note">이 작업의 자료</p>
        <div>{job.memo.split("\n")[0].replace(/^오늘의 화제\([^)]*\)에서 고른 자료: /, "").slice(0, 140)}</div>
        {job.links.slice(0, 3).map((l) => /^https?:\/\//.test(l) ? <a key={l} className="note" href={l} target="_blank" rel="noreferrer">{l} ↗</a> : null)}
      </div>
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
      {working && <Progress job={job} now={now} />}
      <div className="card" style={{ display: "flex", gap: 8 }}>
        <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder={working ? "기다리는 동안 메모 남기기" : "고칠 점을 말해 주세요"} />
        <button className="btn primary" style={{ width: 90 }} disabled={sending || !text.trim()} onClick={() => send({ text })}>보내기</button>
      </div>
      {working && <p className="note">예: “독자는 50대 직장인”, “한국은행 자료를 꼭 넣어 줘”, “제목은 질문형으로”. 다른 화면으로 가셔도 작업은 계속됩니다.</p>}
      {err && <p className="note" style={{ color: "#C0392B" }}>{err}</p>}
      {!!job.directions?.length && job.chosen == null && !busy && <p className="note">방향을 고르기 전에 의견을 보내면, 디오가 의견을 반영해 방향 3안을 다시 냅니다.</p>}
      {job.outputs && <Link className="btn gold" href="/result">결과 확인하기 →</Link>}
    </>
  );
}
function Empty() {
  return <><h1>디오와 대화하기</h1><p className="sub">아직 맡긴 작업이 없습니다.</p><Link className="btn primary" href="/">자료 넣으러 가기</Link></>;
}

// 디오가 지금 무엇을 하는지: 단계마다 걸린 시간과 중간에 찾은 것을 보여 준다.
function Progress({ job, now }: { job: NonNullable<ReturnType<typeof useJob>["job"]>; now: number }) {
  const steps = job.progress ?? [];
  const start = steps[0]?.at ?? job.workStarted ?? now;
  const sec = (ms: number) => { const s = Math.max(0, Math.round(ms / 1000)); return s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`; };
  return (
    <div className="card progress">
      <p className="note">⏳ 디오 작업 중 · 지금까지 {sec(now - start)}</p>
      {!steps.length && <div className="pstep on">작업을 시작하는 중</div>}
      {steps.map((p, i) => (
        <div key={i} className={"pstep" + (p.done ? " done" : " on")}>
          <div>{p.done ? "✓" : "◐"} {p.label} <span className="note">{sec((p.done ?? now) - p.at)}</span></div>
          {p.detail && <div className="note pdetail">{p.detail}</div>}
        </div>
      ))}
    </div>
  );
}
