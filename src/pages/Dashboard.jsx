import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useAuthStore } from "../store/authStore";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from "recharts";
import {
  FolderKanban, AlertTriangle, CheckSquare, Clock,
  LogIn, LogOut, Timer, Calendar, Package, FileText, Wrench
} from "lucide-react";

const PIE_COLORS = ["#D97706", "#2563EB", "#DC2626", "#059669", "#7C3AED"];
const STATUS_COLORS = { active: "#059669", on_hold: "#D97706", critical: "#DC2626", review: "#2563EB", completed: "#6B7280" };
const SEV_COLORS = { high: ["#FEF2F2", "#DC2626"], medium: ["#FFFBEB", "#D97706"], low: ["#EFF6FF", "#2563EB"], critical: ["#FEF2F2", "#7C2D2D"] };
const TASK_STATUS_COLOR = {
  not_started: { bg: "#F3F4F6", color: "#6B7280" },
  in_progress: { bg: "#EFF6FF", color: "#2563EB" },
  completed: { bg: "#ECFDF5", color: "#059669" },
  blocked: { bg: "#FEF2F2", color: "#DC2626" },
};

function KpiCard({ label, value, icon: Icon, color, bg, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: "var(--surface)", border: "1px solid var(--border)",
        borderRadius: "var(--radius-lg)", padding: "14px 16px",
        display: "flex", alignItems: "center", gap: 14,
        cursor: onClick ? "pointer" : "default",
        transition: "box-shadow 0.15s",
      }}
      onMouseEnter={e => { if (onClick) e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.08)"; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = "none"; }}
    >
      <div style={{ width: 42, height: 42, borderRadius: 10, background: bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <Icon size={20} color={color} />
      </div>
      <div>
        <div style={{ fontSize: 22, fontWeight: 700, color: "var(--text)", lineHeight: 1.2 }}>{value ?? "—"}</div>
        <div style={{ fontSize: 12, color: "var(--text-2)", marginTop: 1 }}>{label}</div>
      </div>
    </div>
  );
}

function SectionTitle({ title, seeMorePath, navigate }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
      <p style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>{title}</p>
      {seeMorePath && navigate && (
        <button
          onClick={() => navigate(seeMorePath)}
          style={{ fontSize: 12, color: "var(--amber)", fontWeight: 600, background: "none", border: "none", cursor: "pointer", padding: 0 }}
        >
          See more →
        </button>
      )}
    </div>
  );
}

function Card({ children, style = {} }) {
  return (
    <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 16, ...style }}>
      {children}
    </div>
  );
}

function fmtHours(h) {
  if (!h) return "—";
  const hrs = Math.floor(h);
  const mins = Math.round((h - hrs) * 60);
  return `${hrs}h ${mins}m`;
}

// ── ENGINEER DASHBOARD ──────────────────────────────────────
function EngineerDashboard({ user }) {
  const [tasks, setTasks] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [clockStatus, setClockStatus] = useState({ clocked_in: false });
  const [projects, setProjects] = useState([]);
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clocking, setClocking] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      api.getTasks({}),
      api.getAttendance({}),
      api.getAttendanceStatus(),
      api.getProjects(),
      api.getIssues({}),
    ]).then(([t, a, s, p, i]) => {
      setTasks(t.data);
      setAttendance(a.data.slice(0, 7));
      setClockStatus(s.data);
      setProjects(p.data);
      setIssues(i.data.filter(x => x.status === "open"));
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  async function handleClockToggle() {
    setClocking(true);
    try {
      const pid = clockStatus.project_id || (projects[0]?.id || null);
      await api.clockToggle({ project_id: pid });
      const s = await api.getAttendanceStatus();
      setClockStatus(s.data);
      const a = await api.getAttendance({});
      setAttendance(a.data.slice(0, 7));
    } catch (e) { console.error(e); }
    finally { setClocking(false); }
  }

  const myTasks = tasks.filter(t => !t.parent_task_id);
  const inProgress = myTasks.filter(t => t.status === "in_progress").length;
  const completed = myTasks.filter(t => t.status === "completed").length;
  const blocked = myTasks.filter(t => t.status === "blocked").length;
  const notStarted = myTasks.filter(t => t.status === "not_started").length;
  const totalHours = attendance.reduce((s, r) => s + (r.working_hours || 0), 0);
  const daysPresent = attendance.filter(r => r.clock_in).length;

  const projectName = (id) => projects.find(p => p.id === id)?.name || `Project ${id}`;

  if (loading) return <div style={{ textAlign: "center", paddingTop: 60, color: "var(--text-2)" }}>Loading…</div>;

  return (
    <div>
      {/* Header + Clock toggle */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text)" }}>
            Good {greeting()}, {user.name.split(" ")[0]} 👋
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 2 }}>
            {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
          </p>
        </div>
        <button
          onClick={handleClockToggle}
          disabled={clocking}
          style={{
            display: "flex", alignItems: "center", gap: 6,
            padding: "10px 20px", fontWeight: 700, fontSize: 13,
            background: clockStatus.clocked_in ? "#EF4444" : "var(--amber)",
            color: "white", border: "none", borderRadius: "var(--radius)",
            cursor: "pointer", opacity: clocking ? 0.7 : 1,
          }}
        >
          {clockStatus.clocked_in
            ? <><LogOut size={15} /> Clock Out</>
            : <><LogIn size={15} /> Clock In</>}
        </button>
      </div>

      {/* Active clock banner */}
      {clockStatus.clocked_in && (
        <div style={{
          background: "#ECFDF5", border: "1px solid #6EE7B7",
          borderRadius: "var(--radius-lg)", padding: "10px 16px",
          marginBottom: 20, display: "flex", alignItems: "center", gap: 8,
        }}>
          <Timer size={15} color="#059669" />
          <span style={{ fontSize: 13, color: "#065F46", fontWeight: 600 }}>
            Clocked in since {new Date(clockStatus.clock_in).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })}
            {clockStatus.project_id ? ` · ${projectName(clockStatus.project_id)}` : ""}
          </span>
        </div>
      )}

      {/* KPI row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 16 }}>
        <KpiCard label="Assigned Projects" value={projects.length} icon={FolderKanban} color="#D97706" bg="#FFFBEB" />
        <KpiCard label="Tasks In Progress" value={inProgress} icon={Clock} color="#2563EB" bg="#EFF6FF" />
        <KpiCard label="Tasks Completed" value={completed} icon={CheckSquare} color="#059669" bg="#ECFDF5" />
        <KpiCard label="Days Present (30 days)" value={daysPresent} icon={Calendar} color="#7C3AED" bg="#F5F3FF" />
      </div>

      {/* Blocked tasks alert */}
      {blocked > 0 && (
        <div style={{
          background: "#FEF2F2", border: "1px solid #FECACA",
          borderRadius: "var(--radius-lg)", padding: "10px 16px",
          marginBottom: 16, display: "flex", alignItems: "center", gap: 8,
        }}>
          <AlertTriangle size={15} color="#DC2626" />
          <span style={{ fontSize: 13, color: "#DC2626", fontWeight: 600 }}>
            {blocked} task{blocked > 1 ? "s are" : " is"} blocked — requires immediate attention
          </span>
        </div>
      )}

      {/* Task summary mini-stats */}
      {myTasks.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: 16 }}>
          {[
            { label: "Not Started", value: notStarted, color: "#6B7280", bg: "#F3F4F6" },
            { label: "In Progress", value: inProgress, color: "#2563EB", bg: "#EFF6FF" },
            { label: "Completed", value: completed, color: "#059669", bg: "#ECFDF5" },
            { label: "Blocked", value: blocked, color: "#DC2626", bg: "#FEF2F2" },
          ].map(s => (
            <div key={s.label} style={{ background: s.bg, borderRadius: "var(--radius)", padding: "10px 12px", textAlign: "center" }}>
              <p style={{ fontSize: 20, fontWeight: 700, color: s.color }}>{s.value}</p>
              <p style={{ fontSize: 11, color: s.color, opacity: 0.8, marginTop: 2 }}>{s.label}</p>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        {/* My Tasks */}
        <Card>
          <SectionTitle title="My Tasks" seeMorePath="/tasks" navigate={navigate} />
          {myTasks.length === 0
            ? <p style={{ fontSize: 13, color: "var(--text-3)" }}>No tasks assigned yet</p>
            : myTasks.slice(0, 4).map(t => {
              const sc = TASK_STATUS_COLOR[t.status] || TASK_STATUS_COLOR.not_started;
              return (
                <div key={t.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 13, fontWeight: 500, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {t.title}
                    </p>
                    <p style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>
                      {projectName(t.project_id)}
                      {t.due_date && ` · Due ${new Date(t.due_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}
                    </p>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0, marginLeft: 8 }}>
                    {t.progress > 0 && <span style={{ fontSize: 11, color: "var(--text-2)" }}>{t.progress}%</span>}
                    <span style={{ fontSize: 10, fontWeight: 600, padding: "2px 7px", borderRadius: 10, background: sc.bg, color: sc.color }}>
                      {t.status.replace(/_/g, " ")}
                    </span>
                  </div>
                </div>
              );
            })
          }
        </Card>

        {/* Recent Attendance */}
        <Card>
          <SectionTitle title="Recent Attendance" seeMorePath="/attendance" navigate={navigate} />
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
            <span style={{ fontSize: 12, color: "var(--text-2)" }}>
              Total hrs: <strong style={{ color: "#6366F1" }}>{fmtHours(totalHours)}</strong>
            </span>
            <span style={{ fontSize: 12, color: "var(--text-2)" }}>
              Daily avg: <strong style={{ color: "#6366F1" }}>{fmtHours(daysPresent > 0 ? totalHours / daysPresent : 0)}</strong>
            </span>
          </div>
          {attendance.length === 0
            ? <p style={{ fontSize: 13, color: "var(--text-3)" }}>No attendance records yet</p>
            : attendance.slice(0, 4).map(r => (
              <div key={r.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "7px 0", borderBottom: "1px solid var(--border)" }}>
                <div>
                  <p style={{ fontSize: 12, fontWeight: 600, color: "var(--text)" }}>
                    {new Date(r.log_date).toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short" })}
                  </p>
                  <p style={{ fontSize: 11, color: "var(--text-3)" }}>
                    {r.clock_in ? new Date(r.clock_in).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }) : "—"}
                    {r.clock_out
                      ? ` → ${new Date(r.clock_out).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })}`
                      : <span style={{ color: "#059669", fontWeight: 600 }}> · Active</span>}
                  </p>
                </div>
                <span style={{ fontSize: 12, fontWeight: 600, color: r.working_hours ? "#6366F1" : "var(--text-3)" }}>
                  {fmtHours(r.working_hours)}
                </span>
              </div>
            ))
          }
        </Card>
      </div>

      {/* My Projects + Open Issues */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Card>
          <SectionTitle title="My Projects" seeMorePath="/projects" navigate={navigate} />
          {projects.length === 0
            ? <p style={{ fontSize: 13, color: "var(--text-3)" }}>No projects assigned</p>
            : projects.slice(0, 4).map(p => (
              <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: "1px solid var(--border)" }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: p.color || "#D97706", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                  {p.name.charAt(0)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 13, fontWeight: 500, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</p>
                  <p style={{ fontSize: 11, color: "var(--text-3)" }}>{p.client}</p>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <p style={{ fontSize: 12, fontWeight: 600, color: "var(--text)" }}>{p.progress}%</p>
                  <div style={{ width: 48, height: 3, background: "#F3F4F6", borderRadius: 2, marginTop: 3 }}>
                    <div style={{ width: `${p.progress}%`, height: "100%", background: "var(--amber)", borderRadius: 2 }} />
                  </div>
                </div>
              </div>
            ))
          }
        </Card>

        <Card>
          <SectionTitle title="Open Issues" seeMorePath="/issues" navigate={navigate} />
          {issues.length === 0
            ? <p style={{ fontSize: 13, color: "var(--text-3)" }}>No open issues 🎉</p>
            : issues.slice(0, 4).map(issue => {
              const sev = SEV_COLORS[issue.severity] || ["#F9FAFB", "#6B7280"];
              return (
                <div key={issue.id} style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
                  <span style={{ fontSize: 10, fontWeight: 600, padding: "2px 6px", borderRadius: 8, background: sev[0], color: sev[1], flexShrink: 0, marginTop: 2 }}>
                    {issue.severity}
                  </span>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 500, color: "var(--text)" }}>{issue.title}</p>
                    <p style={{ fontSize: 11, color: "var(--text-3)" }}>{projectName(issue.project_id)}</p>
                  </div>
                </div>
              );
            })
          }
        </Card>
      </div>
    </div>
  );
}

// ── MANAGER / OWNER DASHBOARD ───────────────────────────────
function ManagerDashboard({ user }) {
  const [stats, setStats] = useState(null);
  const [projects, setProjects] = useState([]);
  const [issues, setIssues] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [indents, setIndents] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      api.dashboard(),
      api.getProjects(),
      api.getIssues({ status: "open" }),
      api.getTasks({ main_only: true }),
      api.getIndents({ status: "pending" }),
    ]).then(([s, p, i, t, ind]) => {
      setStats(s.data);
      setProjects(p.data);
      setIssues(i.data.slice(0, 5));
      setTasks(t.data.slice(0, 6));
      setIndents(ind.data.slice(0, 5));
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const projectName = (id) => projects.find(p => p.id === id)?.name || `Project ${id}`;
  const pieData = projects.map((p, i) => ({
    name: p.name.split(" ").slice(0, 2).join(" "),
    value: p.progress || 0,
    color: PIE_COLORS[i % PIE_COLORS.length],
  }));

  const overdueCount = tasks.filter(t => t.due_date && new Date(t.due_date) < new Date() && t.status !== "completed").length;
  const blockedCount = tasks.filter(t => t.status === "blocked").length;
  const completedCount = tasks.filter(t => t.status === "completed").length;

  if (loading) return <div style={{ textAlign: "center", paddingTop: 60, color: "var(--text-2)" }}>Loading…</div>;

  const kpis = stats ? [
    { label: "Active Projects", value: stats.active_projects, icon: FolderKanban, color: "#D97706", bg: "#FFFBEB", path: "/projects" },
    { label: "Open Issues", value: stats.open_issues, icon: AlertTriangle, color: "#DC2626", bg: "#FEF2F2", path: "/issues" },
    { label: "Tasks Due Today", value: stats.tasks_due_today, icon: CheckSquare, color: "#059669", bg: "#ECFDF5", path: "/tasks" },
    { label: "Overdue Tasks", value: stats.tasks_overdue, icon: Clock, color: "#EA580C", bg: "#FFF7ED", path: "/tasks" },
    { label: "Pending Indents", value: stats.pending_indents, icon: Package, color: "#7C3AED", bg: "#F5F3FF", path: "/indents" },
  ] : [];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text)" }}>
          Good {greeting()}, {user.name.split(" ")[0]} 👋
        </h1>
        <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 2 }}>
          {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} · AmbitBuilder Live Overview
        </p>
      </div>

      {/* KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 20 }}>
        {kpis.map(k => <KpiCard key={k.label} {...k} onClick={() => navigate(k.path)} />)}
      </div>

      {/* Alerts */}
      {(blockedCount > 0 || overdueCount > 0) && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
          {overdueCount > 0 && (
            <div style={{ background: "#FFF7ED", border: "1px solid #FED7AA", borderRadius: "var(--radius-lg)", padding: "10px 16px", display: "flex", alignItems: "center", gap: 8 }}>
              <AlertTriangle size={15} color="#EA580C" />
              <span style={{ fontSize: 13, color: "#EA580C", fontWeight: 600 }}>
                {overdueCount} overdue task{overdueCount > 1 ? "s" : ""} — past due date
              </span>
            </div>
          )}
          {blockedCount > 0 && (
            <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "var(--radius-lg)", padding: "10px 16px", display: "flex", alignItems: "center", gap: 8 }}>
              <AlertTriangle size={15} color="#DC2626" />
              <span style={{ fontSize: 13, color: "#DC2626", fontWeight: 600 }}>
                {blockedCount} blocked task{blockedCount > 1 ? "s" : ""} — requires immediate attention
              </span>
            </div>
          )}
        </div>
      )}

      {/* Charts — two pie charts side by side */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>

        {/* Project Progress — donut per project with progress gradient colors */}
        <Card>
          <SectionTitle title="Project Progress" />
          <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 4 }}>
            {projects.map((p, i) => {
              // Progress-based color: red → amber → green
              const prog = p.progress || 0;
              const fillColor = prog >= 70 ? "#059669" : prog >= 40 ? "#D97706" : "#DC2626";
              const bgColor = prog >= 70 ? "#ECFDF5" : prog >= 40 ? "#FFFBEB" : "#FEF2F2";
              return (
                <div key={p.id}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "70%" }}>
                      {p.name}
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: fillColor }}>{prog}%</span>
                  </div>
                  {/* Progress bar with gradient fill */}
                  <div style={{ height: 8, background: bgColor, borderRadius: 6, overflow: "hidden" }}>
                    <div style={{
                      width: `${prog}%`, height: "100%", borderRadius: 6,
                      background: `linear-gradient(90deg, ${fillColor}99, ${fillColor})`,
                      transition: "width 0.4s ease",
                    }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Overall Progress — donut with progress-grade colors */}
        <Card>
          <SectionTitle title="Overall Progress" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginTop: 8 }}>
            {projects.slice(0, 4).map((p) => {
              const prog = p.progress || 0;
              const color = prog >= 70 ? "#059669" : prog >= 40 ? "#D97706" : "#DC2626";
              const trackCol = prog >= 70 ? "#ECFDF5" : prog >= 40 ? "#FFFBEB" : "#FEF2F2";
              const label = prog >= 70 ? "On track" : prog >= 40 ? "In progress" : "Not started";
              const labelCol = prog >= 70 ? "#059669" : prog >= 40 ? "#D97706" : "#6B7280";

              // SVG donut math
              const r = 28;
              const circ = 2 * Math.PI * r;
              const filled = (prog / 100) * circ;
              const remaining = circ - filled;

              return (
                <div key={p.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                  {/* Mini donut */}
                  <div style={{ position: "relative", width: 72, height: 72 }}>
                    <svg width="72" height="72" viewBox="0 0 72 72">
                      {/* Track */}
                      <circle
                        cx="36" cy="36" r={r}
                        fill="none"
                        stroke={trackCol}
                        strokeWidth="8"
                      />
                      {/* Progress arc */}
                      <circle
                        cx="36" cy="36" r={r}
                        fill="none"
                        stroke={prog > 0 ? color : "#E5E7EB"}
                        strokeWidth="8"
                        strokeDasharray={`${prog > 0 ? filled : 4} ${prog > 0 ? remaining : circ - 4}`}
                        strokeDashoffset={circ / 4}
                        strokeLinecap="round"
                        style={{ transition: "stroke-dasharray 0.5s ease" }}
                      />
                    </svg>
                    {/* Center % text */}
                    <div style={{
                      position: "absolute", inset: 0,
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: prog > 0 ? color : "#9CA3AF" }}>
                        {prog}%
                      </span>
                    </div>
                  </div>

                  {/* Project name */}
                  <p style={{
                    fontSize: 11, fontWeight: 600, color: "var(--text)",
                    textAlign: "center", lineHeight: 1.3,
                    maxWidth: 90, overflow: "hidden",
                    display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical",
                  }}>
                    {p.name}
                  </p>

                  {/* Status badge */}
                  <span style={{
                    fontSize: 10, fontWeight: 600,
                    padding: "2px 8px", borderRadius: 8,
                    background: trackCol, color: labelCol,
                  }}>
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        {/* Active Projects */}
        <Card>
          <SectionTitle title="Active Projects" seeMorePath="/projects" navigate={navigate} />
          {projects.filter(p => p.status === "active").slice(0, 4).map(p => (
            <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: "1px solid var(--border)" }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: STATUS_COLORS[p.status], flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, fontWeight: 500, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</p>
                <p style={{ fontSize: 11, color: "var(--text-3)" }}>{p.client}</p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                <div style={{ width: 56, height: 4, background: "#F3F4F6", borderRadius: 2 }}>
                  <div style={{ width: `${p.progress}%`, height: "100%", borderRadius: 2, background: STATUS_COLORS[p.status] }} />
                </div>
                <span style={{ fontSize: 11, color: "var(--text-2)", minWidth: 28, textAlign: "right" }}>{p.progress}%</span>
              </div>
            </div>
          ))}
        </Card>

        {/* Open Issues */}
        <Card>
          <SectionTitle title="Open Issues" seeMorePath="/issues" navigate={navigate} />
          {issues.length === 0
            ? <p style={{ fontSize: 13, color: "var(--text-3)" }}>No open issues 🎉</p>
            : issues.slice(0, 4).map(issue => {
              const sev = SEV_COLORS[issue.severity] || ["#F9FAFB", "#6B7280"];
              return (
                <div key={issue.id} style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
                  <span style={{ fontSize: 10, fontWeight: 600, padding: "2px 6px", borderRadius: 8, background: sev[0], color: sev[1], flexShrink: 0, marginTop: 2 }}>
                    {issue.severity}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 13, fontWeight: 500, color: "var(--text)" }}>{issue.title}</p>
                    <p style={{ fontSize: 11, color: "var(--text-3)" }}>{projectName(issue.project_id)}</p>
                  </div>
                </div>
              );
            })
          }
        </Card>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        {/* Recent Tasks */}
        <Card>
          <SectionTitle title="Recent Tasks" seeMorePath="/tasks" navigate={navigate} />
          <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            {[
              { label: "Overdue Tasks", value: overdueCount, color: "#DC2626", bg: "#FEF2F2" },
              { label: "Blocked Tasks", value: blockedCount, color: "#EA580C", bg: "#FFF7ED" },
              { label: "Tasks Done", value: completedCount, color: "#059669", bg: "#ECFDF5" },
            ].map(s => (
              <div key={s.label} style={{ flex: 1, background: s.bg, borderRadius: "var(--radius)", padding: "8px 10px", textAlign: "center" }}>
                <p style={{ fontSize: 18, fontWeight: 700, color: s.color }}>{s.value}</p>
                <p style={{ fontSize: 10, color: s.color, opacity: 0.85, marginTop: 2 }}>{s.label}</p>
              </div>
            ))}
          </div>
          {tasks.slice(0, 4).map(t => {
            const sc = TASK_STATUS_COLOR[t.status] || TASK_STATUS_COLOR.not_started;
            return (
              <div key={t.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "7px 0", borderBottom: "1px solid var(--border)" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 13, fontWeight: 500, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.title}</p>
                  <p style={{ fontSize: 11, color: "var(--text-3)" }}>
                    {projectName(t.project_id)}
                    {t.due_date && ` · Due ${new Date(t.due_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}
                  </p>
                </div>
                <span style={{ fontSize: 10, fontWeight: 600, padding: "2px 7px", borderRadius: 10, background: sc.bg, color: sc.color, flexShrink: 0, marginLeft: 8 }}>
                  {t.status.replace(/_/g, " ")}
                </span>
              </div>
            );
          })}
        </Card>

        {/* Pending Indents */}
        <Card>
          <SectionTitle title="Pending Indents" seeMorePath="/indents" navigate={navigate} />
          {indents.length === 0
            ? <p style={{ fontSize: 13, color: "var(--text-3)" }}>No pending indents</p>
            : indents.slice(0, 4).map(ind => (
              <div key={ind.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: "#FFFBEB", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <Wrench size={15} color="#D97706" />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 13, fontWeight: 500, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{ind.material_name}</p>
                  <p style={{ fontSize: 11, color: "var(--text-3)" }}>{projectName(ind.project_id)} · {ind.quantity} {ind.unit}</p>
                </div>
                <span style={{
                  fontSize: 10, fontWeight: 600, padding: "2px 6px", borderRadius: 8, flexShrink: 0,
                  background: ind.urgency === "critical" ? "#FEF2F2" : ind.urgency === "urgent" ? "#FFF7ED" : "#F3F4F6",
                  color: ind.urgency === "critical" ? "#DC2626" : ind.urgency === "urgent" ? "#EA580C" : "#6B7280",
                }}>
                  {ind.urgency}
                </span>
              </div>
            ))
          }
        </Card>
      </div>
    </div>
  );
}

// ── Greeting helper ─────────────────────────────────────────
function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

// ── Root ────────────────────────────────────────────────────
export default function Dashboard() {
  const { user } = useAuthStore();
  if (!user) return null;
  return user.role === "engineer"
    ? <EngineerDashboard user={user} />
    : <ManagerDashboard user={user} />;
}