"use client";
import { useCallback, useEffect, useState } from "react";
import type { Job } from "./types";
export function useJob() {
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    const q = new URLSearchParams(location.search).get("job");
    if (q) localStorage.setItem("currentJob", q);
    const id = localStorage.getItem("currentJob");
    if (!id) { setLoading(false); return; }
    const r = await fetch(`/api/jobs/${id}`); setJob(r.ok ? await r.json() : null); setLoading(false);
  }, []);
  useEffect(() => { reload(); }, [reload]);
  return { job, setJob, loading, reload };
}
