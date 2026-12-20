"use client";
import { useCallback, useEffect, useState } from "react";
import type { Job } from "./types";
const STALE_MS = 320_000;
export function jobWorking(job: Job | null) {
  return !!job?.working && Date.now() - (job.workStarted ?? 0) < STALE_MS;
}
// 지금 작업을 불러오고, 디오가 작업 중이면 3초마다 다시 확인한다.
export function useJob() {
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    const q = new URLSearchParams(location.search).get("job");
    if (q) localStorage.setItem("currentJob", q);
    const id = localStorage.getItem("currentJob");
    if (!id) { setLoading(false); return; }
    try { const r = await fetch(`/api/jobs/${id}`, { cache: "no-store" }); setJob(r.ok ? await r.json() : null); } catch { /* 다음에 다시 */ }
    setLoading(false);
  }, []);
  useEffect(() => { reload(); }, [reload]);
  const working = jobWorking(job);
  useEffect(() => {
    if (!working) return;
    const t = setInterval(reload, 3000);
    return () => clearInterval(t);
  }, [working, reload]);
  return { job, setJob, loading, reload, working };
}
