"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Agent, RequestItem } from "@/lib/types";

type Queue = { agents: Agent[]; requests: RequestItem[] };
type NavTab = "dashboard" | "queue" | "capacity" | "create";

const emptyForm = { title: "", priority: "2", skill: "api", effortPoints: "1" };

export default function Home() {
  const [queue, setQueue] = useState<Queue>({ agents: [], requests: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [assignmentFilter, setAssignmentFilter] = useState("all");
  const [activeTab, setActiveTab] = useState<NavTab>("dashboard");
  const [showAllRows, setShowAllRows] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/queue", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to load queue");
      setQueue(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load queue");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const agentNames = useMemo(
    () => Object.fromEntries(queue.agents.map((a) => [a.id, a.name])),
    [queue.agents]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return queue.requests.filter((r) => {
      const matchesPriority =
        priorityFilter === "all" || String(r.priority) === priorityFilter;
      const matchesAssignment =
        assignmentFilter === "all" ||
        (assignmentFilter === "assigned" ? !!r.assignedAgentId : !r.assignedAgentId);
      const matchesSearch =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.skill.toLowerCase().includes(q);
      return matchesPriority && matchesAssignment && matchesSearch;
    });
  }, [queue.requests, priorityFilter, assignmentFilter, search]);

  const displayedRequests =
    activeTab === "queue" || showAllRows ? visible : visible.slice(0, 5);

  const totalCount = queue.requests.length;
  const assignedCount = queue.requests.filter((r) => r.assignedAgentId).length;
  const unassignedCount = totalCount - assignedCount;
  const assignedRate = totalCount > 0 ? Math.round((assignedCount / totalCount) * 100) : 0;

  async function createRequest(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          priority: Number(form.priority),
          skill: form.skill,
          effortPoints: Number(form.effortPoints),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create request");
      setForm(emptyForm);
      setMessage(`Created ${data.id}. Run assignment to allocate it.`);
      if (activeTab === "create") setActiveTab("dashboard");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create request");
    } finally {
      setSaving(false);
    }
  }

  async function runAssignment() {
    setRunning(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/assign", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Assignment failed");
      const noSkill = data.reasons.no_matching_skill.length;
      const noCapacity = data.reasons.no_capacity.length;
      setMessage(
        `Run complete: ${data.assignedCount} assigned; ${data.unassignedIds.length} remain unassigned (${noSkill} no matching skill, ${noCapacity} no capacity).`
      );
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Assignment failed");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="app-shell">
      <div className="accent-rail" aria-hidden="true" />

      <aside className="sidebar">
        <div>
          <div className="brand">
            <strong>Quick</strong>
            <span>ops</span>
          </div>

          <nav className="nav-list" aria-label="Primary navigation">
            <button
              type="button"
              className={`nav-item ${activeTab === "dashboard" ? "active" : ""}`}
              onClick={() => setActiveTab("dashboard")}
            >
              <HomeIcon />
              <span>Dashboard</span>
            </button>

          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="help-link">
            <HelpIcon />
            <span>SQLite queue</span>
          </div>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="search-wrap">
            <SearchIcon />
            <input
              type="search"
              className="search-input"
              placeholder="Search for request"
              aria-label="Search for request"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn-primary"
              onClick={runAssignment}
              disabled={running || loading}
            >
              {running ? "Assigning…" : "▶ Run assignment"}
            </button>

            <div className="profile-pill">
              <span className="avatar">QO</span>
              <span>Ops Lead</span>
            </div>
          </div>
        </header>

        <main className="main-content">
          {message && (
            <div className="notice success" role="status">
              {message}
            </div>
          )}
          {error && (
            <div className="notice failure" role="alert">
              {error}
            </div>
          )}

          {activeTab === "dashboard" && (
            <section aria-label="Overview">
              <h1 className="section-title">Overview</h1>
              <div className="overview-grid">
                <div className="kpi-card featured">
                  <span className="kpi-label">Total Requests</span>
                  <div className="kpi-bottom">
                    <strong className="kpi-value">{totalCount}</strong>
                  </div>
                </div>

                <div className="kpi-card mint">
                  <span className="kpi-label">Assigned Requests</span>
                  <div className="kpi-bottom">
                    <strong className="kpi-value">{assignedCount}</strong>
                    <span className="kpi-delta">{assignedRate}% ▲</span>
                  </div>
                </div>

                <div className="kpi-card mint">
                  <span className="kpi-label">Unassigned Queue</span>
                  <div className="kpi-bottom">
                    <strong className="kpi-value">{unassignedCount}</strong>
                  </div>
                </div>

                <div className="kpi-card mint">
                  <span className="kpi-label">Available Agents</span>
                  <div className="kpi-bottom">
                    <strong className="kpi-value">{queue.agents.length}</strong>
                  </div>
                </div>
              </div>
            </section>
          )}

          {(activeTab === "dashboard" || activeTab === "queue" || activeTab === "create") && (
            <div
              className={`dashboard-grid ${activeTab === "queue" ? "single" : ""
                }`}
            >
              {activeTab !== "create" && (
                <section aria-label="Request queue">
                  <div className="section-header">
                    <h2 className="section-title">
                      {activeTab === "dashboard" ? "Recent requests" : "All requests"}
                    </h2>
                    <div className="filters">
                      <select
                        aria-label="Filter by priority"
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value)}
                      >
                        <option value="all">All priorities</option>
                        <option value="1">P1 · High</option>
                        <option value="2">P2 · Medium</option>
                        <option value="3">P3 · Low</option>
                      </select>
                      <select
                        aria-label="Filter by assignment"
                        value={assignmentFilter}
                        onChange={(e) => setAssignmentFilter(e.target.value)}
                      >
                        <option value="all">All statuses</option>
                        <option value="assigned">Assigned</option>
                        <option value="unassigned">Unassigned</option>
                      </select>
                    </div>
                  </div>

                  {loading ? (
                    <div className="empty-state">Loading queue…</div>
                  ) : displayedRequests.length === 0 ? (
                    <div className="empty-state">
                      No requests match these filters.
                    </div>
                  ) : (
                    <>
                      <div className="declaration-list">
                        {displayedRequests.map((r) => {
                          const status = getStatusMeta(r);
                          return (
                            <article className="declaration-row" key={r.id}>
                              <span className={`code-badge p${r.priority}`}>
                                P{r.priority}
                              </span>
                              <div className="row-title" title={r.title}>
                                {r.title}
                              </div>
                              <div className="row-meta">
                                <span>{r.id}</span>
                                <span>{r.skill.toUpperCase()}</span>
                                <span>{r.effortPoints} pts</span>
                              </div>
                              <div
                                className={`row-agent ${r.assignedAgentId ? "" : "muted"
                                  }`}
                              >
                                {r.assignedAgentId
                                  ? agentNames[r.assignedAgentId] || r.assignedAgentId
                                  : "Unassigned"}
                              </div>
                              <span className={`status-pill ${status.tone}`}>
                                {status.label}
                              </span>
                            </article>
                          );
                        })}
                      </div>

                      {activeTab === "dashboard" && visible.length > 5 && (
                        <div className="view-more-wrap">
                          <button
                            type="button"
                            className="view-more-btn"
                            onClick={() => setShowAllRows((prev) => !prev)}
                          >
                            {showAllRows
                              ? "Show less"
                              : `View more (${visible.length - 5} more)`}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </section>
              )}

              {(activeTab === "dashboard" || activeTab === "create") && (
                <aside className="side-stack">
                  <div className="panel-card">
                    <h3>Add request</h3>
                    <p className="panel-sub">
                      New work joins the queue unassigned.
                    </p>
                    <form className="form-card" onSubmit={createRequest}>
                      <label>
                        Request title
                        <input
                          required
                          minLength={3}
                          maxLength={120}
                          value={form.title}
                          onChange={(e) =>
                            setForm({ ...form, title: e.target.value })
                          }
                          placeholder="e.g. Fix checkout error"
                        />
                      </label>
                      <label>
                        Priority
                        <select
                          value={form.priority}
                          onChange={(e) =>
                            setForm({ ...form, priority: e.target.value })
                          }
                        >
                          <option value="1">P1 · High</option>
                          <option value="2">P2 · Medium</option>
                          <option value="3">P3 · Low</option>
                        </select>
                      </label>
                      <label>
                        Required skill
                        <select
                          value={form.skill}
                          onChange={(e) =>
                            setForm({ ...form, skill: e.target.value })
                          }
                        >
                          <option value="api">API</option>
                          <option value="ui">UI</option>
                          <option value="data">Data</option>
                          <option value="security">Security</option>
                        </select>
                      </label>
                      <label>
                        Effort points
                        <select
                          value={form.effortPoints}
                          onChange={(e) =>
                            setForm({ ...form, effortPoints: e.target.value })
                          }
                        >
                          {[1, 2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>
                              {n}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        className="btn-primary btn-full"
                        disabled={saving}
                      >
                        {saving ? "Creating…" : "＋ Add to queue"}
                      </button>
                    </form>
                  </div>
                </aside>
              )}
            </div>
          )}

          {(activeTab === "dashboard" || activeTab === "capacity") && (
            <section className="capacity-section" aria-label="Agent capacity">
              <h2 className="section-title">Agent capacity</h2>
              <div className="agent-grid">
                {queue.agents.map((a) => {
                  const used = queue.requests
                    .filter((r) => r.assignedAgentId === a.id)
                    .reduce((n, r) => n + r.effortPoints, 0);
                  const remaining = Math.max(0, a.capacity - used);
                  const pct = Math.min(100, (used / a.capacity) * 100);
                  return (
                    <div className="agent-card" key={a.id}>
                      <div className="agent-top">
                        <b>{a.name}</b>
                        <span>
                          {remaining}/{a.capacity} pts left
                        </span>
                      </div>
                      <div className="meter">
                        <i style={{ width: `${pct}%` }} />
                      </div>
                      <div className="agent-skills">{a.skills.join(" · ")}</div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <footer className="footer-note">
            <span>QuickOps · Deterministic assignment</span>
            <span>Local SQLite persistence</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

function getStatusMeta(r: RequestItem): {
  label: string;
  tone: "approved" | "review" | "declined";
} {
  if (r.assignedAgentId) {
    return { label: "Assigned", tone: "approved" };
  }
  if (r.unassignedReason === "no_matching_skill") {
    return { label: "No skill", tone: "declined" };
  }
  if (r.unassignedReason === "no_capacity") {
    return { label: "No capacity", tone: "declined" };
  }
  return { label: "In review", tone: "review" };
}

function HomeIcon() {
  return (
    <svg className="nav-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 3.2 3 10.6v1.4h1.5v8h5.5v-5.5h4V20h5.5v-8H21v-1.4L12 3.2Z" />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg className="nav-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M6 3h9l4 4v14H6V3Zm8 1.5V8h3.5L14 4.5ZM8.5 11h8v1.5h-8V11Zm0 3.5h8V16h-8v-1.5Zm0 3.5h5.5v1.5H8.5V18Z" />
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg className="nav-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M11 3v9h9a9 9 0 1 1-9-9Zm2 0a9 9 0 0 1 8 8h-8V3Z" />
    </svg>
  );
}

function PlusBoxIcon() {
  return (
    <svg className="nav-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm6 5v3H8v2h3v3h2v-3h3v-2h-3V8h-2Z" />
    </svg>
  );
}

function HelpIcon() {
  return (
    <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 0 1 4.8.8c0 1.7-2.3 2-2.3 3.4" />
      <circle cx="12" cy="17" r=".8" fill="currentColor" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}
