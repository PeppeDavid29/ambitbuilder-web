import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuthStore } from "../store/authStore";
import { FileText, Plus, CheckCircle } from "lucide-react";

export default function Drawings() {
  const { user } = useAuthStore();
  const isManager = user?.role === "owner" || user?.role === "manager";
  const [drawings, setDrawings] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [filterProject, setFilterProject] = useState("");
  const [form, setForm] = useState({ project_id: "", title: "", file_url: "", file_type: "pdf", version: "Rev A" });
  const [saving, setSaving] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [filterEngineer, setFilterEngineer] = useState("");

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    try {
      const [d, p, u] = await Promise.allSettled([
        api.getDrawings({ active_only: false }),
        api.getProjects(),
        api.getUsers(),
      ]);
      if (d.status === "fulfilled") setDrawings(d.value.data);
      if (p.status === "fulfilled") setProjects(p.value.data);
      if (u.status === "fulfilled") setAllUsers(u.value.data);
    } finally { setLoading(false); }
  }
  async function handleCreate(e) {
    e.preventDefault(); setSaving(true);
    try {
      await api.createDrawing({ ...form, project_id: Number(form.project_id) });
      setShowCreate(false); setForm({ project_id: "", title: "", file_url: "", file_type: "pdf", version: "Rev A" });
      fetchAll();
    } finally { setSaving(false); }
  }

  let filtered = filterProject ? drawings.filter(d => String(d.project_id) === filterProject) : drawings;
  if (filterEngineer) filtered = filtered.filter(d => String(d.uploaded_by) === filterEngineer);
  const projectName = (id) => projects.find(p => p.id === id)?.name || "";

  if (loading) return <div style={{ color: "var(--text-2)", textAlign: "center", paddingTop: 60 }}>Loading…</div>;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text)" }}>Drawing Vault</h1>
          <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 2 }}>{filtered.length} drawings</p>
        </div>
        {isManager && (
          <button onClick={() => setShowCreate(true)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, fontSize: 13 }}>
            <Plus size={15} /> Upload
          </button>
        )}
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        {projects.length > 1 && (
          <select style={{ ...IS, maxWidth: 220 }} value={filterProject} onChange={e => setFilterProject(e.target.value)}>
            <option value="">All projects</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        )}
        {isManager && allUsers.filter(u => u.role === "engineer").length > 0 && (
          <select style={{ ...IS, maxWidth: 180 }} value={filterEngineer} onChange={e => setFilterEngineer(e.target.value)}>
            <option value="">All engineers</option>
            {allUsers.filter(u => u.role === "engineer").map(u => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        )}
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-3)" }}>
          <FileText size={40} style={{ marginBottom: 12, opacity: 0.4 }} />
          <p>No drawings uploaded yet</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered.map(d => (
            <div key={d.id} style={{ background: "var(--surface)", border: `1px solid ${d.is_active ? "var(--amber)" : "var(--border)"}`, borderRadius: "var(--radius-lg)", padding: 16, display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 40, height: 40, background: d.file_type === "dwg" ? "#EFF6FF" : "#ECFDF5", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <FileText size={20} color={d.file_type === "dwg" ? "#2563EB" : "#059669"} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <p style={{ fontWeight: 600, fontSize: 14, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.title}</p>
                  {d.is_active && <span style={{ fontSize: 10, background: "#ECFDF5", color: "#059669", padding: "1px 7px", borderRadius: 10, fontWeight: 600, whiteSpace: "nowrap" }}>Active</span>}
                </div>
                <p style={{ fontSize: 12, color: "var(--text-2)", marginTop: 2 }}>{d.version} · {d.file_type?.toUpperCase()} · {projectName(d.project_id)}</p>
                <p style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>{new Date(d.created_at).toLocaleDateString("en-IN")}</p>
              </div>
              <a href={d.file_url} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: "var(--blue)", fontWeight: 600, whiteSpace: "nowrap" }}>View</a>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Upload Drawing</h2>
            <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div><label style={LS}>Project *</label>
                <select style={IS} value={form.project_id} onChange={e => setForm({ ...form, project_id: e.target.value })} required>
                  <option value="">Select project</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select></div>
              <div><label style={LS}>Drawing title *</label>
                <input style={IS} placeholder="Ground Floor Plan" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required /></div>
              <div><label style={LS}>File URL *</label>
                <input style={IS} placeholder="drawings/ground-floor-rev-a.pdf" value={form.file_url} onChange={e => setForm({ ...form, file_url: e.target.value })} required /></div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div><label style={LS}>File type</label>
                  <select style={IS} value={form.file_type} onChange={e => setForm({ ...form, file_type: e.target.value })}>
                    <option value="pdf">PDF</option>
                    <option value="dwg">DWG</option>
                  </select></div>
                <div><label style={LS}>Version *</label>
                  <input style={IS} placeholder="Rev A" value={form.version} onChange={e => setForm({ ...form, version: e.target.value })} required /></div>
              </div>
              <p style={{ fontSize: 11, color: "var(--text-3)" }}>Note: Uploading same title replaces the active version automatically.</p>
              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" onClick={() => setShowCreate(false)} style={SecBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={PriBtn}>{saving ? "Uploading..." : "Upload drawing"}</button>
              </div>
            </form>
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
