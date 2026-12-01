import { NextResponse } from "next/server";
import { listRepositories } from "@/lib/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const result = await listRepositories(new URL(request.url).searchParams);
    return NextResponse.json(result, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch (error) {
    console.error("Could not list repositories", error);
    return NextResponse.json({ error: "Could not load repositories" }, { status: 500 });
  }
}
