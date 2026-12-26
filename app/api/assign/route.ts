import { NextResponse } from "next/server";
import { getQueue, persistAssignments } from "@/lib/db";
import { assignRequests } from "@/lib/assignment";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const queue = getQueue();
    const result = assignRequests(queue.agents, queue.requests);
    persistAssignments(result.requests);
    // Return persisted state summary; on a rerun assignedCount is zero.
    return NextResponse.json({
      assignedCount: result.summary.assignedCount,
      unassignedIds: result.summary.unassignedIds,
      reasons: result.summary.reasons,
      requests: getQueue().requests
    });
  } catch {
    return NextResponse.json({ error: "Assignment run failed" }, { status: 500 });
  }
}