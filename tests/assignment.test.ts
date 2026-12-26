import { describe, expect, it } from "vitest";
import { assignRequests } from "../lib/assignment";
import type { Agent, RequestItem } from "../lib/types";

const agent = (id:string, skills:Agent["skills"], capacity:number):Agent => ({id,name:id,skills,capacity});
const req = (id:string, skill:RequestItem["skill"], effortPoints:number, priority:1|2|3=1):RequestItem => ({
  id,title:id,priority,createdAt:"2026-01-01T00:00:00.000Z",skill,effortPoints,
  assignedAgentId:null,unassignedReason:null
});

describe("assignment rules", () => {
  it("records no_matching_skill when no agent has the skill", () => {
    const out=assignRequests([agent("A1",["api"],3)],[req("R1","security",1)]);
    expect(out.requests[0].unassignedReason).toBe("no_matching_skill");
  });
  it("records no_capacity when skill exists but capacity is insufficient", () => {
    const out=assignRequests([agent("A1",["api"],2)],[req("R1","api",3)]);
    expect(out.requests[0].unassignedReason).toBe("no_capacity");
  });
  it("chooses the agent with most remaining capacity after assignment", () => {
    const out=assignRequests([agent("A1",["api"],4),agent("A2",["api"],5)],[req("R1","api",2)]);
    expect(out.requests[0].assignedAgentId).toBe("A2");
  });
  it("breaks equal remaining-capacity ties by lowest agent ID", () => {
    const out=assignRequests([agent("A2",["api"],5),agent("A1",["api"],5)],[req("R1","api",2)]);
    expect(out.requests[0].assignedAgentId).toBe("A1");
  });
  it("does not alter existing assignments and rerunning is idempotent", () => {
    const agents=[agent("A1",["api"],3)];
    const first=assignRequests(agents,[req("R1","api",2)]);
    const second=assignRequests(agents,first.requests);
    expect(first.requests).toEqual(second.requests);
    expect(second.summary.assignedCount).toBe(0);
  });
  it("sorts pending work by priority, creation time, then ID", () => {
    const out=assignRequests([agent("A1",["api"],5)],[
      {...req("R2","api",1,2),createdAt:"2026-01-01T00:00:00Z"},
      {...req("R3","api",1,1),createdAt:"2026-01-01T00:01:00Z"},
      {...req("R1","api",1,1),createdAt:"2026-01-01T00:00:00Z"}
    ]);
    expect(out.requests.find(r=>r.id==="R1")?.assignedAgentId).toBe("A1");
    expect(out.requests.find(r=>r.id==="R3")?.assignedAgentId).toBe("A1");
  });
});