"use client";
import { useState } from "react";
import Link from "next/link";
import { useJob } from "@/lib/useJob";
import { ComicA, ComicB } from "./ComicQA";
import { comicPrompt } from "@/lib/comicPrompt";

const TABS = ["인스타", "틱톡", "유튜브", "카톡", "만화", "근거"] as const;

export default function Result() {
  const { job, setJob, loading } = useJob();
  const [tab, setTab] = useState<(typeof TABS)[number]>("인스타");
  const [note, setNote] = useState("");
  if (loading) return <p>불러오는 중…</p>;
  if (!job?.outputs) return <><h1>결과 확인하기</h1><p className="sub">아직 만들어진 결과물이 없습니다.</p><Link className="btn primary" href="/talk">디오와 대화하기</Link></>;
  const o = job.outputs;
  const A = `/api/jobs/${job.id}/asset`;
  const copy = async (t: string) => { await navigator.clipboard.writeText(t); setNote("복사했습니다"); setTimeout(() => setNote(""), 1500); };
  const kakaoText = (o.kakao.title && !o.kakao.post.startsWith(o.kakao.title) ? o.kakao.title + "\n\n" : "") + o.kakao.post + (o.kakao.sourceLink && !o.kakao.post.includes(o.kakao.sourceLink) ? `\n\n▶ 원 영상: ${o.kakao.sourceLink}` : "");

  async function uploadComic(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return;
    setNote("그림을 올리는 중…");
    const fd = new FormData(); fd.append("file", f);
    const r = await fetch(`/api/jobs/${job!.id}/comic-image`, { method: "POST", body: fd });
    if (r.ok) { setJob(await r.json()); setNote("그림을 넣었습니다"); } else setNote((await r.json().catch(() => ({}))).error ?? "올리지 못했습니다");
    setTimeout(() => setNote(""), 2500);
  }
  async function approve() {
    const r = await fetch(`/api/jobs/${job!.id}/approve`, { method: "POST" });
    if (r.ok) setJob(await r.json());
  }
  // 카톡 공유 세트: 공유글 + 정리 이미지 + MP4를 휴대폰 공유 기능으로 한 번에
  async function shareKit() {
    const files: File[] = [];
    for (const [url, name, type] of [[`/api/jobs/${job!.id}/asset/summary.png`, "정리이미지.png", "image/png"], [`/api/jobs/${job!.id}/asset/short.mp4`, "쇼츠영상.mp4", "video/mp4"]]) {
      setNote("이미지와 영상을 준비하는 중…");
      const r = await fetch(url).catch(() => null);
      if (r?.ok) files.push(new File([await r.blob()], name, { type }));
    }
    const data: ShareData = { text: kakaoText, ...(files.length ? { files } : {}) };
    if (navigator.canShare?.(data)) await navigator.share(data).catch(() => {});
    else { await copy(kakaoText); setNote("이 기기는 파일 공유를 지원하지 않아 공유글만 복사했습니다"); }
  }

  return (
    <>
      <h1>결과 확인하기</h1>
      <p className="sub"><span className="status">{job.status}</span></p>
      {job.checks && (
        <div className="card">
          <p className="note">디오 검증</p>
          {job.checks.map((c, i) => <div key={i}>{c.ok ? "✅" : "⚠️"} {c.note}</div>)}
        </div>
      )}
      <div className="tabs" role="tablist">{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}</div>

      {tab === "인스타" && <>
        {!!o.instagram.titles?.length && <Block title="후킹 제목 후보 (맨 위가 디오 추천)" text={o.instagram.titles.map((t, i) => `${i + 1}. ${t}`).join("\n")} onCopy={copy} />}
        <div className="strip">{o.instagram.cards.map((_, i) => <img key={i} loading="lazy" src={`${A}/card-${i + 1}.png`} alt={`인스타 카드 ${i + 1}`} />)}</div>
        <a className="note" href={`${A}/card-1.png`} download>카드는 길게 눌러 저장하세요</a>
        <p className="note" style={{ marginTop: 14 }}>🎞 릴스용 움직이는 영상(카드 {o.instagram.cards.length}장, 장당 4초). 처음 열 때 1~2분 걸립니다.</p>
        <video className="vid" controls playsInline preload="none" poster={`${A}/card-1.png`} src={`${A}/reels.mp4`} />
        <Block title="캡션" text={o.instagram.caption} onCopy={copy} />
      </>}
      {tab === "틱톡" && <>
        <div className="card"><span className="note">장면별 목소리 (AI가 섞이면 “AI 음성 포함” 자동 표기)</span>
          {o.tiktok.scenes.map((sc, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 8 }}>
              <span style={{ flex: 1 }}>{i + 1}. {sc.split("\n")[0]}</span>
              <select aria-label={`장면 ${i + 1} 목소리`} value={o.tiktok.voice?.[i] ?? "육성"} style={{ minHeight: 44, font: "inherit" }}
                onChange={async (e) => {
                  const voice = o.tiktok.scenes.map((_, k) => (k === i ? e.target.value : o.tiktok.voice?.[k] ?? "육성"));
                  const r = await fetch(`/api/jobs/${job.id}/voice`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ voice }) });
                  if (r.ok) setJob(await r.json());
                }}>
                <option>육성</option><option>AI</option><option>없음</option>
              </select>
            </div>))}
        </div>
        <p className="note" style={{ marginTop: 14 }}>🎬 움직이는 세로 영상. 처음 열 때 1~2분 걸립니다. 음성은 그림·목소리 AI를 연결하면 들어갑니다.</p>
        <video className="vid" controls playsInline preload="none" poster={`${A}/scene-1.png`} src={`${A}/short.mp4`} />
        {!!o.tiktok.hooks?.length && <Block title="첫 자막 훅 후보 (맨 위가 디오 추천)" text={o.tiktok.hooks.map((t, i) => `${i + 1}. ${t}`).join("\n")} onCopy={copy} />}
        <Block title="대본" text={o.tiktok.script} onCopy={copy} />
        <Block title="게시글" text={o.tiktok.post} onCopy={copy} />
      </>}
      {tab === "유튜브" && <>
        <p className="note">▶️ 가로(16:9) 챕터 요약 영상. 챕터마다 7초이고, 처음 열 때 1~2분 걸립니다. 본편은 작가님 육성을 얹어 쓰시면 됩니다.</p>
        <video className="vid wide" controls playsInline preload="none" poster={`${A}/yt-1.png`} src={`${A}/youtube.mp4`} />
        <div className="strip wide">{o.youtube.outline.slice(0, 9).map((_, i) => <img key={i} loading="lazy" src={`${A}/yt-${i + 1}.png`} alt={`유튜브 챕터 ${i + 1}`} />)}</div>
        <Block title="제목 3안" text={o.youtube.titles.map((t, i) => `${i + 1}. ${t}`).join("\n")} onCopy={copy} />
        <Block title="설명란" text={o.youtube.description} onCopy={copy} />
        <Block title="대본 개요" text={o.youtube.outline.map((t) => "-. " + t).join("\n")} onCopy={copy} />
      </>}
      {tab === "카톡" && <>
        <img className="one" loading="lazy" src={`${A}/summary.png`} alt="카톡 정리 이미지" />
        <Block title="카톡 공유글" text={kakaoText} onCopy={copy} />
        <button className="btn gold" disabled={job.status !== "승인 완료"} onClick={shareKit}>카톡 공유 세트 보내기 (공유글 + 이미지 + MP4)</button>
        {job.status !== "승인 완료" && <p className="note">승인한 뒤에 보낼 수 있습니다.</p>}
      </>}

      {tab === "근거" && <>
        {o.review && <div className="card"><p className="note">편집장 검수 {o.review.score}/10</p>{o.review.notes.map((n, i) => <div key={i}>-. {n}</div>)}</div>}
        <div className="card"><p className="note">취재 근거 {o.sources?.length ?? 0}개 (숫자·인용·기관 발표·보도)</p>
          {(o.sources ?? []).map((f, i) => (
            <div key={i} style={{ marginTop: 10 }}>
              <div>{i + 1}. {f.kind ? <b>[{f.kind}] </b> : null}{f.text}</div>
              <div className="note">{f.source}{f.date ? ` · ${f.date}` : ""}{f.url && /^https?:\/\//.test(f.url) ? <> · <a href={f.url} target="_blank" rel="noreferrer">원문 ↗</a></> : null}</div>
            </div>))}
          {!o.sources?.length && <div className="note">이 작업은 취재 단계 이전에 만들어져 근거 목록이 없습니다.</div>}
        </div>
      </>}

      {tab === "만화" && (o.comic?.steps?.length ? <>
        <div className="draw-box">
          <b>🎨 A면 그림 그리기 (챗GPT·제미나이)</b>
          <ol>
            <li><button className="sbtn" onClick={() => copy(comicPrompt(o.comic!))}>① 그림 프롬프트 복사</button></li>
            <li>② <a href="https://chatgpt.com/" target="_blank" rel="noreferrer">챗GPT</a> 또는 <a href="https://gemini.google.com/app" target="_blank" rel="noreferrer">제미나이</a>에 붙여 넣고 그림을 받아 저장</li>
            <li><label className="sbtn">③ 그린 그림 올리기<input type="file" accept="image/*" hidden onChange={uploadComic} /></label></li>
          </ol>
          <p className="note">{o.comic.image ? "올린 그림이 A면에 들어갔습니다. 다시 올리면 바뀝니다." : "그림을 올리기 전에는 아래처럼 장면 설명(✏️)과 말풍선으로 보여 줍니다."}</p>
        </div>
        <ComicA c={o.comic} img={o.comic.image ? `/api/jobs/${job.id}/${o.comic.image}` : undefined} />
        <ComicB c={o.comic} />
        <Block title="만화 대본(A면)" text={[o.comic.title.replace(/\\n/g, " "), "[첫 장면] " + o.comic.hero.scene, ...o.comic.hero.lines.map((l) => `${l.who}: ${l.text}`), ...o.comic.steps.flatMap((s, i) => [`\n${i + 1}. ${s.title}`, "그림: " + s.scene, ...s.lines.map((l) => `${l.who}: ${l.text}`)]), "\n핵심 포인트: " + o.comic.points.join(" / "), "쉽게 비유하면: " + o.comic.analogy, "한 줄 정리: " + o.comic.oneLine.replace(/\*\*/g, "")].join("\n")} onCopy={copy} />
      </> : o.comic?.panels?.length ? <>
        <div className="comic">
          <div className="comic-mast"><span>유량 문명 신문 · 4컷 연재</span><span>{o.comic.episode}</span></div>
          <h2 className="comic-title">{o.comic.series}</h2>
          {o.comic.panels.slice(0, 4).map((p, i) => (
            <div key={i} className="comic-panel">
              <div className="comic-cap"><b>{i + 1}</b> {p.caption}</div>
              <p className="comic-scene">🎨 {p.scene}</p>
              {p.lines.map((l, k) => <div key={k} className="comic-bubble"><span>{l.who}</span>{l.text}</div>)}
            </div>))}
        </div>
      </> : <p className="note">이 작업에는 만화가 없습니다. 대화에서 “만화도 만들어 줘”라고 하시면 디오가 다시 씁니다.</p>)}

      {note && <p role="status">{note}</p>}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 12 }}>
        <Link className="btn" href="/talk">고쳐 달라고 하기</Link>
        <button className="btn primary" disabled={job.status !== "승인 대기"} onClick={approve}>{job.status === "승인 완료" ? "승인함" : "승인하기"}</button>
      </div>
      <p className="note">승인은 기록만 남깁니다. 자동 게시는 플랫폼 심사 뒤 2단계에서 켭니다.</p>
    </>
  );
}
function Block({ title, text, onCopy }: { title: string; text: string; onCopy: (t: string) => void }) {
  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span className="note">{title}</span>
        <button className="btn" style={{ width: 80, minHeight: 40 }} onClick={() => onCopy(text)}>복사</button>
      </div>
      <pre className="copy">{text}</pre>
    </div>
  );
}
