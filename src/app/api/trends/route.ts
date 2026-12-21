import { NextResponse } from "next/server";
import { getTrends, type Media, type Topic } from "@/lib/trends";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const topic = (u.searchParams.get("topic") === "ai" ? "ai" : "btc") as Topic;
  const m = u.searchParams.get("media");
  const media = (m === "shorts" || m === "youtube" ? m : "news") as Media;
  try { return NextResponse.json({ items: await getTrends(topic, media) }); }
  catch (e) { return NextResponse.json({ items: [], error: String((e as Error).message ?? e) }, { status: 200 }); }
}
