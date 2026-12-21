"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { saveDraft, loadDraft, clearDraft } from "@/lib/draftStore";
import type { InputItem } from "@/lib/types";
import type { TrendItem } from "@/lib/trends";
import TodayTrends from "./TodayTrends";

const uid = () => Math.random().toString(36).slice(2, 10);
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const icon: Record<InputItem["kind"], string> = { text: "📋", voice: "🎙️", photo: "🖼️", link: "🔗", file: "📄" };

export default function Home() {
  const router = useRouter();
  const [memo, setMemo] = useState("");
  const [items, setItems] = useState<InputItem[]>([]);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const [recSec, setRecSec] = useState(0);
  const [linkOpen, setLinkOpen] = useState(false);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const photoRef = useRef<HTMLInputElement>(null), camRef = useRef<HTMLInputElement>(null), fileRef = useRef<HTMLInputElement>(null);
  const loaded = useRef(false);

  useEffect(() => { loadDraft().then((d) => { if (d) { setMemo(d.memo); setItems(d.items); setSavedAt(d.savedAt); } loaded.current = true; }); }, []);
  // 바뀌면 2초 뒤, 그리고 13초마다 임시 저장
  useEffect(() => {
    if (!loaded.current) return;
    const t = setTimeout(() => saveDraft({ memo, items }).then(() => setSavedAt(Date.now())), 2000);
    return () => clearTimeout(t);
  }, [memo, items]);
  useEffect(() => {
    const t = setInterval(() => { if (loaded.current) saveDraft({ memo, items }).then(() => setSavedAt(Date.now())); }, 13000);
    return () => clearInterval(t);
  }, [memo, items]);

  const add = (it: Omit<InputItem, "id" | "createdAt">) => setItems((x) => [...x, { ...it, id: uid(), createdAt: Date.now() }]);

  async function toggleRec() {
    if (rec) { rec.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream); const chunks: Blob[] = []; const t0 = Date.now();
      const tick = setInterval(() => setRecSec((Date.now() - t0) / 1000), 500);
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = () => {
        clearInterval(tick); stream.getTracks().forEach((t) => t.stop());
        const sec = (Date.now() - t0) / 1000;
        add({ kind: "voice", label: `음성 ${fmt(sec)}`, blob: new Blob(chunks, { type: mr.mimeType }), mime: mr.mimeType, durationSec: sec });
        setRec(null); setRecSec(0);
      };
      mr.start(); setRec(mr);
    } catch { setMsg("마이크를 쓸 수 없습니다. 브라우저에서 마이크를 허용해 주세요."); }
  }
  function onFiles(list: FileList | null, kind: "photo" | "file") {
    if (!list) return;
    const fs = Array.from(list);
    if (kind === "photo" && fs.length > 1) add({ kind, label: `사진 ${fs.length}장`, blob: fs[0], mime: fs[0].type });
    fs.forEach((f, i) => { if (!(kind === "photo" && fs.length > 1 && i === 0)) add({ kind, label: kind === "photo" ? "사진" : f.name, blob: f, mime: f.type }); });
  }
  async function paste() {
    try {
      const t = (await navigator.clipboard.readText()).trim();
      if (!t) return setMsg("복사해 둔 글이 없습니다.");
      if (/^https?:\/\/\S+$/.test(t)) add({ kind: "link", label: linkLabel(t), text: t });
      else add({ kind: "text", label: `붙여넣은 글 ${t.length}자`, text: t });
    } catch { setMsg("붙여넣기 권한이 없습니다. 글상자를 길게 눌러 붙여넣어 주세요."); }
  }
  function addLink() {
    const u = link.trim(); if (!/^https?:\/\//.test(u)) return setMsg("https:// 로 시작하는 주소를 넣어 주세요.");
    add({ kind: "link", label: linkLabel(u), text: u }); setLink(""); setLinkOpen(false);
  }
  function pick(it: TrendItem, _kind: string) {
    const kind = /\/shorts\//.test(it.url) ? "쇼츠" : /youtu\.?be/.test(it.url) ? "유튜브" : "기사";
    const extra = memo.trim() ? `\n\n작가 메모: ${memo.trim()}` : "";
    const m = `오늘의 화제(${kind})에서 고른 자료: ${it.title} (${it.source}${it.views != null ? `, 조회수 ${it.views.toLocaleString("ko-KR")}회` : ""})${extra}`;
    send({ memo: m, links: [it.url], notes: [] });
  }
  async function send(direct?: { memo: string; links: string[]; notes: string[] }) {
    if (!direct && !memo.trim() && items.length === 0) return setMsg("글이나 자료를 하나 이상 넣어 주세요.");
    setBusy(true); setMsg("");
    const links = direct?.links ?? items.filter((i) => i.kind === "link").map((i) => i.text!);
    const notes = direct?.notes ?? items.filter((i) => i.kind === "text").map((i) => i.text!)
      .concat(items.filter((i) => ["voice", "photo", "file"].includes(i.kind)).map((i) => `[첨부: ${i.label}]`));
    try {
      const r = await fetch("/api/jobs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ memo: direct?.memo ?? memo, links, notes }) });
      const txt = await r.text();
      let job: { id?: string; error?: string } = {};
      try { job = JSON.parse(txt); } catch { /* 서버가 JSON이 아닌 답을 줌 */ }
      if (!r.ok || !job.id) {
        setMsg(`서버에서 문제가 생겼습니다 (${r.status}). ${job.error ?? txt.slice(0, 120)} 넣은 자료는 그대로 저장되어 있습니다.`);
        setBusy(false); return;
      }
      localStorage.setItem("currentJob", job.id);
      if (!direct) await clearDraft();
      router.push("/talk");
    } catch { setMsg("보내지 못했습니다. 인터넷 연결을 확인해 주세요. 넣은 자료는 그대로 저장되어 있습니다."); }
    setBusy(false);
  }

  return (
    <>
      <p className="note">AI시대 비트코인 · CRYPTO ACADEMY</p>
      <h1>오늘은 무엇을 전할까요?</h1>
      <p className="sub">글, 말, 사진, 링크, 파일을 섞어 넣으세요. 디오가 함께 정리합니다.</p>

      <div className="card">
        <label htmlFor="memo" className="note">글로 쓰기 · 무엇이든 섞어 넣으세요</label>
        <textarea id="memo" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="예) 오늘 본 뉴스에서 '내 돈은 누가 지켜 주나' 이야기를 하고 싶어요." />
        {items.length > 0 && (
          <div className="chips">
            {items.map((i) => (
              <span className="chip" key={i.id}>{icon[i.kind]} {i.label}
                <button aria-label={`${i.label} 빼기`} onClick={() => setItems((x) => x.filter((y) => y.id !== i.id))}>×</button>
              </span>
            ))}
          </div>
        )}
      </div>

      {linkOpen && (
        <div className="card" style={{ display: "flex", gap: 8 }}>
          <input type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://youtu.be/..." autoFocus />
          <button className="btn primary" style={{ width: 90 }} onClick={addLink}>넣기</button>
        </div>
      )}

      <div className="grid3" style={{ marginBottom: 14 }}>
        <button className={"btn" + (rec ? " rec" : "")} onClick={toggleRec}>{rec ? <><i>■</i>{fmt(recSec)}</> : <><i>🎙️</i>말하기</>}</button>
        <button className="btn" onClick={() => photoRef.current?.click()}><i>🖼️</i>사진·앨범</button>
        <button className="btn" onClick={() => camRef.current?.click()}><i>📷</i>바로 찍기</button>
        <button className="btn" onClick={() => setLinkOpen((v) => !v)}><i>🔗</i>링크</button>
        <button className="btn" onClick={() => fileRef.current?.click()}><i>📄</i>파일</button>
        <button className="btn" onClick={paste}><i>📋</i>붙여넣기</button>
      </div>
      <input ref={photoRef} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files, "photo")} />
      <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFiles(e.target.files, "photo")} />
      <input ref={fileRef} type="file" hidden multiple onChange={(e) => onFiles(e.target.files, "file")} />

      {msg && <p role="alert" style={{ color: "var(--red)" }}>{msg}</p>}
      <button className="btn primary" onClick={() => send()} disabled={busy || !!rec}>{busy ? "디오가 읽는 중…" : "디오에게 맡기기 →"}</button>
      <p className="note" style={{ textAlign: "center" }}>
        {savedAt ? `임시 저장 ${new Date(savedAt).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })}` : "자동으로 임시 저장됩니다"} · 승인 전엔 공개되지 않습니다
      </p>
      <TodayTrends onPick={pick} busy={busy} />
    </>
  );
}
function linkLabel(u: string) {
  if (/youtu\.?be/.test(u)) return "유튜브 링크";
  try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return "링크"; }
}
