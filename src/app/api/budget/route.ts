import { NextResponse } from "next/server";
import { budgetToday, OUTPUT_ESTIMATE_WON } from "@/lib/budget";
export const dynamic = "force-dynamic";
export async function GET() { return NextResponse.json({ ...(await budgetToday()), estimate: OUTPUT_ESTIMATE_WON }); }
