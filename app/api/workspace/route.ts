import { NextResponse } from "next/server";
import { getWorkspace } from "@/data/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getWorkspace(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Could not load research workspace:", error);
    return NextResponse.json(
      { error: "The local research library could not be reached. Check MongoDB and try again." },
      { status: 503 },
    );
  }
}
