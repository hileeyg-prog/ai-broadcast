import { NextResponse } from "next/server";
import { getJob } from "@/lib/jobStore";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const j = await getJob((await params).id);
  return j ? NextResponse.json(j) : NextResponse.json({ error: "없음" }, { status: 404 });
}
