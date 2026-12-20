"use client";
import Crud from "@/components/Crud";
export default function P() {
  return (<><h1>02 원본 콘텐츠 관리</h1><p className="note">원고·저서·강의·미디어·URL을 넣습니다. 같은 본문은 중복으로 막습니다. 넣은 글은 13 보관소 검색과 디오 집필에 쓰입니다.</p>
    <Crud col="sources" addLabel="원본 넣기" columns={["kind", "title", "url", "visibility", "rights"]} fields={[
      { key: "kind", label: "종류", type: "select", options: ["원고", "저서", "칼럼", "강의", "미디어", "URL"] },
      { key: "title", label: "제목" }, { key: "url", label: "주소(있으면)", type: "url" },
      { key: "visibility", label: "공개 범위", type: "select", options: ["비공개", "디오만 참고", "공개 인용 가능"] },
      { key: "rights", label: "이용 권한", type: "select", options: ["작가 소유", "출판사 협의 필요", "외부 자료(인용만)"] },
      { key: "body", label: "본문 (문단은 빈 줄로 구분)", type: "textarea" }]}
      actions={(r, api) => <button className="sbtn r" onClick={() => confirm("삭제하면 검색에서도 빠집니다. 삭제할까요?") && api.del(r.id)}>삭제</button>} /></>);
}
