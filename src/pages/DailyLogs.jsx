import { useState, useEffect } from "react";
import { api } from "../api/client";
import { useAuthStore } from "../store/authStore";
import { Plus, BookOpen } from "lucide-react";

const WEATHER_ICON = {
  Sunny: "☀️", Cloudy: "☁️", Overcast: "🌥️",
  Rain: "🌧️", "Heavy rain": "⛈️", Windy: "💨"
};

export default function DailyLogs() {
  const { user } = useAuthStore();
  const isManager = user?.role === "owner" || user?.role === "manager";
  const [logs, setLogs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [filterProject, setFilterProject] = useState("");
  const [form, setForm] = useState({
    project_id: "",
    log_date: new Date().toISOString().split("T")[0],
    weather: "Sunny",
    workers_present: "0",
    company_labor: "0",
    contract_labor: "0",
    work_done: "",
    plan_tomorrow: "",
    delays: ""
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [allUsers, setAllUsers] = useState([]);
  const [filterEngineer, setFilterEngineer] = useState("");

  useEffect(() => { fetchAll(); }, [filterProject]);

  async function fetchAll() {
    try {
      const params = filterProject ? { project_id: filterProject } : {};
      const [l, p, u] = await Promise.allSettled([
        api.getDailyLogs(params),
        api.getProjects(),
        api.getUsers(),
      ]);
      if (l.status === "fulfilled") setLogs(l.value.data);
      if (p.status === "fulfilled") setProjects(p.value.data);
      if (u.status === "fulfilled") setAllUsers(u.value.data);
    } catch (e) { console.error(e); }
  }

  async function handleSubmit(e) {
    e.preventDefault(); setSaving(true); setError("");
    try {
      await api.createDailyLog({
        project_id: Number(form.project_id),
        log_date: form.log_date,
        weather: form.weather,
        workers_present: Number(form.workers_present),
        company_labor: Number(form.company_labor),
        contract_labor: Number(form.contract_labor),
        work_done: form.work_done,
        plan_tomorrow: form.plan_tomorrow || null,
        delays: form.delays || null,
        photos: []
      });
      setShowForm(false);
      setForm({ project_id: "", log_date: new Date().toISOString().split("T")[0], weather: "Sunny", workers_present: "0", company_labor: "0", contract_labor: "0", work_done: "", plan_tomorrow: "", delays: "" });
      fetchAll();
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to save. You may have already submitted a log for this date on this project.");
    } finally { setSaving(false); }
  }

  const projectName = (id) => projects.find(p => p.id === id)?.name || `Project ${id}`;
  const displayLogs = filterEngineer ? logs.filter(l => String(l.logged_by) === filterEngineer) : logs;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text)" }}>Site Diary</h1>
          <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 2 }}>{logs.length} entries</p>
        </div>
        <button onClick={() => setShowForm(true)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, fontSize: 13 }}>
          <Plus size={15} /> Add log
        </button>
      </div>

      {/* Filter */}
      {projects.length > 1 && (
        <div style={{ display: "flex", gap: 6, marginBottom: 16, flexWrap: "wrap" }}>
          <button onClick={() => setFilterProject("")} style={{ padding: "5px 12px", borderRadius: 20, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 500, background: !filterProject ? "var(--amber)" : "var(--border)", color: !filterProject ? "white" : "var(--text-2)" }}>All</button>
          {projects.map(p => (
            <button key={p.id} onClick={() => setFilterProject(String(p.id))} style={{ padding: "5px 12px", borderRadius: 20, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 500, background: filterProject === String(p.id) ? "var(--amber)" : "var(--border)", color: filterProject === String(p.id) ? "white" : "var(--text-2)" }}>
              {p.name.split(" ").slice(0, 2).join(" ")}
            </button>
          ))}
        </div>
      )}

      {/* Engineer filter */}
      {isManager && allUsers.filter(u => u.role === "engineer").length > 0 && (
        <select
          style={{ ...IS, maxWidth: 200, marginBottom: 16 }}
          value={filterEngineer}
          onChange={e => setFilterEngineer(e.target.value)}
        >
          <option value="">All engineers</option>
          {allUsers.filter(u => u.role === "engineer").map(u => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
      )}

      {/* Log list */}
      {logs.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-3)" }}>
          <BookOpen size={40} style={{ marginBottom: 12, opacity: 0.4 }} />
          <p>No diary entries yet</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {displayLogs.map(log => (
            <div key={log.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 16 }}>
              {/* Header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 14, color: "var(--text)" }}>{projectName(log.project_id)}</p>
                  <p style={{ fontSize: 12, color: "var(--text-2)", marginTop: 2 }}>
                    {new Date(log.log_date).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                  </p>
                </div>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <span style={{ fontSize: 12, color: "var(--text-2)" }}>{WEATHER_ICON[log.weather] || "🌤️"} {log.weather}</span>
                </div>
              </div>

              {/* Labor counts */}
              <div style={{ display: "flex", gap: 12, marginBottom: 12, padding: "8px 12px", background: "#F9FAFB", borderRadius: "var(--radius)" }}>
                <div style={{ textAlign: "center", flex: 1 }}>
                  <p style={{ fontSize: 18, fontWeight: 700, color: "var(--text)" }}>{log.workers_present || 0}</p>
                  <p style={{ fontSize: 10, color: "var(--text-3)", textTransform: "uppercase" }}>Total workers</p>
                </div>
                <div style={{ width: 1, background: "var(--border)" }} />
                <div style={{ textAlign: "center", flex: 1 }}>
                  <p style={{ fontSize: 18, fontWeight: 700, color: "var(--text)" }}>{log.company_labor || 0}</p>
                  <p style={{ fontSize: 10, color: "var(--text-3)", textTransform: "uppercase" }}>Company</p>
                </div>
                <div style={{ width: 1, background: "var(--border)" }} />
                <div style={{ textAlign: "center", flex: 1 }}>
                  <p style={{ fontSize: 18, fontWeight: 700, color: "var(--text)" }}>{log.contract_labor || 0}</p>
                  <p style={{ fontSize: 10, color: "var(--text-3)", textTransform: "uppercase" }}>Contract</p>
                </div>
              </div>

              {/* Work done */}
              <div style={{ marginBottom: log.plan_tomorrow || log.delays ? 10 : 0 }}>
                <p style={{ fontSize: 10, fontWeight: 600, color: "var(--text-3)", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.04em" }}>Work done today</p>
                <p style={{ fontSize: 13, color: "var(--text)", lineHeight: 1.6 }}>{log.work_done}</p>
              </div>

              {/* Plan tomorrow */}
              {log.plan_tomorrow && (
                <div style={{ marginTop: 10, padding: "8px 12px", background: "#EFF6FF", borderRadius: 6, borderLeft: "3px solid #2563EB" }}>
                  <p style={{ fontSize: 10, fontWeight: 600, color: "#2563EB", marginBottom: 2, textTransform: "uppercase" }}>Plan for tomorrow</p>
                  <p style={{ fontSize: 13, color: "var(--text)" }}>{log.plan_tomorrow}</p>
                </div>
              )}

              {/* Delays */}
              {log.delays && (
                <div style={{ marginTop: 8, padding: "8px 12px", background: "var(--red-bg)", borderRadius: 6, borderLeft: "3px solid var(--red)" }}>
                  <p style={{ fontSize: 10, fontWeight: 600, color: "var(--red)", marginBottom: 2, textTransform: "uppercase" }}>Delays / Issues</p>
                  <p style={{ fontSize: 13, color: "var(--text)" }}>{log.delays}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create modal */}
      {showForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480, maxHeight: "92vh", overflowY: "auto" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Daily Site Log</h2>
            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>

              <div><label style={LS}>Project *</label>
                <select style={IS} value={form.project_id} onChange={e => setForm({ ...form, project_id: e.target.value })} required>
                  <option value="">Select project</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div><label style={LS}>Date *</label>
                  <input style={IS} type="date" value={form.log_date} onChange={e => setForm({ ...form, log_date: e.target.value })} required /></div>
                <div><label style={LS}>Weather</label>
                  <select style={IS} value={form.weather} onChange={e => setForm({ ...form, weather: e.target.value })}>
                    {["Sunny", "Cloudy", "Overcast", "Rain", "Heavy rain", "Windy"].map(w => <option key={w}>{w}</option>)}
                  </select></div>
              </div>

              {/* Labor section */}
              <div style={{ padding: "12px", background: "#F9FAFB", borderRadius: "var(--radius)", border: "1px solid var(--border)" }}>
                <p style={{ fontSize: 11, fontWeight: 600, color: "var(--text-3)", marginBottom: 10, textTransform: "uppercase" }}>Labor on site</p>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                  <div><label style={LS}>Total workers</label>
                    <input style={IS} type="number" min="0" value={form.workers_present} onChange={e => setForm({ ...form, workers_present: e.target.value })} /></div>
                  <div><label style={LS}>Company labor</label>
                    <input style={IS} type="number" min="0" value={form.company_labor} onChange={e => setForm({ ...form, company_labor: e.target.value })} /></div>
                  <div><label style={LS}>Contract labor</label>
                    <input style={IS} type="number" min="0" value={form.contract_labor} onChange={e => setForm({ ...form, contract_labor: e.target.value })} /></div>
                </div>
              </div>

              <div><label style={LS}>Work done today *</label>
                <textarea style={{ ...IS, height: 80, resize: "none" }} placeholder="Describe the work completed today in detail..." value={form.work_done} onChange={e => setForm({ ...form, work_done: e.target.value })} required /></div>

              <div><label style={LS}>Plan for tomorrow</label>
                <textarea style={{ ...IS, height: 60, resize: "none" }} placeholder="What is planned for tomorrow..." value={form.plan_tomorrow} onChange={e => setForm({ ...form, plan_tomorrow: e.target.value })} /></div>

              <div><label style={LS}>Delays / issues</label>
                <textarea style={{ ...IS, height: 50, resize: "none" }} placeholder="Any delays or issues encountered today..." value={form.delays} onChange={e => setForm({ ...form, delays: e.target.value })} /></div>

              {error && (
                <div style={{ padding: "8px 12px", background: "var(--red-bg)", borderRadius: "var(--radius)", border: "1px solid #FCA5A5" }}>
                  <p style={{ fontSize: 12, color: "var(--red)" }}>{error}</p>
                </div>
              )}

              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" onClick={() => { setShowForm(false); setError(""); }} style={SecBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={PriBtn}>{saving ? "Saving..." : "Save log"}</button>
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