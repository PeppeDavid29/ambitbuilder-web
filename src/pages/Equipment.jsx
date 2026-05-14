import { useState, useEffect } from "react";
import { api } from "../api/client";
import { useAuthStore } from "../store/authStore";
import { Wrench, Plus, Clock } from "lucide-react";

const STATUS_COLOR = {
  available:   { bg: "#ECFDF5", color: "#059669" },
  in_use:      { bg: "#EFF6FF", color: "#2563EB" },
  maintenance: { bg: "#FFFBEB", color: "#D97706" },
  retired:     { bg: "#F3F4F6", color: "#6B7280" },
};

function Badge({ value, map }) {
  const s = map?.[value] || { bg: "#F3F4F6", color: "#6B7280" };
  return (
    <span style={{ background: s.bg, color: s.color, fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 10, textTransform: "capitalize" }}>
      {value?.replace("_", " ")}
    </span>
  );
}

export default function Equipment() {
  const { user } = useAuthStore();
  const isManager = user?.role === "owner" || user?.role === "manager";

  const [equipment, setEquipment]         = useState([]);
  const [projects, setProjects]           = useState([]);
  const [allUsers, setAllUsers]           = useState([]);
  const [projectEngineerMap, setProjectEngineerMap] = useState({}); // { engineerId: [projectIds] }
  const [loading, setLoading]             = useState(true);
  const [filterProject, setFilterProject] = useState("");
  const [filterEngineer, setFilterEngineer] = useState("");
  const [showAdd, setShowAdd]             = useState(false);
  const [showLog, setShowLog]             = useState(null);
  const [form, setForm] = useState({
    name: "", type: "", serial_number: "", status: "in_use",
    project_id: "", is_rented: true, daily_cost: ""
  });
  const [logForm, setLogForm] = useState({
    log_date: new Date().toISOString().split("T")[0],
    hours_used: "", fuel_consumed: "", notes: ""
  });
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState("");

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    try {
      const [e, p, u] = await Promise.allSettled([
        api.getEquipment(),
        api.getProjects(),
        isManager ? api.getUsers() : Promise.resolve({ data: [] }),
      ]);

      const projs = p.status === "fulfilled" ? p.value.data : [];
      const users = u.status === "fulfilled" ? u.value.data : [];

      if (e.status === "fulfilled") setEquipment(e.value.data);
      setProjects(projs);
      setAllUsers(users);

      if (projs.length >= 1) {
        setForm(f => ({ ...f, project_id: f.project_id || String(projs[0].id) }));
      }

      // Build engineer → projects map
      if (isManager && projs.length > 0) {
        const map = {};
        await Promise.allSettled(
          projs.map(async proj => {
            try {
              const res = await api.getProjectEngineers(proj.id);
              res.data.forEach(eng => {
                if (!map[eng.id]) map[eng.id] = [];
                map[eng.id].push(proj.id);
              });
            } catch { /* skip */ }
          })
        );
        setProjectEngineerMap(map);
      }
    } finally { setLoading(false); }
  }

  async function handleAdd(e) {
    e.preventDefault(); setSaving(true); setError("");
    try {
      await api.createEquipment({
        ...form,
        project_id: form.project_id ? Number(form.project_id) : null,
        daily_cost: form.daily_cost ? Number(form.daily_cost) : null,
        is_rented: form.is_rented === true || form.is_rented === "true",
      });
      setShowAdd(false);
      setForm(f => ({ name: "", type: "", serial_number: "", status: "in_use", project_id: f.project_id, is_rented: true, daily_cost: "" }));
      await fetchAll();
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to add equipment");
    } finally { setSaving(false); }
  }

  async function handleLog(e) {
    e.preventDefault();
    if (!showLog) return;
    setSaving(true); setError("");
    try {
      await api.createEquipmentLog(showLog.id, {
        log_date:      logForm.log_date,
        hours_used:    logForm.hours_used    ? Number(logForm.hours_used)    : 0,
        fuel_consumed: logForm.fuel_consumed ? Number(logForm.fuel_consumed) : 0,
        notes:         logForm.notes || null,
      });
      setShowLog(null);
      setLogForm({ log_date: new Date().toISOString().split("T")[0], hours_used: "", fuel_consumed: "", notes: "" });
      await fetchAll();
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || "Failed to log usage");
    } finally { setSaving(false); }
  }

  const projectName = (id) => projects.find(p => p.id === id)?.name || "";
  const engineers = allUsers.filter(u => u.role === "engineer");

  // Apply filters — project and engineer are mutually exclusive (selecting one clears other)
  let filtered = equipment;
  if (filterProject) {
    filtered = filtered.filter(eq => String(eq.project_id) === filterProject);
  } else if (filterEngineer) {
    const engProjectIds = projectEngineerMap[filterEngineer] || [];
    filtered = filtered.filter(eq => engProjectIds.includes(eq.project_id));
  }

  if (loading) return <div style={{ color: "var(--text-2)", textAlign: "center", paddingTop: 60 }}>Loading…</div>;

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text)" }}>Equipment</h1>
          <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 2 }}>
            {filtered.length} machine{filtered.length !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, fontSize: 13 }}>
          <Plus size={15} /> Add equipment
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        {/* Project filter */}
        {projects.length > 1 && (
          <select
            style={{ ...IS, maxWidth: 220 }}
            value={filterProject}
            onChange={e => { setFilterProject(e.target.value); setFilterEngineer(""); }}
          >
            <option value="">All projects</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        )}

        {/* Engineer filter — managers only */}
        {isManager && engineers.length > 0 && (
          <select
            style={{ ...IS, maxWidth: 180 }}
            value={filterEngineer}
            onChange={e => { setFilterEngineer(e.target.value); setFilterProject(""); }}
          >
            <option value="">All engineers</option>
            {engineers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        )}
      </div>

      {/* Equipment list */}
      {filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-3)" }}>
          <Wrench size={40} style={{ marginBottom: 12, opacity: 0.4 }} />
          <p>No equipment found</p>
          <p style={{ fontSize: 12, marginTop: 4 }}>Click "Add equipment" to register machinery on site</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered.map(eq => (
            <div key={eq.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 16 }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <Badge value={eq.status} map={STATUS_COLOR} />
                    {eq.is_rented && (
                      <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: "#F3F4F6", color: "#6B7280", fontWeight: 600 }}>
                        Rented
                      </span>
                    )}
                  </div>
                  <p style={{ fontWeight: 700, fontSize: 14, color: "var(--text)" }}>{eq.name}</p>
                  {eq.type         && <p style={{ fontSize: 12, color: "var(--text-2)", marginTop: 2 }}>{eq.type}</p>}
                  {eq.serial_number && <p style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>S/N: {eq.serial_number}</p>}
                  {eq.project_id   && <p style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>📍 {projectName(eq.project_id)}</p>}
                  {eq.daily_cost   && <p style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>₹{Number(eq.daily_cost).toLocaleString("en-IN")}/day</p>}
                </div>
                <button
                  onClick={() => { setShowLog(eq); setError(""); setLogForm({ log_date: new Date().toISOString().split("T")[0], hours_used: "", fuel_consumed: "", notes: "" }); }}
                  style={{ padding: "6px 14px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
                  <Clock size={12} /> Log usage
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Equipment Modal */}
      {showAdd && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480, maxHeight: "90vh", overflowY: "auto" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Add Equipment</h2>
            <form onSubmit={handleAdd} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={LS}>Equipment name *</label>
                <input style={IS} placeholder="JCB Excavator" value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={LS}>Type</label>
                  <input style={IS} placeholder="Excavator" value={form.type}
                    onChange={e => setForm({ ...form, type: e.target.value })} />
                </div>
                <div>
                  <label style={LS}>Serial number</label>
                  <input style={IS} placeholder="JCB-2024-001" value={form.serial_number}
                    onChange={e => setForm({ ...form, serial_number: e.target.value })} />
                </div>
              </div>
              <div>
                <label style={LS}>Project</label>
                <select style={IS} value={form.project_id}
                  onChange={e => setForm({ ...form, project_id: e.target.value })}>
                  <option value="">No project</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={LS}>Status</label>
                  <select style={IS} value={form.status}
                    onChange={e => setForm({ ...form, status: e.target.value })}>
                    <option value="in_use">In use</option>
                    <option value="available">Available</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="retired">Retired</option>
                  </select>
                </div>
                <div>
                  <label style={LS}>Ownership</label>
                  <select style={IS} value={form.is_rented}
                    onChange={e => setForm({ ...form, is_rented: e.target.value === "true" })}>
                    <option value="true">Rented</option>
                    <option value="false">Owned</option>
                  </select>
                </div>
              </div>
              <div>
                <label style={LS}>Daily cost (₹)</label>
                <input style={IS} type="number" placeholder="5000" value={form.daily_cost}
                  onChange={e => setForm({ ...form, daily_cost: e.target.value })} />
              </div>
              {error && <p style={{ fontSize: 12, color: "#EF4444" }}>{error}</p>}
              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" onClick={() => setShowAdd(false)} style={SecBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={PriBtn}>
                  {saving ? "Adding..." : "Add equipment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Usage Modal */}
      {showLog && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Log Usage</h2>
            <p style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 20 }}>{showLog.name}</p>
            <form onSubmit={handleLog} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={LS}>Date *</label>
                <input style={IS} type="date" value={logForm.log_date}
                  onChange={e => setLogForm({ ...logForm, log_date: e.target.value })} required />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={LS}>Hours used</label>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <input style={{ ...IS, flex: 1 }} type="number" step="0.5" min="0" placeholder="8"
                      value={logForm.hours_used}
                      onChange={e => setLogForm({ ...logForm, hours_used: e.target.value })} />
                    <span style={{ fontSize: 12, color: "var(--text-3)", whiteSpace: "nowrap" }}>hrs</span>
                  </div>
                </div>
                <div>
                  <label style={LS}>Fuel consumed</label>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <input style={{ ...IS, flex: 1 }} type="number" step="0.5" min="0" placeholder="45"
                      value={logForm.fuel_consumed}
                      onChange={e => setLogForm({ ...logForm, fuel_consumed: e.target.value })} />
                    <span style={{ fontSize: 12, color: "var(--text-3)", whiteSpace: "nowrap" }}>L</span>
                  </div>
                </div>
              </div>
              <div>
                <label style={LS}>Notes</label>
                <textarea style={{ ...IS, height: 70, resize: "none" }}
                  placeholder="Any issues, operator name, work done..."
                  value={logForm.notes}
                  onChange={e => setLogForm({ ...logForm, notes: e.target.value })} />
              </div>
              {error && <p style={{ fontSize: 12, color: "#EF4444" }}>{error}</p>}
              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" onClick={() => setShowLog(null)} style={SecBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={PriBtn}>
                  {saving ? "Saving..." : "Save log"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const LS  = { display: "block", fontSize: 12, fontWeight: 500, color: "var(--text-2)", marginBottom: 4 };
const IS  = { width: "100%", padding: "9px 12px", border: "1px solid var(--border)", borderRadius: "var(--radius)", fontSize: 13, outline: "none", background: "white", boxSizing: "border-box" };
const PriBtn = { flex: 1, padding: "10px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600 };
const SecBtn = { flex: 1, padding: "10px", background: "var(--border)", color: "var(--text-2)", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600 };
