"use client";
import { useState } from "react";
import Crud from "@/components/Crud";
export default function P() {
  const [out, setOut] = useState(""); const [busy, setBusy] = useState(false);
  async function up(f: File | undefined) {
    if (!f) return; setBusy(true); setOut("");
    const fd = new FormData(); fd.append("audio", f);
    const r = await fetch("/api/admin/transcribe", { method: "POST", body: fd }); const j = await r.json();
    setOut(j.text ?? "⚠️ " + j.error); setBusy(false);
  }
  return (<><h1>07 AI 음성 스튜디오</h1>
    <p className="note">한 영상 안에서 핵심 문장은 작가 육성, 연결 문장은 AI 음성(작가 목소리 복제)으로 섞습니다. AI가 섞이면 &ldquo;AI 음성 포함&rdquo;을 자동 표기합니다.</p>
    <div className="form"><label className="wide">녹음 파일 받아쓰기 (문장별 시간 표시 → 육성 자르기에 사용)
      <input type="file" accept="audio/*,video/*" onChange={(e) => up(e.target.files?.[0])} /></label>
      {busy && <p className="wide note">받아쓰는 중… 3분 녹음에 1~2분 걸립니다.</p>}
      {out && <pre className="wide copy" style={{ background: "var(--ivory)", padding: 12, borderRadius: 8, maxHeight: 400, overflow: "auto" }}>{out}</pre>}</div>
    <h2 style={{ fontSize: 18 }}>목소리 사용 동의와 범위</h2>
    <Crud col="consents" addLabel="동의 기록" columns={["person", "scope", "recording", "label"]} fields={[
      { key: "person", label: "목소리 주인" }, { key: "scope", label: "사용 범위", type: "select", options: ["쇼츠·틱톡 내레이션", "유튜브 본편 일부", "강의 보조", "모든 방송국 결과물"] },
      { key: "recording", label: "동의 녹음 파일 이름" }, { key: "label", label: "표기", type: "select", options: ["AI 음성 포함 표기", "표기 없음(육성만)"] }]}
      actions={(r, api) => r.revokedAt ? <span className="note">철회됨</span> : <button className="sbtn r" onClick={() => api.patch(r.id, { revokedAt: Date.now() })}>동의 철회</button>} /></>);
}
