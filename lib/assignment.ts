import type { Agent, RequestItem, AssignmentSummary, UnassignedReason } from "./types";

/** Pure deterministic allocator. Existing assignments are immutable. */
export function assignRequests(
  agents: Agent[],
  requests: RequestItem[]
): { requests: RequestItem[]; summary: AssignmentSummary } {
  const remaining = new Map(agents.map(a => [a.id, a.capacity]));
  for (const request of requests) {
    if (request.assignedAgentId) {
      const used = agents.find(a => a.id === request.assignedAgentId);
      if (used) remaining.set(used.id, (remaining.get(used.id) ?? 0) - request.effortPoints);
    }
  }

  const updated = requests.map(r => ({ ...r }));
  const pending = updated.filter(r => !r.assignedAgentId).sort((a, b) =>
    a.priority - b.priority ||
    a.createdAt.localeCompare(b.createdAt) ||
    a.id.localeCompare(b.id)
  );
  let assignedCount = 0;
  const reasons: Record<UnassignedReason, string[]> = {
    no_matching_skill: [], no_capacity: []
  };

  for (const request of pending) {
    const skilled = agents.filter(a => a.skills.includes(request.skill));
    if (skilled.length === 0) {
      request.unassignedReason = "no_matching_skill";
      reasons.no_matching_skill.push(request.id);
      continue;
    }
    const eligible = skilled.filter(a => (remaining.get(a.id) ?? 0) >= request.effortPoints)
      .sort((a, b) =>
        ((remaining.get(b.id) ?? 0) - request.effortPoints) -
        ((remaining.get(a.id) ?? 0) - request.effortPoints) ||
        a.id.localeCompare(b.id)
      );
    if (eligible.length === 0) {
      request.unassignedReason = "no_capacity";
      reasons.no_capacity.push(request.id);
      continue;
    }
    const chosen = eligible[0];
    request.assignedAgentId = chosen.id;
    request.unassignedReason = null;
    remaining.set(chosen.id, (remaining.get(chosen.id) ?? 0) - request.effortPoints);
    assignedCount++;
  }
  return { requests: updated, summary: {
    assignedCount,
    unassignedIds: pending.filter(r => !r.assignedAgentId).map(r => r.id),
    reasons
  }};
}