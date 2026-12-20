import { NextResponse } from "next/server";
import { setSetting, insert } from "@/lib/store";
// 발행 일시 정지: 켜면 예약 발행 작업자가 어떤 것도 내보내지 않는다
export async function POST(req: Request) {
  const { paused, reason } = (await req.json()) as { paused: boolean; reason?: string };
  await setSetting("publishing_paused", String(!!paused));
  await insert("alerts", { level: paused ? "경고" : "안내", message: paused ? `발행 일시 정지${reason ? ": " + reason : ""}` : "발행 재개", resolved: !paused });
  return NextResponse.json({ paused: !!paused });
}
