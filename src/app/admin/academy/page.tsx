"use client";
import { useState } from "react";
import Crud, { useRows } from "@/components/Crud";
export default function P() {
  const s = useRows("series"); const e = useRows("episodes");
  const [kw, setKw] = useState("");
  const overlap = kw.trim() ? e.rows.filter((r) => kw.split(/[,\s]+/).filter(Boolean).some((k) => String(r.keywords || "").includes(k) || String(r.topic || "").includes(k))) : [];
  const sname = (id: unknown) => String(s.rows.find((x) => x.id === id)?.name ?? "");
  return (<><h1>12 크립토 아카데미</h1>
    <div className="kpis">{s.rows.map((x) => { const done = e.rows.filter((r) => r.seriesId === x.id && r.state === "발행").length;
      return <div className="kpi" key={x.id}><span className="note">{String(x.name)}</span><b>{done}/{String(x.total)}</b><div className="bar"><i style={{ width: `${(done / Number(x.total)) * 100}%` }} /></div></div>; })}</div>
    {s.rows.length === 0 && <p className="note">01 대시보드에서 &lsquo;기본 시리즈·채널·설정 넣기&rsquo;를 먼저 눌러 주세요.</p>}
    <div className="form"><label className="wide">새 회차 겹침 확인 (주제 키워드)
      <input value={kw} onChange={(x) => setKw(x.target.value)} placeholder="예) 반감기, 채굴 난이도" /></label>
      {kw && <div className="wide">{overlap.length ? overlap.map((r) => <div key={r.id}>⚠️ 이미 다룸: {sname(r.seriesId)} {String(r.no)}회 · {String(r.topic)}</div>) : <span className="note">겹치는 회차가 없습니다.</span>}</div>}</div>
    <Crud key={s.rows.length} col="episodes" addLabel="회차 추가" columns={["series", "no", "part", "topic", "keywords", "state", "inBook"]} defaults={{ inBook: "아니오" }} fields={[
      { key: "seriesId", label: "시리즈", type: "select", options: s.rows.map((x) => x.id), labels: Object.fromEntries(s.rows.map((x) => [x.id, String(x.name)])) },
      { key: "no", label: "회차", type: "number" }, { key: "part", label: "부·장" }, { key: "topic", label: "주제", wide: true },
      { key: "keywords", label: "키워드(쉼표)" }, { key: "state", label: "상태", type: "select", options: ["기획", "제작", "발행"] }]}
      render={{ series: (r) => sname(r.seriesId) }}
      actions={(r, api) => <>
        <select value={String(r.state)} onChange={(x) => api.patch(r.id, { state: x.target.value })}>{["기획", "제작", "발행"].map((v) => <option key={v}>{v}</option>)}</select>{" "}
        <button className="sbtn" onClick={() => api.patch(r.id, { inBook: r.inBook === "예" ? "아니오" : "예" })}>단행본 {r.inBook === "예" ? "빼기" : "넣기"}</button></>} /></>);
}
