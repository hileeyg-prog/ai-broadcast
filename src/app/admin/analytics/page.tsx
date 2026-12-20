"use client";
import Crud, { useRows } from "@/components/Crud";
const week = (d: string) => { const t = new Date(d); const day = (t.getDay() + 6) % 7; t.setDate(t.getDate() - day); return t.toISOString().slice(0, 10); };
export default function P() {
  const m = useRows("metrics");
  const by: Record<string, Record<string, number>> = {};
  m.rows.forEach((r) => { const w = week(String(r.date || new Date(r.createdAt).toISOString())); by[w] ??= { reach: 0, views: 0, saves: 0, shares: 0, n: 0 };
    (["reach", "views", "saves", "shares"] as const).forEach((k) => (by[w][k] += Number(r[k] || 0))); by[w].n++; });
  const weeks = Object.keys(by).sort().reverse();
  return (<><h1>11 성과 분석 센터</h1><p className="note">플랫폼 연결 전에는 앱에 보이는 숫자를 직접 적습니다. 연결 뒤에는 자동으로 들어옵니다.</p>
    <table className="t" style={{ marginBottom: 14 }}><thead><tr><th>주(월요일)</th><th>게시물</th><th>도달</th><th>시청</th><th>저장</th><th>공유</th><th>지난주 대비 도달</th></tr></thead><tbody>
      {weeks.map((w, i) => { const p = by[weeks[i + 1]]; const d = p ? Math.round(((by[w].reach - p.reach) / Math.max(1, p.reach)) * 100) : null;
        return <tr key={w}><td>{w}</td><td>{by[w].n}</td><td>{by[w].reach.toLocaleString()}</td><td>{by[w].views.toLocaleString()}</td><td>{by[w].saves}</td><td>{by[w].shares}</td><td>{d === null ? "-" : `${d > 0 ? "▲" : d < 0 ? "▼" : ""}${Math.abs(d)}%`}</td></tr>; })}
      {weeks.length === 0 && <tr><td colSpan={7} className="note">아직 기록이 없습니다.</td></tr>}</tbody></table>
    <Crud col="metrics" addLabel="성과 기록" columns={["date", "channel", "title", "reach", "views", "saves", "shares"]} fields={[
      { key: "date", label: "날짜", type: "date" }, { key: "channel", label: "채널", type: "select", options: ["인스타그램", "틱톡", "유튜브", "카카오톡", "블로그"] },
      { key: "title", label: "게시물" }, { key: "reach", label: "도달", type: "number" }, { key: "views", label: "시청", type: "number" },
      { key: "saves", label: "저장", type: "number" }, { key: "shares", label: "공유", type: "number" }]} /></>);
}
