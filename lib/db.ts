import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import type { Agent, RequestItem, QueueData } from "./types";

const dataDir = path.join(process.cwd(), "data");
fs.mkdirSync(dataDir, { recursive: true });
const db = new Database(path.join(dataDir, "quickops.sqlite"));
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS agents (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, skills TEXT NOT NULL, capacity INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS requests (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, priority INTEGER NOT NULL, createdAt TEXT NOT NULL,
    skill TEXT NOT NULL, effortPoints INTEGER NOT NULL, assignedAgentId TEXT,
    unassignedReason TEXT
  );
`);

const seed = JSON.parse(fs.readFileSync(path.join(process.cwd(), "seed.json"), "utf8")) as QueueData;
const agentCount = (db.prepare("SELECT COUNT(*) AS n FROM agents").get() as {n:number}).n;
if (agentCount === 0) {
  const insert = db.prepare("INSERT INTO agents (id,name,skills,capacity) VALUES (?,?,?,?)");
  const tx = db.transaction(() => seed.agents.forEach(a =>
    insert.run(a.id, a.name, JSON.stringify(a.skills), a.capacity)));
  tx();
}
const requestCount = (db.prepare("SELECT COUNT(*) AS n FROM requests").get() as {n:number}).n;
if (requestCount === 0) {
  const insert = db.prepare(`INSERT INTO requests
    (id,title,priority,createdAt,skill,effortPoints,assignedAgentId,unassignedReason)
    VALUES (?,?,?,?,?,?,NULL,NULL)`);
  const tx = db.transaction(() => seed.requests.forEach(r =>
    insert.run(r.id,r.title,r.priority,r.createdAt,r.skill,r.effortPoints)));
  tx();
}

export function getQueue(): QueueData {
  const agents = db.prepare("SELECT * FROM agents ORDER BY id").all().map((r: any) => ({
    ...r, skills: JSON.parse(r.skills)
  })) as Agent[];
  const requests = db.prepare("SELECT * FROM requests ORDER BY createdAt,id").all() as RequestItem[];
  return { agents, requests };
}
export function insertRequest(r: RequestItem): void {
  db.prepare(`INSERT INTO requests
    (id,title,priority,createdAt,skill,effortPoints,assignedAgentId,unassignedReason)
    VALUES (?,?,?,?,?,?,NULL,NULL)`).run(r.id,r.title,r.priority,r.createdAt,r.skill,r.effortPoints);
}
export function persistAssignments(requests: RequestItem[]): void {
  const update = db.prepare("UPDATE requests SET assignedAgentId=?, unassignedReason=? WHERE id=? AND assignedAgentId IS NULL");
  const tx = db.transaction(() => requests.forEach(r => {
    if (!r.assignedAgentId) update.run(null, r.unassignedReason, r.id);
    else update.run(r.assignedAgentId, null, r.id);
  }));
  tx();
}