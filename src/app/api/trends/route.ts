import { NextResponse } from "next/server";
import { getTrends, type Media, type Topic, type Region } from "@/lib/trends";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const topic = (u.searchParams.get("topic") === "ai" ? "ai" : "btc") as Topic;
  const m = u.searchParams.get("media");
  const media = (m === "shorts" || m === "youtube" ? m : "news") as Media;
  const region = (u.searchParams.get("region") === "global" ? "global" : "kr") as Region;
  try { return NextResponse.json({ items: await getTrends(topic, media, region) }); }
  catch (e) { return NextResponse.json({ items: [], error: String((e as Error).message ?? e) }, { status: 200 }); }
}
