"use client";
import { useEffect, useState } from "react";
import type { Job } from "./types";
export function useJobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const reload = () => fetch("/api/jobs").then((r) => r.json()).then((d) => setJobs(d.jobs));
  useEffect(() => { reload(); }, []);
  return { jobs, reload };
}
export const titleOf = (j: Job) => j.directions?.[j.chosen ?? 0]?.title || j.memo.slice(0, 30) || "제목 없음";
