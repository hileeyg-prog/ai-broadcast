"use client";
import { useJobs, titleOf } from "@/lib/useJobs";
const tags = (t: string) => (t.match(/#[^\s#]+/g) ?? []).join(" ");
export default function P() {
  const { jobs } = useJobs();
  const copy = (t: string) => navigator.clipboard.writeText(t);
  return (<><h1>08 SNS 콘텐츠 제작</h1><p className="note">채널별 문안·해시태그 미리보기. 문안 수정은 작가 화면의 &lsquo;디오와 대화&rsquo;에서 요청합니다.</p>
    {jobs.filter((j) => j.outputs).map((j) => { const o = j.outputs!;
      const blocks: [string, string][] = [["인스타 캡션", o.instagram.caption], ["틱톡 게시글", o.tiktok.post], ["유튜브 제목", o.youtube.titles.join("\n")], ["유튜브 설명란", o.youtube.description], ["카톡 공유글", o.kakao.post]];
      return (<div className="card" key={j.id}><b>{titleOf(j)}</b> <span className="pill">{j.status}</span>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 10, marginTop: 10 }}>
          {blocks.map(([k, v]) => <div key={k} style={{ border: "1px solid var(--line)", borderRadius: 8, padding: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span className="note">{k} · {v.length}자</span><button className="sbtn" onClick={() => copy(v)}>복사</button></div>
            <pre className="copy" style={{ fontSize: 14 }}>{v}</pre>{tags(v) && <div className="note">해시태그: {tags(v)}</div>}</div>)}
        </div></div>); })}
  </>);
}
