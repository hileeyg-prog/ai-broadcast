"use client";
import { useJobs, titleOf } from "@/lib/useJobs";
export default function P() {
  const { jobs } = useJobs();
  const js = jobs.filter((j) => j.outputs);
  return (<><h1>05 이미지 디자인 스튜디오</h1><p className="note">카드(1080×1350), 카톡 정리 이미지, 틱톡 장면(1080×1920)을 작업별로 확인합니다. 이미지를 누르면 원본 크기로 열립니다.</p>
    {js.length === 0 && <p className="note">결과물이 있는 작업이 없습니다.</p>}
    {js.map((j) => { const A = `/api/jobs/${j.id}/asset`; const n = j.outputs!.instagram.cards.length;
      return (<div className="card" key={j.id}><b>{titleOf(j)}</b> <span className="pill">{j.status}</span>
        <div style={{ display: "flex", gap: 8, overflowX: "auto", marginTop: 10 }}>
          {[`summary.png`, ...Array.from({ length: n }, (_, i) => `card-${i + 1}.png`), ...Array.from({ length: j.outputs!.tiktok.scenes.length }, (_, i) => `scene-${i + 1}.png`)].map((f) =>
            <a key={f} href={`${A}/${f}`} target="_blank" rel="noreferrer"><img loading="lazy" src={`${A}/${f}`} alt={f} style={{ height: 200, borderRadius: 8, border: "1px solid var(--line)" }} /></a>)}
        </div></div>); })}
  </>);
}
