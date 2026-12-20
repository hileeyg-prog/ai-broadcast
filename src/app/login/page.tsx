"use client";
import { useState } from "react";
export default function Login() {
  const [code, setCode] = useState(""); const [err, setErr] = useState("");
  async function go(e: React.FormEvent) {
    e.preventDefault();
    const r = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
    if (r.ok) location.href = "/"; else setErr((await r.json()).error);
  }
  return (<form onSubmit={go} style={{ marginTop: 80 }}>
    <h1>AI 방송국</h1><p className="sub">작가님 전용입니다. 정해 두신 접속 암호를 넣어 주세요.</p>
    <input type="text" inputMode="text" autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} style={{ marginBottom: 12 }} aria-label="접속 암호" />
    {err && <p role="alert" style={{ color: "var(--red)" }}>{err}</p>}
    <button className="btn primary">들어가기</button>
  </form>);
}
