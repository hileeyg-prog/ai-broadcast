// 1단계: 서버 파일 저장. Supabase 연결 후 같은 함수 이름으로 교체한다.
import { promises as fs } from "fs";
import path from "path";
import type { Job } from "./types";
const DIR = path.join(process.cwd(), ".data", "jobs");
export async function saveJob(j: Job) {
  await fs.mkdir(DIR, { recursive: true });
  await fs.writeFile(path.join(DIR, j.id + ".json"), JSON.stringify(j, null, 1));
}
export async function getJob(id: string): Promise<Job | null> {
  if (!/^[a-z0-9-]+$/i.test(id)) return null;
  try { return JSON.parse(await fs.readFile(path.join(DIR, id + ".json"), "utf8")); } catch { return null; }
}
export async function listJobs(): Promise<Job[]> {
  try {
    const fsx = await fs.readdir(DIR);
    const js = await Promise.all(fsx.filter((f) => f.endsWith(".json")).map((f) => fs.readFile(path.join(DIR, f), "utf8").then(JSON.parse)));
    return (js as Job[]).sort((a, b) => b.createdAt - a.createdAt);
  } catch { return []; }
}
