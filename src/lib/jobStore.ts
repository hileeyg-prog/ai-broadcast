// 1단계: 서버 파일 저장. Supabase 연결 후 같은 함수 이름으로 교체한다.
import { promises as fs } from "fs";
import path from "path";
import type { Job } from "./types";
import { db } from "./db";
const DIR = path.join(process.cwd(), ".data", "jobs");
export async function saveJob(j: Job) {
  const d = db();
  if (d) { const { error } = await d.from("jobs").upsert({ id: j.id, status: j.status, data: j, created_at: new Date(j.createdAt).toISOString(), updated_at: new Date().toISOString() }); if (error) throw error; return; }
  await fs.mkdir(DIR, { recursive: true });
  await fs.writeFile(path.join(DIR, j.id + ".json"), JSON.stringify(j, null, 1));
}
export async function getJob(id: string): Promise<Job | null> {
  if (!/^[a-z0-9-]+$/i.test(id)) return null;
  const d = db();
  if (d) { const { data } = await d.from("jobs").select("data").eq("id", id).maybeSingle(); return (data?.data as Job) ?? null; }
  try { return JSON.parse(await fs.readFile(path.join(DIR, id + ".json"), "utf8")); } catch { return null; }
}
export async function listJobs(): Promise<Job[]> {
  const d = db();
  if (d) { const { data } = await d.from("jobs").select("data").order("created_at", { ascending: false }).limit(500); return (data ?? []).map((r) => r.data as Job); }
  try {
    const fsx = await fs.readdir(DIR);
    const js = await Promise.all(fsx.filter((f) => f.endsWith(".json")).map((f) => fs.readFile(path.join(DIR, f), "utf8").then(JSON.parse)));
    return (js as Job[]).sort((a, b) => b.createdAt - a.createdAt);
  } catch { return []; }
}
// 작가가 방송국 '지난 작업'에서 지운다. 만화 그림 파일도 함께 지운다.
export async function deleteJob(id: string) {
  if (!/^[a-z0-9-]+$/i.test(id)) return;
  const d = db();
  if (d) {
    const { error } = await d.from("jobs").delete().eq("id", id); if (error) throw error;
    await d.storage.from("comics").remove([id]).catch(() => null);
    return;
  }
  await fs.rm(path.join(DIR, id + ".json"), { force: true });
}
