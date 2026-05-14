import { useState, useEffect } from "react";
import { api } from "../api/client";
import { useAuthStore } from "../store/authStore";
import { FolderKanban, Plus, Users, MapPin, Calendar } from "lucide-react";

const STATUS_COLOR = {
  active: { bg: "#ECFDF5", color: "#059669" },
  on_hold: { bg: "#FEF3C7", color: "#D97706" },
  critical: { bg: "#FEF2F2", color: "#DC2626" },
  completed: { bg: "#EFF6FF", color: "#2563EB" },
  review: { bg: "#F3F4F6", color: "#6B7280" },
};

export default function Projects() {
  const { user } = useAuthStore();
  const isOwner = user?.role === "owner";
  const isManager = user?.role === "owner" || user?.role === "manager";
  const isEngineer = user?.role === "engineer";

  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showAssign, setShowAssign] = useState(null);  // project being managed
  const [projectEngineers, setProjectEngineers] = useState([]); // engineers on current project
  const [form, setForm] = useState({ name: "", client: "", site_location: "", budget: "", status: "active" });
  const [saving, setSaving] = useState(false);
  const [assignSaving, setAssignSaving] = useState(false);

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    try {
      const pRes = await api.getProjects();
      setProjects(pRes.data);
      if (isManager) {
        try {
          const uRes = await api.getUsers();
          setUsers(uRes.data);
        } catch { }
      }
    } catch (e) {
      console.error("Projects fetch error:", e);
    } finally {
      setLoading(false);
    }
  }

  async function openManageTeam(project) {
    setProjectEngineers([]); // clear previous project's engineers first
    setShowAssign(project);
    try {
      const res = await api.getProjectEngineers(project.id);
      setProjectEngineers(res.data);
    } catch {
      setProjectEngineers([]);
    }
  }

  async function handleCreate(e) {
    e.preventDefault(); setSaving(true);
    try {
      await api.createProject({ ...form, budget: form.budget ? Number(form.budget) : null });
      setShowCreate(false);
      setForm({ name: "", client: "", site_location: "", budget: "", status: "active" });
      fetchAll();
    } finally { setSaving(false); }
  }

  async function assignManager(projectId, managerId) {
    setAssignSaving(true);
    try {
      await api.updateProject(projectId, { manager_id: managerId ? Number(managerId) : null });
      fetchAll();
    } finally { setAssignSaving(false); }
  }

  async function toggleEngineer(eng) {
    setAssignSaving(true);
    const isOnThis = projectEngineers.some(e => e.id === eng.id);
    try {
      if (isOnThis) {
        await api.unassignEngineerFromProject(showAssign.id, eng.id);
        setProjectEngineers(prev => prev.filter(e => e.id !== eng.id));
      } else {
        await api.assignEngineerToProject(showAssign.id, eng.id);
        setProjectEngineers(prev => [...prev, eng]);
      }
      // Refresh this project's engineer list in the card display
      const res = await api.getProjectEngineers(showAssign.id);
      setAllProjectEngineers(prev => ({ ...prev, [showAssign.id]: res.data }));
    } catch (err) {
      console.error(err);
    } finally { setAssignSaving(false); }
  }

  const engineers = users.filter(u => u.role === "engineer");
  const managers = users.filter(u => u.role === "owner" || u.role === "manager");

  const getProjectManager = (p) => users.find(u => u.id === p.manager_id);

  // Get engineers for a project from the projectEngineers state (used in list view)
  // For list display, we derive from users who have this project in their assignments
  // We fetch per-project engineers when opening manage modal
  // For the card display we use a separate per-project fetch
  const [allProjectEngineers, setAllProjectEngineers] = useState({});

  useEffect(() => {
    if (!isManager || projects.length === 0) return;
    projects.forEach(async (p) => {
      try {
        const res = await api.getProjectEngineers(p.id);
        setAllProjectEngineers(prev => ({ ...prev, [p.id]: res.data }));
      } catch { }
    });
  }, [projects, isManager]);

  if (loading) return (
    <div style={{ color: "var(--text-2)", textAlign: "center", paddingTop: 60 }}>Loading…</div>
  );

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text)" }}>Projects</h1>
          <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 2 }}>{projects.length} project{projects.length !== 1 ? "s" : ""}</p>
        </div>
        {isOwner && (
          <button onClick={() => setShowCreate(true)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, fontSize: 13 }}>
            <Plus size={15} /> New project
          </button>
        )}
      </div>

      {/* Project list */}
      {projects.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-3)" }}>
          <FolderKanban size={40} style={{ marginBottom: 12, opacity: 0.4 }} />
          <p>{isEngineer ? "No project assigned to you yet" : "No projects yet"}</p>
          {isEngineer && <p style={{ fontSize: 12, marginTop: 4 }}>Ask your manager to assign you to a project</p>}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {projects.map(p => {
            const sc = STATUS_COLOR[p.status] || { bg: "#F3F4F6", color: "#6B7280" };
            const manager = getProjectManager(p);
            const assignedEngineers = allProjectEngineers[p.id] || [];

            return (
              <div key={p.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", overflow: "hidden" }}>
                <div style={{ padding: 16 }}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                    <div style={{ display: "flex", gap: 12, alignItems: "flex-start", flex: 1 }}>
                      <div style={{ width: 40, height: 40, borderRadius: 10, background: p.color || "#D97706", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: 700, fontSize: 14, flexShrink: 0 }}>
                        {p.name.charAt(0)}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontWeight: 700, fontSize: 14, color: "var(--text)" }}>{p.name}</p>
                        {p.client && <p style={{ fontSize: 12, color: "var(--text-2)" }}>{p.client}</p>}
                        <div style={{ display: "flex", gap: 10, marginTop: 4, flexWrap: "wrap" }}>
                          {p.site_location && (
                            <span style={{ fontSize: 11, color: "var(--text-3)", display: "flex", alignItems: "center", gap: 3 }}>
                              <MapPin size={10} />{p.site_location}
                            </span>
                          )}
                          {p.budget && (
                            <span style={{ fontSize: 11, color: "var(--text-3)" }}>
                              ₹{Number(p.budget).toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <span style={{ fontSize: 11, padding: "3px 9px", borderRadius: 10, fontWeight: 600, background: sc.bg, color: sc.color, flexShrink: 0 }}>
                      {p.status.replace("_", " ")}
                    </span>
                  </div>

                  {/* Progress */}
                  <div style={{ marginTop: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                      <span style={{ fontSize: 11, color: "var(--text-3)" }}>Progress</span>
                      <span style={{ fontSize: 11, fontWeight: 600, color: "var(--text-2)" }}>{p.progress}%</span>
                    </div>
                    <div style={{ height: 5, background: "#F3F4F6", borderRadius: 3, overflow: "hidden" }}>
                      <div style={{ width: `${p.progress}%`, height: "100%", background: "var(--amber)", borderRadius: 3 }} />
                    </div>
                  </div>
                </div>

                {/* Team section */}
                {isManager && (
                  <div style={{ borderTop: "1px solid var(--border)", padding: "10px 16px", background: "#FAFAFA" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                      <p style={{ fontSize: 11, fontWeight: 600, color: "var(--text-3)", display: "flex", alignItems: "center", gap: 4 }}>
                        <Users size={11} /> Team
                      </p>
                      <button onClick={() => openManageTeam(p)} style={{ fontSize: 11, color: "var(--amber)", fontWeight: 600, background: "none", border: "none", cursor: "pointer" }}>
                        Manage team
                      </button>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {manager ? (
                        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: "#FEF3C7", color: "#D97706", fontWeight: 500 }}>
                          👤 {manager.name} (Manager)
                        </span>
                      ) : (
                        <span style={{ fontSize: 11, color: "var(--text-3)" }}>No manager assigned</span>
                      )}
                      {assignedEngineers.length > 0
                        ? assignedEngineers.map(eng => (
                          <span key={eng.id} style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: "#ECFDF5", color: "#059669", fontWeight: 500 }}>
                            🔧 {eng.name}
                          </span>
                        ))
                        : <span style={{ fontSize: 11, color: "var(--text-3)" }}>No engineers assigned</span>
                      }
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create project modal */}
      {showCreate && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480, maxHeight: "90vh", overflowY: "auto" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>New Project</h2>
            <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div><label style={LS}>Project name *</label>
                <input style={IS} placeholder="GVHSS Balussery" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></div>
              <div><label style={LS}>Client</label>
                <input style={IS} placeholder="Government of Kerala" value={form.client} onChange={e => setForm({ ...form, client: e.target.value })} /></div>
              <div><label style={LS}>Site location</label>
                <input style={IS} placeholder="Balussery, Kozhikode" value={form.site_location} onChange={e => setForm({ ...form, site_location: e.target.value })} /></div>
              <div><label style={LS}>Budget (₹)</label>
                <input style={IS} type="number" placeholder="5000000" value={form.budget} onChange={e => setForm({ ...form, budget: e.target.value })} /></div>
              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" onClick={() => setShowCreate(false)} style={SecBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={PriBtn}>{saving ? "Creating..." : "Create project"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage team modal */}
      {showAssign && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480, maxHeight: "90vh", overflowY: "auto" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Manage Team</h2>
            <p style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 20 }}>{showAssign.name}</p>

            {/* Manager */}
            <div style={{ marginBottom: 20 }}>
              <label style={LS}>Project Manager</label>
              <select style={IS} defaultValue={showAssign.manager_id || ""} onChange={e => assignManager(showAssign.id, e.target.value || null)}>
                <option value="">No manager</option>
                {managers.map(m => <option key={m.id} value={m.id}>{m.name} ({m.role})</option>)}
              </select>
            </div>

            {/* Engineers — multi-assign */}
            <div>
              <label style={LS}>Site Engineers</label>
              <p style={{ fontSize: 11, color: "var(--text-3)", marginBottom: 10 }}>
                Engineers can be assigned to multiple projects simultaneously.
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {engineers.length === 0 && (
                  <p style={{ fontSize: 13, color: "var(--text-3)" }}>No engineers found.</p>
                )}
                {engineers.map(eng => {
                  const isOnThis = projectEngineers.some(e => e.id === eng.id);
                  return (
                    <div key={eng.id} style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                      padding: "10px 12px",
                      border: `1px solid ${isOnThis ? "var(--amber)" : "var(--border)"}`,
                      borderRadius: "var(--radius)",
                      background: isOnThis ? "#FFFBEB" : "white",
                    }}>
                      <div>
                        <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{eng.name}</p>
                        <p style={{ fontSize: 11, color: isOnThis ? "var(--amber)" : "var(--text-3)" }}>
                          {isOnThis ? "✓ On this project" : "Not assigned"}
                        </p>
                      </div>
                      <button
                        disabled={assignSaving}
                        onClick={() => toggleEngineer(eng)}
                        style={{
                          padding: "5px 14px", fontSize: 12, fontWeight: 600,
                          border: "none", borderRadius: "var(--radius)", cursor: "pointer",
                          background: isOnThis ? "#EF4444" : "var(--amber)",
                          color: "white",
                          opacity: assignSaving ? 0.6 : 1,
                        }}
                      >
                        {isOnThis ? "Remove" : "Assign"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              onClick={async () => {
                // Refresh all projects' engineer lists before closing
                const updatedMap = {};
                for (const p of projects) {
                  try {
                    const res = await api.getProjectEngineers(p.id);
                    updatedMap[p.id] = res.data;
                  } catch { updatedMap[p.id] = []; }
                }
                setAllProjectEngineers(updatedMap);
                setShowAssign(null);
                setProjectEngineers([]);
              }}
              style={{ ...PriBtn, marginTop: 20, width: "100%", flex: "none" }}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const LS = { display: "block", fontSize: 12, fontWeight: 500, color: "var(--text-2)", marginBottom: 4 };
const IS = { width: "100%", padding: "9px 12px", border: "1px solid var(--border)", borderRadius: "var(--radius)", fontSize: 13, outline: "none", background: "white", boxSizing: "border-box" };
const PriBtn = { flex: 1, padding: "10px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600 };
const SecBtn = { flex: 1, padding: "10px", background: "var(--border)", color: "var(--text-2)", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600 };