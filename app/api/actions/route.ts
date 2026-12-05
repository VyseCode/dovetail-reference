import { NextResponse } from "next/server";
import { performAction } from "@/data/service";
import { ActionSchema } from "@/data/validation";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Expected a JSON action." }, { status: 400 });
  }

  const parsed = ActionSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the fields and try again.", details: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const result = await performAction(parsed.data);
    if (!result) {
      return NextResponse.json({ error: "That research record was not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, result: JSON.parse(JSON.stringify(result)) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The action could not be saved.";
    const status = message.includes("same project") || message.includes("Choose") ? 400 : 500;
    console.error("Research action failed:", error);
    return NextResponse.json({ error: message }, { status });
  }
}
