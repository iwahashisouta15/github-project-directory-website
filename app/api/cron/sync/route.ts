import { NextResponse } from "next/server";
import { syncRepositories } from "@/lib/sync";

export const runtime = "nodejs";
export const maxDuration = 300;

async function handle(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return NextResponse.json(await syncRepositories());
  } catch (error) {
    console.error("Repository sync failed", error);
    return NextResponse.json({ error: "Repository sync failed" }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
