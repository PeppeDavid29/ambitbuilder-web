import { useState, useEffect } from "react";
import { api } from "../api/client";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, Legend, PieChart, Pie, Cell,
} from "recharts";
import { Download, FileText, TrendingUp, AlertTriangle, Users, DollarSign } from "lucide-react";

const PIE_COLORS = ["#D97706", "#2563EB", "#DC2626", "#059669", "#7C3AED", "#EA580C"];

function downloadCSV(data, filename) {
  if (!data.length) return;
  const keys = Object.keys(data[0]);
  const rows = [keys.join(","), ...data.map(r => keys.map(k => `"${r[k] ?? ""}"`).join(","))];
  const blob = new Blob([rows.join("\n")], { type: "text/csv" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export default function Reports() {
  const [projects,  setProjects]  = useState([]);
  const [tasks,     setTasks]     = useState([]);
  const [workers,   setWorkers]   = useState([]);
  const [issues,    setIssues]    = useState([]);
  const [budget,    setBudget]    = useState([]);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    Promise.all([
      api.getProjects(),
      api.getTasks(),
      api.getWorkers(),
      api.getIssues(),
      api.getBudgetSummary(),
    ]).then(([p, t, w, i, b]) => {
      setProjects(p.data); setTasks(t.data); setWorkers(w.data);
      setIssues(i.data); setBudget(b.data);
    }).catch(console.error);
  }, []);

  // Derived stats
  const tasksByStatus = ["pending","in_progress","done","blocked"].map(s => ({
    name: s.replace("_"," "), value: tasks.filter(t => t.status === s).length,
  }));

  const tasksByPriority = ["low","medium","high","critical"].map(p => ({
    name: p, value: tasks.filter(t => t.priority === p).length,
  }));

  const issuesBySeverity = ["low","medium","high"].map(s => ({
    name: s, open: issues.filter(i => i.severity === s && i.status === "open").length,
    resolved: issues.filter(i => i.severity === s && i.status === "resolved").length,
  }));

  const projectProgress = projects.map(p => ({ name: p.name.split(" ").slice(0,2).join(" "), progress: p.progress, budget: p.budget ? Math.round(p.budget/1_000_000) : 0, spent: p.spent ? Math.round(p.spent/1_000_000) : 0 }));

  const TABS = ["overview","projects","tasks","budget","workforce"];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700 }}>Reports</h1>
          <p style={{ fontSize: 13, color: "#6B7280", marginTop: 2 }}>Analytics & data export</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-sm" onClick={() => downloadCSV(projects.map(p=>({Name:p.name,Client:p.client,Status:p.status,Progress:`${p.progress}%`,Budget:p.budget,Spent:p.spent,Location:p.site_location})), "ambitbuilder_projects.csv")}>
            <Download size={13} /> Export Projects
          </button>
          <button className="btn btn-sm" onClick={() => downloadCSV(tasks.map(t=>({Title:t.title,Status:t.status,Priority:t.priority,DueDate:t.due_date,CompletedAt:t.completed_at})), "ambitbuilder_tasks.csv")}>
            <Download size={13} /> Export Tasks
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => downloadCSV(budget.map(b=>({Project:b.project_name,Planned:b.total_planned,Actual:b.total_actual,Variance:b.variance,VariancePct:`${b.variance_pct}%`})), "ambitbuilder_budget.csv")}>
            <Download size={13} /> Export Budget
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid #E5E7EB", marginBottom: 20 }}>
        {TABS.map(t => (
          <button key={t} onClick={() => setActiveTab(t)}
            style={{ padding: "8px 16px", border: "none", background: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: activeTab === t ? 600 : 400, color: activeTab === t ? "#D97706" : "#6B7280", borderBottom: activeTab === t ? "2px solid #D97706" : "2px solid transparent", marginBottom: -1, textTransform: "capitalize" }}>
            {t}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === "overview" && (
        <div>
          {/* Summary KPIs */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 12, marginBottom: 20 }}>
            {[
              { label: "Total Projects",  value: projects.length,                  icon: FileText,    color: "#D97706", bg: "#FFFBEB" },
              { label: "Task Completion", value: `${tasks.length ? Math.round(tasks.filter(t=>t.status==="done").length/tasks.length*100) : 0}%`, icon: TrendingUp, color: "#059669", bg: "#ECFDF5" },
              { label: "Open Issues",     value: issues.filter(i=>i.status==="open").length, icon: AlertTriangle, color: "#DC2626", bg: "#FEF2F2" },
              { label: "Workers On-site", value: workers.filter(w=>w.is_onsite).length, icon: Users, color: "#2563EB", bg: "#EFF6FF" },
            ].map(k => (
              <div key={k.label} className="card card-sm" style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: k.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <k.icon size={18} color={k.color} />
                </div>
                <div>
                  <div style={{ fontSize: 22, fontWeight: 700 }}>{k.value}</div>
                  <div style={{ fontSize: 11, color: "#6B7280" }}>{k.label}</div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div className="card">
              <div style={{ fontWeight: 600, marginBottom: 16 }}>Tasks by Status</div>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={tasksByStatus} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({name,value})=>`${name} (${value})`} labelLine={false}>
                    {tasksByStatus.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <div style={{ fontWeight: 600, marginBottom: 16 }}>Issues by Severity</div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={issuesBySeverity} margin={{ left: -20 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="open" fill="#DC2626" radius={[3,3,0,0]} />
                  <Bar dataKey="resolved" fill="#059669" radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Projects Tab */}
      {activeTab === "projects" && (
        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 600, marginBottom: 16 }}>Project Progress (%)</div>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={projectProgress} margin={{ left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} domain={[0,100]} />
                <Tooltip formatter={v => `${v}%`} />
                <Bar dataKey="progress" fill="#D97706" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="card">
            <div style={{ fontWeight: 600, marginBottom: 16 }}>Budget vs Spend (₹ millions)</div>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={projectProgress} margin={{ left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={v => `₹${v}M`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="budget" name="Budget" fill="#93C5FD" radius={[4,4,0,0]} />
                <Bar dataKey="spent"  name="Spent"  fill="#D97706" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Tasks Tab */}
      {activeTab === "tasks" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            <div className="card">
              <div style={{ fontWeight: 600, marginBottom: 16 }}>Tasks by Status</div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={tasksByStatus} margin={{ left: -20 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#D97706" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <div style={{ fontWeight: 600, marginBottom: 16 }}>Tasks by Priority</div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={tasksByPriority} margin={{ left: -20 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" radius={[4,4,0,0]}>
                    {tasksByPriority.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", fontWeight: 600, borderBottom: "1px solid #E5E7EB" }}>All Tasks</div>
            <table>
              <thead><tr><th>Title</th><th>Status</th><th>Priority</th><th>Due date</th><th>Completed</th></tr></thead>
              <tbody>
                {tasks.map(t => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 500 }}>{t.title}</td>
                    <td><span className={`badge badge-${t.status === "done" ? "green" : t.status === "blocked" ? "red" : "blue"}`}>{t.status.replace("_"," ")}</span></td>
                    <td><span className={`badge badge-${t.priority === "critical" || t.priority === "high" ? "red" : t.priority === "medium" ? "yellow" : "blue"}`}>{t.priority}</span></td>
                    <td style={{ fontSize: 12, color: "#6B7280" }}>{t.due_date ? new Date(t.due_date).toLocaleDateString("en-GB", { day:"numeric", month:"short" }) : "—"}</td>
                    <td style={{ fontSize: 12, color: "#6B7280" }}>{t.completed_at ? new Date(t.completed_at).toLocaleDateString("en-GB", { day:"numeric", month:"short" }) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Budget Tab */}
      {activeTab === "budget" && (
        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 600, marginBottom: 16 }}>Budget Variance by Project</div>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={budget.map(b => ({ name: b.project_name.split(" ").slice(0,2).join(" "), planned: Math.round(b.total_planned/1e6), actual: Math.round(b.total_actual/1e6), variance: Math.round(b.variance/1e6) }))} margin={{ left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} unit="M" />
                <Tooltip formatter={v => `₹${v}M`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="planned" name="Planned" fill="#93C5FD" radius={[4,4,0,0]} />
                <Bar dataKey="actual"  name="Actual"  fill="#D97706" radius={[4,4,0,0]} />
                <Bar dataKey="variance" name="Variance" fill={v => v > 0 ? "#DC2626" : "#059669"} radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <table>
              <thead><tr><th>Project</th><th>Planned (₹)</th><th>Actual (₹)</th><th>Variance</th><th>Status</th></tr></thead>
              <tbody>
                {budget.map(b => (
                  <tr key={b.project_id}>
                    <td style={{ fontWeight: 500 }}>{b.project_name}</td>
                    <td>₹{Number(b.total_planned).toLocaleString("en-IN")}</td>
                    <td>₹{Number(b.total_actual).toLocaleString("en-IN")}</td>
                    <td style={{ fontWeight: 600, color: b.variance > 0 ? "#DC2626" : "#059669" }}>
                      {b.variance > 0 ? "+" : ""}₹{Math.abs(b.variance).toLocaleString("en-IN")}
                      <span style={{ fontSize: 11, fontWeight: 400, marginLeft: 4, color: "#6B7280" }}>({b.variance_pct > 0 ? "+" : ""}{b.variance_pct}%)</span>
                    </td>
                    <td><span className="badge" style={{ background: b.variance > 0 ? "#FEF2F2" : "#ECFDF5", color: b.variance > 0 ? "#DC2626" : "#059669" }}>{b.variance > 0 ? "Over budget" : "On track"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Workforce Tab */}
      {activeTab === "workforce" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 12, marginBottom: 20 }}>
            {[
              { label: "Total Workers",  value: workers.length,                          color: "#111827", bg: "#F9FAFB" },
              { label: "On-site Today",  value: workers.filter(w=>w.is_onsite).length,   color: "#059669", bg: "#ECFDF5" },
              { label: "Off-site",       value: workers.filter(w=>!w.is_onsite).length,  color: "#6B7280", bg: "#F3F4F6" },
            ].map(m => (
              <div key={m.label} className="card card-sm" style={{ background: m.bg }}>
                <div style={{ fontSize: 11, color: "#6B7280", marginBottom: 4 }}>{m.label}</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: m.color }}>{m.value}</div>
              </div>
            ))}
          </div>
          <div className="card" style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 600, marginBottom: 16 }}>Workers by Role</div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart
                data={[...new Set(workers.map(w => w.role ?? "Unassigned"))].map(role => ({ role, count: workers.filter(w => (w.role ?? "Unassigned") === role).length }))}
                margin={{ left: -20 }}>
                <XAxis dataKey="role" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <table>
              <thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Phone</th><th>Certification</th><th>Daily Rate</th></tr></thead>
              <tbody>
                {workers.map(w => (
                  <tr key={w.id}>
                    <td style={{ fontWeight: 500 }}>{w.name}</td>
                    <td style={{ color: "#6B7280" }}>{w.role ?? "—"}</td>
                    <td><span className="badge" style={{ background: w.is_onsite ? "#ECFDF5" : "#F3F4F6", color: w.is_onsite ? "#059669" : "#6B7280" }}>{w.is_onsite ? "On-site" : "Off-site"}</span></td>
                    <td style={{ fontSize: 12, color: "#6B7280" }}>{w.phone ?? "—"}</td>
                    <td style={{ fontSize: 12, color: "#6B7280" }}>{w.certification ?? "—"}</td>
                    <td style={{ fontSize: 12 }}>{w.daily_rate ? `₹${Number(w.daily_rate).toLocaleString("en-IN")}` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
