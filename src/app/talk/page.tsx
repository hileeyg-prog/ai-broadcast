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
  const [memoOpen, setMemoOpen] = useState(false);
  const [budget, setBudget] = useState<{ spent: number; cap: number; estimate: number } | null>(null);
  useEffect(() => { fetch("/api/budget").then((r) => (r.ok ? r.json() : null)).then(setBudget).catch(() => {}); }, [job?.chosen, job?.working]);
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
          <p className="note">편집장님, 어느 이야기로 갈까요?{budget ? ` · 고르면 약 ${budget.estimate.toLocaleString("ko-KR")}원 · 오늘 ${budget.spent.toLocaleString("ko-KR")}원 / 한도 ${budget.cap.toLocaleString("ko-KR")}원` : ""}</p>
          {job.directions.map((d, i) => (
            <button key={i} className={"opt dir" + (job.chosen === i ? " on" : "")} disabled={busy} onClick={() => send({ chosen: i })}>
              <span className="dnum">{i + 1}</span>
              <b className="dtitle">{d.title}</b>
              {d.hook && <span className="dhook">{d.hook}</span>}
              <span className="dclaim">{d.claim}</span>
              <span className="note">👤 {d.reader}</span>
              {!!d.facts?.length && (
                <ul className="facts">
                  {d.facts.map((f, k) => (
                    <li key={k}>{f.text} <span className="src">— {f.source}{f.date ? ", " + f.date : ""}{f.url && /^https:\/\//.test(f.url) ? <> · <a href={f.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>원문</a></> : null}</span></li>
                  ))}
                </ul>
              )}
              <span className="dgo">{job.chosen === i ? "✓ 이 방향으로 만드는 중" : "이 방향으로 만들기 →"}</span>
            </button>
          ))}
        </div>
      )}
      {working && <Progress job={job} now={now} />}
      {(!working || memoOpen) && <div className="card" style={{ display: "flex", gap: 8 }}>
        <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder={working ? "다음 단계에 반영할 메모" : job.directions?.length && job.chosen == null ? "셋 다 아니면, 원하는 방향을 적어 주세요" : "고칠 점을 말해 주세요"} />
        <button className="btn primary" style={{ width: 90 }} disabled={sending || !text.trim()} onClick={() => { send({ text }); setMemoOpen(false); }}>보내기</button>
      </div>}
      {working && !memoOpen && <button className="linkbtn" onClick={() => setMemoOpen(true)}>✏️ 메모 추가 (선택)</button>}
      {!!job.analyses?.length && <details className="card"><summary className="note">제미나이가 본 영상 요지 (주제가 맞는지 확인)</summary><div style={{ whiteSpace: "pre-wrap", marginTop: 8 }}>{job.analyses[job.analyses.length - 1].text.slice(0, 1200)}</div></details>}
      {err && <p className="note" style={{ color: "#C0392B" }}>{err}</p>}
      {!!job.directions?.length && job.chosen == null && !busy && <p className="note">마음에 드는 카드를 누르면 바로 만들기 시작합니다. 아래 칸은 셋 다 아닐 때만 쓰시면 되고, 적어 보내면 디오가 방향 3안을 다시 냅니다.</p>}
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
  // 예상 시간: 방향 3안 약 1분 15초(영상이 있으면 약 1분 50초), 결과물 약 5분 30초.
  const writing = !!job.directions?.length && job.chosen != null;
  const expect = writing ? 330_000 : 75_000 + (job.links.some((l) => /youtu/.test(l)) ? 35_000 : 0);
  const pct = Math.min(95, Math.round(((now - start) / expect) * 100));
  const left = expect - (now - start);
  const sec = (ms: number) => { const s = Math.max(0, Math.round(ms / 1000)); return s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`; };
  return (
    <div className="card progress">
      <p className="note">⏳ 디오 작업 중 · 지금까지 {sec(now - start)}{left > 0 ? ` · 약 ${sec(left)} 남음` : " · 거의 다 됐습니다"}</p>
      <div className="gauge" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: pct + "%" }} /></div>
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
