import { listJobs } from "@/lib/jobStore";
import { all, COLLECTIONS, type Col } from "@/lib/store";
export async function GET() {
  const data: Record<string, unknown> = { exportedAt: new Date().toISOString(), jobs: await listJobs() };
  for (const c of Object.keys(COLLECTIONS) as Col[]) data[c] = await all(c);
  return new Response(JSON.stringify(data, null, 1), { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="ai-broadcast-backup-${new Date().toISOString().slice(0, 10)}.json"` } });
}
