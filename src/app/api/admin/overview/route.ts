import { NextResponse } from "next/server";
import { listJobs } from "@/lib/jobStore";
import { all, getSettings } from "@/lib/store";
import { dioConnected } from "@/lib/dio";
export async function GET() {
  const [jobs, sched, alerts, costs, series, eps, st] = await Promise.all([listJobs(), all("schedule"), all("alerts"), all("costs"), all("series"), all("episodes"), getSettings()]);
  const byStatus: Record<string, number> = {}; jobs.forEach((j) => (byStatus[j.status] = (byStatus[j.status] || 0) + 1));
  const now = new Date(); const m = now.getMonth(), y = now.getFullYear();
  const monthWon = costs.filter((c) => { const d = new Date(c.createdAt); return d.getMonth() === m && d.getFullYear() === y; }).reduce((a, c) => a + Number(c.won || 0), 0);
  const today = now.toISOString().slice(0, 10);
  return NextResponse.json({
    byStatus, total: jobs.length, monthWon, cap: Number(st.budget_cap || 250000), alertAt: Number(st.budget_alert || 200000),
    paused: st.publishing_paused === "true", dio: dioConnected(),
    waiting: jobs.filter((j) => j.status === "승인 대기").map((j) => ({ id: j.id, title: j.directions?.[j.chosen ?? 0]?.title || j.memo.slice(0, 30), why: "작가 승인 필요" })),
    stuck: jobs.filter((j) => j.status === "접수" && !j.directions).map((j) => ({ id: j.id, title: j.memo.slice(0, 30), why: dioConnected() ? "디오 응답 실패 · 재처리 필요" : "디오 연결 전" })),
    today: sched.filter((s) => String(s.at || "").startsWith(today) && s.state !== "취소"),
    alerts: alerts.filter((a) => !a.resolved),
    series: series.map((s) => ({ id: s.id, name: s.name, total: Number(s.total), done: eps.filter((e) => e.seriesId === s.id && e.state === "발행").length, inProgress: eps.filter((e) => e.seriesId === s.id && e.state !== "발행").length })),
  });
}
