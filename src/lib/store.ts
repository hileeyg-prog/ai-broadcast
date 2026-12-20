// 공용 저장소(1단계: 서버 파일). Supabase 연결 후 같은 함수로 테이블에 읽고 쓴다.
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";

export const COLLECTIONS = {
  sources:   "원본 콘텐츠",       // 02
  claims:    "주장 검증",         // 03
  drafts:    "글쓰기 결과",       // 04
  consents:  "음성 동의",         // 07
  schedule:  "편성표",            // 09
  channels:  "채널",              // 10
  metrics:   "성과",              // 11
  series:    "시리즈",            // 12
  episodes:  "회차",              // 12
  community: "독자 질문",         // 14
  rules:     "지속 규칙",         // 15
  alerts:    "경보",              // 15
  costs:     "비용",              // 15
  settings:  "환경 설정",         // 16
} as const;
export type Col = keyof typeof COLLECTIONS;
export const isCol = (c: string): c is Col => c in COLLECTIONS;
export type Row = { id: string; createdAt: number; updatedAt: number; [k: string]: unknown };

const DIR = path.join(process.cwd(), ".data", "store");
const file = (c: Col) => path.join(DIR, c + ".json");

export async function all(c: Col): Promise<Row[]> {
  try { return JSON.parse(await fs.readFile(file(c), "utf8")); } catch { return []; }
}
async function write(c: Col, rows: Row[]) {
  await fs.mkdir(DIR, { recursive: true });
  const tmp = file(c) + ".tmp"; await fs.writeFile(tmp, JSON.stringify(rows, null, 1)); await fs.rename(tmp, file(c));
}
export async function insert(c: Col, data: Record<string, unknown>): Promise<Row> {
  const rows = await all(c); const now = Date.now();
  const row: Row = { ...data, id: crypto.randomUUID(), createdAt: now, updatedAt: now };
  rows.push(row); await write(c, rows); return row;
}
export async function update(c: Col, id: string, patch: Record<string, unknown>): Promise<Row | null> {
  const rows = await all(c); const i = rows.findIndex((r) => r.id === id); if (i < 0) return null;
  rows[i] = { ...rows[i], ...patch, id, createdAt: rows[i].createdAt, updatedAt: Date.now() }; await write(c, rows); return rows[i];
}
export async function remove(c: Col, id: string) { await write(c, (await all(c)).filter((r) => r.id !== id)); }
export const hash = (s: string) => crypto.createHash("sha256").update(s.replace(/\s+/g, " ").trim()).digest("hex").slice(0, 16);

// 설정은 키-값 한 줄로
export async function getSettings(): Promise<Record<string, string>> {
  const rows = await all("settings"); return Object.fromEntries(rows.map((r) => [r.key as string, r.value as string]));
}
export async function setSetting(key: string, value: string) {
  const rows = await all("settings"); const r = rows.find((x) => x.key === key);
  if (r) await update("settings", r.id, { value }); else await insert("settings", { key, value });
}
