"use client";
import Crud from "@/components/Crud";
export default function P() {
  return (<><h1>10 채널 통합 관리</h1>
    <p className="note">계정 이름과 연결 상태만 기록합니다. 비밀번호·토큰은 여기에 적지 않습니다. 연결은 각 플랫폼의 공식 로그인 버튼으로만 하고, 토큰은 서버 비밀 저장소에 둡니다.</p>
    <Crud col="channels" addLabel="채널 추가" columns={["name", "account", "state", "note"]} fields={[
      { key: "name", label: "채널" }, { key: "account", label: "계정 이름(@아이디)" },
      { key: "state", label: "상태", type: "select", options: ["연결 전", "심사 중", "연결됨(제한)", "연결됨", "수동 공유", "오류"] },
      { key: "note", label: "메모", wide: true }]}
      actions={(r, api) => <select value={String(r.state)} onChange={(e) => api.patch(r.id, { state: e.target.value, lastTest: Date.now() })}>{["연결 전", "심사 중", "연결됨(제한)", "연결됨", "수동 공유", "오류"].map((v) => <option key={v}>{v}</option>)}</select>} /></>);
}
