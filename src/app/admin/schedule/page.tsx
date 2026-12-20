"use client";
import Crud from "@/components/Crud";
import { useJobs, titleOf } from "@/lib/useJobs";
export default function P() {
  const { jobs } = useJobs();
  const ok = jobs.filter((j) => ["승인 완료", "예약 확인", "발행 확인"].includes(j.status));
  const name = (id: unknown) => { const j = jobs.find((x) => x.id === id); return j ? titleOf(j) : String(id); };
  return (<><h1>09 편성표 및 예약 발행</h1>
    <p className="note">승인 완료된 결과물만 예약할 수 있고, 같은 결과물을 같은 채널에 두 번 예약할 수 없습니다. 자동 게시는 플랫폼 심사 뒤에 켭니다(틱톡은 심사 전 나만 보기, 유튜브는 비공개). 그전까지는 예약 시간에 알림만 보냅니다.</p>
    {ok.length === 0 && <p style={{ color: "var(--red)" }}>승인 완료된 결과물이 없습니다. 작가 화면에서 먼저 승인해 주세요.</p>}
    <Crud key={ok.length} col="schedule" addLabel="예약" columns={["job", "channel", "at", "state"]} defaults={{ state: "예약" }} fields={[
      { key: "jobId", label: "결과물", type: "select", options: ok.map((j) => j.id), labels: Object.fromEntries(ok.map((j) => [j.id, titleOf(j)])) },
      { key: "channel", label: "채널", type: "select", options: ["인스타그램", "틱톡", "유튜브", "카카오톡 오픈채팅", "블로그"] },
      { key: "at", label: "예약 시각", type: "datetime-local" }]}
      render={{ job: (r) => name(r.jobId), at: (r) => String(r.at || "").replace("T", " ") }}
      filter={() => true}
      actions={(r, api) => <>{String(r.state) !== "취소" && <button className="sbtn r" onClick={() => api.patch(r.id, { state: "취소", canceledAt: Date.now() })}>취소</button>}</>} />
    </>);
}
