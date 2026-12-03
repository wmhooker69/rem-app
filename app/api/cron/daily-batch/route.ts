import { NextResponse, type NextRequest } from "next/server";
import { runDailyBatch } from "@/lib/batch";

/**
 * Vercel Cron calls this once a day (see vercel.json) and sends
 * "Authorization: Bearer <CRON_SECRET>" so strangers can't trigger it.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const summary = await runDailyBatch();
  return NextResponse.json(summary);
}
