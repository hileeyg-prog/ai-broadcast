"use client";
import Crud from "@/components/Crud";
import DioBox from "@/components/DioBox";
export default function P() {
  return (<><h1>03 AI 리서치 센터</h1><p className="note">시장·AI·정책·논문·전문가 영상의 주장을 뽑아 검증합니다. 확인되지 않은 수치는 결과물에 쓰지 않습니다.</p>
    <DioBox modes={["주장검증"]} placeholder="기사·영상 자막·원고를 붙여 넣으면 사실 주장을 표로 뽑습니다" />
    <h2 style={{ fontSize: 18 }}>검증 기록</h2>
    <Crud col="claims" addLabel="검증 기록 추가" columns={["area", "claim", "verdict", "source_url", "evidence"]} fields={[
      { key: "area", label: "분야", type: "select", options: ["시장", "AI", "정책", "논문", "전문가 영상", "기타"] },
      { key: "claim", label: "주장", wide: true }, { key: "source_url", label: "출처 주소", type: "url" },
      { key: "verdict", label: "판정", type: "select", options: ["확인 필요", "확인", "일부 다름", "반박"] },
      { key: "evidence", label: "근거·대조 값", type: "textarea" }]}
      actions={(r, api) => <select value={String(r.verdict)} onChange={(e) => api.patch(r.id, { verdict: e.target.value, checkedAt: Date.now() })}>{["확인 필요", "확인", "일부 다름", "반박"].map((v) => <option key={v}>{v}</option>)}</select>} /></>);
}
