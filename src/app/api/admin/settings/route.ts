import { NextResponse } from "next/server";
import { getSettings, setSetting } from "@/lib/store";
const KEYS = ["brand", "publisher", "editor", "disclosure", "style", "budget_cap", "budget_alert", "retention_days"];
export async function GET() { return NextResponse.json(await getSettings()); }
export async function POST(req: Request) {
  const b = (await req.json()) as Record<string, string>;
  for (const k of KEYS) if (typeof b[k] === "string") await setSetting(k, b[k].slice(0, 10000));
  return NextResponse.json(await getSettings());
}
