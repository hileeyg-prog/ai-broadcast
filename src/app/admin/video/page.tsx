"use client";
import { useJobs, titleOf } from "@/lib/useJobs";
export default function P() {
  const { jobs } = useJobs();
  return (<><h1>06 AI 영상 스튜디오</h1><p className="note">쇼츠·릴스용 약 50초(5장면) 세로 영상: 장면표 → 장면 이미지 → MP4. 본편과 AI 영상 생성(3단계)은 같은 장면표를 씁니다.</p>
    {jobs.filter((j) => j.outputs).map((j) => (
      <div className="card" key={j.id} style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        <video controls playsInline preload="none" poster={`/api/jobs/${j.id}/asset/scene-1.png`} src={`/api/jobs/${j.id}/asset/short.mp4`} style={{ width: 200, borderRadius: 8, background: "#000" }} />
        <div style={{ flex: 1, minWidth: 260 }}><b>{titleOf(j)}</b>
          <table className="t" style={{ marginTop: 8 }}><thead><tr><th>장면</th><th>시간</th><th>자막</th><th>목소리</th></tr></thead><tbody>
            {j.outputs!.tiktok.scenes.map((s, i) => <tr key={i}><td>{i + 1}</td><td>{(() => { const n = j.outputs!.tiktok.scenes.length, d = (k: number) => (k === 0 ? 6 : k === n - 1 ? 10 : 11); let a = 0; for (let k = 0; k < i; k++) a += d(k); return `${a}~${a + d(i)}초`; })()}</td><td style={{ whiteSpace: "pre-wrap" }}>{s}</td><td>{j.outputs!.tiktok.voice?.[i] ?? "육성"}</td></tr>)}
          </tbody></table>
          <details style={{ marginTop: 8 }}><summary>대본</summary><pre className="copy">{j.outputs!.tiktok.script}</pre></details>
        </div></div>))}
  </>);
}
