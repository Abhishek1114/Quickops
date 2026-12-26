export const SKILLS = ["api", "ui", "data", "security"] as const;
export type Skill = typeof SKILLS[number];
export type Agent = { id: string; name: string; skills: Skill[]; capacity: number };
export type UnassignedReason = "no_matching_skill" | "no_capacity";
export type RequestItem = {
  id: string; title: string; priority: 1 | 2 | 3; createdAt: string;
  skill: Skill; effortPoints: number; assignedAgentId: string | null;
  unassignedReason: UnassignedReason | null;
};
export type QueueData = { agents: Agent[]; requests: RequestItem[] };
export type AssignmentSummary = {
  assignedCount: number; unassignedIds: string[];
  reasons: Record<UnassignedReason, string[]>;
};