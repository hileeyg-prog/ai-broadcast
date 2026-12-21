import type { Comic, Line } from "@/lib/types";

const NUM = ["①", "②", "③", "④", "⑤"];
const STEP_BG = ["#EAF4FD", "#EAF4FD", "#EAF4FD", "#EAF4FD", "#EAF4FD"];

// **굵게** 표시를 빨간 강조로 바꾼다
function Em({ t }: { t: string }) {
  return <>{t.split(/\*\*(.+?)\*\*/g).map((s, i) => (i % 2 ? <b key={i} className="qa-em">{s}</b> : <span key={i}>{s}</span>))}</>;
}
function Bubbles({ lines }: { lines: Line[] }) {
  return <div className="qa-bubbles">{lines.map((l, i) => (
    <div key={i} className={"qa-bubble" + (l.who.includes("냥") ? " cat" : "")}><span className="qa-who">{l.who}</span><Em t={l.text} /></div>
  ))}</div>;
}

export function ComicA({ c, img }: { c: Comic; img?: string }) {
  if (img) return <figure className="qa-page qa-img"><img src={img} alt={c.title} /></figure>;
  return (
    <section className="qa-page qa-a">
      <header className="qa-head">
        <div className="qa-tag"><span>{c.series}</span><b>{c.no.split("/")[0]}</b>{c.no.includes("/") && <i>/{c.no.split("/")[1]}</i>}</div>
        <h2 className="qa-title">{c.title.split(/\n|\\n/).map((t, i) => <span key={i}>{t}</span>)}</h2>
      </header>
      <div className="qa-hero"><p className="qa-scene">✏️ {c.hero.scene}</p><Bubbles lines={c.hero.lines} /></div>
      <div className="qa-steps">
        {c.steps.slice(0, 5).map((s, i) => (
          <div key={i} className="qa-step" style={{ background: STEP_BG[i] }}>
            <h3><span>{NUM[i]}</span>{s.title}</h3>
            <p className="qa-scene">✏️ {s.scene}</p>
            {s.diagram && <div className="qa-diagram"><span>모식도</span>{s.diagram}</div>}
            <Bubbles lines={s.lines} />
          </div>
        ))}
      </div>
      <div className="qa-boxes">
        <div className="qa-box"><h4 className="pink">핵심 포인트</h4><ul>{c.points.map((p, i) => <li key={i}>☑ {p}</li>)}</ul></div>
        <div className="qa-box"><h4 className="green">쉽게 비유하면?</h4><p>💡 {c.analogy}</p></div>
        <div className="qa-box"><h4 className="pink">한 줄 정리 📌</h4><p className="qa-one"><Em t={c.oneLine} /></p><small>{c.no} · 교육 목적 · 투자 권유 아님</small></div>
      </div>
    </section>
  );
}

export function ComicB({ c }: { c: Comic }) {
  const b = c.b;
  return (
    <section className="qa-page qa-b">
      <div className="qa-bhead"><span><i>₿</i> {c.series}</span><b>{c.no} · B면</b></div>
      <p className="qa-hand big">내 말로 설명해요</p>
      <h2 className="qa-btitle">{c.title.replace(/\n|\\n/g, " ")}</h2>
      <p className="qa-label pink">핵심 개념 3가지</p>
      <div className="qa-concepts">{b.concepts.map((k, i) => (
        <div key={i}><b><small>{i + 1}</small> {k.name}</b><p>{k.desc}</p><span className="qa-icon">{k.icon}</span></div>
      ))}</div>
      <p className="qa-label green">1분 발표 순서 ⏱</p>
      <div className="qa-card">{b.talk.map((t, i) => (
        <div key={i} className="qa-talk"><span>{t.sec}</span><div><b>{t.title}</b><p>({t.note})</p></div></div>
      ))}</div>
      <p className="qa-label pink">함께 토론하기 💬</p>
      <div className="qa-card"><b className="qa-q">{b.debate.q}</b><p className="qa-sub">참고 답변 · 이유</p><p>{b.debate.answer}</p></div>
      <p className="qa-label green">나의 생각 정리</p>
      <div className="qa-card"><b className="qa-q">{b.reflect.blank.split(/\n|\\n/).map((t, i) => <span key={i}>{t}<br /></span>)}</b>
        <p className="qa-sub">생각의 예 · 다른 표현도 좋아요</p>
        <ol>{b.reflect.examples.map((e, i) => <li key={i}>{e}</li>)}</ol></div>
      <p className="qa-hand small">참고 답변은 길잡이예요. 내 생각과 이유를 덧붙여 보세요.</p>
    </section>
  );
}
