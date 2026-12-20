"use client";
import { useState } from "react";
export default function DioBox({ modes, placeholder = "자료나 글을 붙여 넣으세요", onDone }: { modes: string[]; placeholder?: string; onDone?: () => void }) {
  const [mode, setMode] = useState(modes[0]); const [text, setText] = useState(""); const [out, setOut] = useState(""); const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true); setOut("");
    const r = await fetch("/api/admin/dio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode, text }) });
    const j = await r.json(); setOut(j.out ?? "⚠️ " + j.error); setBusy(false); onDone?.();
  }
  return (
    <div className="form">
      <label>작업<select value={mode} onChange={(e) => setMode(e.target.value)}>{modes.map((m) => <option key={m}>{m}</option>)}</select></label>
      <label className="wide">입력<textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} /></label>
      <div className="wide"><button className="sbtn p" disabled={busy || !text.trim()} onClick={go}>{busy ? "디오가 쓰는 중…" : "디오에게 맡기기"}</button></div>
      {out && <pre className="wide copy" style={{ background: "var(--ivory)", padding: 12, borderRadius: 8 }}>{out}</pre>}
    </div>
  );
}
