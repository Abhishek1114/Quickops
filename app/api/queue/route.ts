import { NextResponse } from "next/server";
import { getQueue, insertRequest } from "@/lib/db";
import { SKILLS } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try { return NextResponse.json(getQueue()); }
  catch { return NextResponse.json({ error: "Could not load queue" }, { status: 500 }); }
}
export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body))
    return NextResponse.json({ error: "Request body must be an object" }, { status: 400 });
  const b = body as Record<string, unknown>;
  const title = typeof b.title === "string" ? b.title.trim() : "";
  if (title.length < 3 || title.length > 120)
    return NextResponse.json({ error: "Title must contain 3–120 characters" }, { status: 400 });
  if (![1,2,3].includes(b.priority as number))
    return NextResponse.json({ error: "Priority must be 1, 2, or 3" }, { status: 400 });
  if (typeof b.skill !== "string" || !(SKILLS as readonly string[]).includes(b.skill))
    return NextResponse.json({ error: "Skill must be api, ui, data, or security" }, { status: 400 });
  if (!Number.isInteger(b.effortPoints) || (b.effortPoints as number) < 1 || (b.effortPoints as number) > 5)
    return NextResponse.json({ error: "Effort points must be an integer from 1 to 5" }, { status: 400 });

  const item = {
    id: `REQ-${crypto.randomUUID()}`, title, priority: b.priority as 1|2|3,
    createdAt: new Date().toISOString(), skill: b.skill as any,
    effortPoints: b.effortPoints as number, assignedAgentId: null, unassignedReason: null
  };
  try { insertRequest(item); return NextResponse.json(item, { status: 201 }); }
  catch { return NextResponse.json({ error: "Could not create request" }, { status: 500 }); }
}