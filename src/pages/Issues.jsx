import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuthStore } from "../store/authStore";
import { AlertTriangle, Plus } from "lucide-react";

const SEVERITY_STYLE = {
  critical: { bg: "#FEF2F2", color: "#DC2626" },
  high: { bg: "#FFF7ED", color: "#EA580C" },
  medium: { bg: "#FFFBEB", color: "#D97706" },
  low: { bg: "#F9FAFB", color: "#6B7280" },
};
const STATUS_COLOR = {
  open: { bg: "#FEF3C7", color: "#D97706" },
  in_progress: { bg: "#EFF6FF", color: "#2563EB" },
  resolved: { bg: "#ECFDF5", color: "#059669" },
};

function Badge({ value, map }) {
  const s = map?.[value] || { bg: "#F3F4F6", color: "#6B7280" };
  return (
    <span style={{ background: s.bg, color: s.color, fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 10, textTransform: "capitalize" }}>
      {value?.replace("_", " ")}
    </span>
  );
}

export default function Issues() {
  const { user } = useAuthStore();
  const isManager = user?.role === "owner" || user?.role === "manager";

  const [issues, setIssues] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterProject, setFilterProject] = useState("");
  const [filterEngineer, setFilterEngineer] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ project_id: "", title: "", description: "", severity: "medium" });
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    try {
      const [issuesRes, projectsRes, usersRes] = await Promise.allSettled([
        api.getIssues(),
        api.getProjects(),
        api.getUsers(),
      ]);

      if (issuesRes.status === "fulfilled") setIssues(issuesRes.value.data);

      if (projectsRes.status === "fulfilled") {
        const projs = projectsRes.value.data;
        setProjects(projs);
        if (projs.length >= 1) {
          setForm(f => ({ ...f, project_id: f.project_id || String(projs[0].id) }));
        }
      }

      if (usersRes.status === "fulfilled") setUsers(usersRes.value.data);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e) {
    e.preventDefault(); setSaving(true);
    try {
      await api.createIssue({ ...form, project_id: Number(form.project_id) });
      setShowCreate(false);
      setForm(f => ({ ...f, title: "", description: "", severity: "medium" }));
      await fetchAll();
    } catch (err) {
      console.error("Create issue failed:", err);
    } finally { setSaving(false); }
  }

  async function updateStatus(id, status) {
    await api.updateIssue(id, { status });
    setSelected(null);
    await fetchAll();
  }

  const projectName = (id) => projects.find(p => p.id === id)?.name || `Project ${id}`;
  const userName = (id) => users.find(u => u.id === id)?.name || "Unknown";

  let filtered = filterStatus ? issues.filter(i => i.status === filterStatus) : issues;
  if (filterProject) filtered = filtered.filter(i => String(i.project_id) === filterProject);
  if (filterEngineer) filtered = filtered.filter(i => String(i.raised_by) === filterEngineer);

  const severityBorderColor = { critical: "#DC2626", high: "#EA580C", medium: "#D97706", low: "#E5E7EB" };

  if (loading) return <div style={{ color: "var(--text-2)", textAlign: "center", paddingTop: 60 }}>Loading…</div>;

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text)" }}>Issues</h1>
          <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 2 }}>{filtered.length} issues</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, fontSize: 13 }}>
          <Plus size={15} /> Report
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
        {/* Project filter — managers see all projects */}
        {isManager && projects.length > 1 && (
          <select
            style={{ padding: "6px 10px", border: "1px solid var(--border)", borderRadius: "var(--radius)", fontSize: 12, outline: "none", background: "white", maxWidth: 180 }}
            value={filterProject}
            onChange={e => setFilterProject(e.target.value)}
          >
            <option value="">All projects</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        )}
        {/* Status tabs */}
        {isManager && users.filter(u => u.role === "engineer").length > 0 && (
          <select
            style={{ padding: "6px 10px", border: "1px solid var(--border)", borderRadius: "var(--radius)", fontSize: 12, outline: "none", background: "white", maxWidth: 180 }}
            value={filterEngineer}
            onChange={e => setFilterEngineer(e.target.value)}
          >
            <option value="">All engineers</option>
            {users.filter(u => u.role === "engineer").map(u => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        )}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {["", "open", "in_progress", "resolved"].map(s => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              style={{ padding: "5px 12px", borderRadius: 20, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 500, background: filterStatus === s ? "var(--amber)" : "var(--border)", color: filterStatus === s ? "white" : "var(--text-2)" }}>
              {s ? s.replace("_", " ").replace(/\b\w/g, c => c.toUpperCase()) : "All"}
            </button>
          ))}
        </div>
      </div>

      {/* Issue list */}
      {filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-3)" }}>
          <AlertTriangle size={40} style={{ marginBottom: 12, opacity: 0.4 }} />
          <p>No issues reported</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered.map(issue => (
            <div
              key={issue.id}
              onClick={() => setSelected(issue)}
              style={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderLeft: `4px solid ${severityBorderColor[issue.severity]}`,
                borderRadius: "var(--radius-lg)",
                padding: 14,
                cursor: "pointer",
              }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                    <Badge value={issue.severity} map={SEVERITY_STYLE} />
                    <Badge value={issue.status} map={STATUS_COLOR} />
                  </div>
                  <p style={{ fontWeight: 600, fontSize: 14, color: "var(--text)" }}>{issue.title}</p>
                  {issue.description && (
                    <p style={{ fontSize: 12, color: "var(--text-2)", marginTop: 4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                      {issue.description}
                    </p>
                  )}
                  {/* Site + raised by */}
                  <div style={{ display: "flex", gap: 10, marginTop: 6, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 11, color: "var(--text-3)" }}>
                      📍 {projectName(issue.project_id)}
                    </span>
                    {issue.raised_by && (
                      <span style={{ fontSize: 11, color: "var(--text-3)" }}>
                        👤 {issue.raiser_name || userName(issue.raised_by)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <p style={{ fontSize: 11, color: "var(--text-3)", marginTop: 8 }}>
                {new Date(issue.created_at).toLocaleDateString("en-IN")}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Create modal */}
      {showCreate && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480, maxHeight: "90vh", overflowY: "auto" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Report Issue</h2>
            <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={LS}>Project *</label>
                {projects.length === 0 ? (
                  <p style={{ fontSize: 12, color: "#EF4444", padding: "8px 0" }}>You are not assigned to any project yet.</p>
                ) : projects.length === 1 ? (
                  <div style={{ padding: "9px 12px", background: "#F9FAFB", border: "1px solid var(--border)", borderRadius: "var(--radius)", fontSize: 13, color: "var(--text)", fontWeight: 500 }}>
                    📍 {projects[0].name}
                  </div>
                ) : (
                  <select style={IS} value={form.project_id} onChange={e => setForm({ ...form, project_id: e.target.value })} required>
                    <option value="">Select project</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                )}
              </div>
              <div>
                <label style={LS}>Issue title *</label>
                <input style={IS} placeholder="Foundation crack detected" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div>
                <label style={LS}>Description</label>
                <textarea style={{ ...IS, height: 80, resize: "none" }} placeholder="Describe the issue in detail..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div>
                <label style={LS}>Severity *</label>
                <select style={IS} value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value })}>
                  <option value="low">Low — minor / cosmetic</option>
                  <option value="medium">Medium — needs attention</option>
                  <option value="high">High — delay risk</option>
                  <option value="critical">Critical — stop work / safety</option>
                </select>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" onClick={() => setShowCreate(false)} style={SecBtn}>Cancel</button>
                <button type="submit" disabled={saving || projects.length === 0} style={PriBtn}>
                  {saving ? "Reporting..." : "Report issue"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail modal */}
      {selected && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480 }}>
            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              <Badge value={selected.severity} map={SEVERITY_STYLE} />
              <Badge value={selected.status} map={STATUS_COLOR} />
            </div>
            <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>{selected.title}</h2>
            {selected.description && (
              <p style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 12 }}>{selected.description}</p>
            )}
            {/* Site + raised by in detail modal */}
            <div style={{ display: "flex", gap: 12, marginBottom: 12, flexWrap: "wrap" }}>
              <span style={{ fontSize: 12, color: "var(--text-3)" }}>📍 {projectName(selected.project_id)}</span>
              {selected.raised_by && (
                <span style={{ fontSize: 12, color: "var(--text-3)" }}>
                  👤 Raised by: {selected.raiser_name || userName(selected.raised_by)}
                </span>
              )}
            </div>
            <p style={{ fontSize: 11, color: "var(--text-3)", marginBottom: 16 }}>
              {new Date(selected.created_at).toLocaleDateString("en-IN")}
            </p>
            {isManager && selected.status !== "resolved" ? (
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => setSelected(null)} style={SecBtn}>Close</button>
                {selected.status === "open" && (
                  <button
                    onClick={() => updateStatus(selected.id, "in_progress")}
                    style={{ flex: 1, padding: "10px", background: "#EFF6FF", color: "#2563EB", border: "1px solid #BFDBFE", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600 }}>
                    In Progress
                  </button>
                )}
                <button onClick={() => updateStatus(selected.id, "resolved")} style={PriBtn}>Resolve</button>
              </div>
            ) : (
              <button onClick={() => setSelected(null)} style={{ ...SecBtn, flex: "none", width: "100%" }}>Close</button>
            )}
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
