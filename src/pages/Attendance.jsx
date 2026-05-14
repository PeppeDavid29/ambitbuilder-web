import { useEffect, useState, useCallback } from "react";
import { api } from "../api/client";
import { useAuthStore } from "../store/authStore";
import { UserCheck, Clock, LogIn, LogOut, Calendar, Timer } from "lucide-react";

function fmt(dt) {
  if (!dt) return "—";
  return new Date(dt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
}
function fmtDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function fmtHours(h) {
  if (h == null || h === 0) return "—";
  const hrs = Math.floor(h);
  const mins = Math.round((h - hrs) * 60);
  return `${hrs}h ${mins}m`;
}

function LiveDuration({ clockIn }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);
  const diffH = (now - new Date(clockIn)) / 3600000;
  return <span>{fmtHours(diffH)} ●</span>;
}

export default function Attendance() {
  const { user } = useAuthStore();
  const isEngineer = user?.role === "engineer";
  const isManager = user?.role === "owner" || user?.role === "manager";

  const [records, setRecords] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clockStatus, setClockStatus] = useState({ clocked_in: false });
  const [clocking, setClocking] = useState(false);
  const [showClockModal, setShowClockModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState("");
  const [error, setError] = useState("");

  const [filterEngineer, setFilterEngineer] = useState("");
  const [filterProject, setFilterProject] = useState("");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (isManager) {
        if (filterEngineer) params.engineer_id = filterEngineer;
        if (filterProject) params.project_id = filterProject;
        if (filterFrom) params.from_date = filterFrom;
        if (filterTo) params.to_date = filterTo;
      }
      const [aRes, pRes] = await Promise.all([
        api.getAttendance(params),
        api.getProjects(),
      ]);
      setRecords(aRes.data);
      setProjects(pRes.data);

      if (isEngineer) {
        try {
          const sRes = await api.getAttendanceStatus();
          setClockStatus(sRes.data);
        } catch { /* skip */ }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [isEngineer, isManager, filterEngineer, filterProject, filterFrom, filterTo]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  function openClockModal() {
    if (projects.length >= 1) setSelectedProject(String(projects[0].id));
    else setSelectedProject("");
    setError("");
    setShowClockModal(true);
  }

  async function handleClock() {
    setClocking(true); setError("");
    try {
      await api.clockToggle({
        project_id: selectedProject ? Number(selectedProject) : null,
      });
      setShowClockModal(false);
      await fetchAll();
    } catch (err) {
      setError(err?.response?.data?.detail || "Clock action failed");
    } finally { setClocking(false); }
  }

  async function handleClockOut() {
    setClocking(true);
    try {
      await api.clockToggle({ project_id: clockStatus.project_id || null });
      await fetchAll();
    } catch (err) {
      console.error(err);
    } finally { setClocking(false); }
  }

  async function handleForceClockOut(attendanceId, logDate) {
    if (!window.confirm(`Clock out this session? It will be recorded as 23:59 on ${fmtDate(logDate)}.`)) return;
    try {
      await api.forceClockOut(attendanceId);
      await fetchAll();
    } catch (err) {
      alert(err?.response?.data?.detail || "Failed to clock out.");
    }
  }

  const totalHours = records.reduce((s, r) => s + (r.working_hours || 0), 0);
  const daysPresent = records.filter(r => r.clock_in).length;
  const avgHours = daysPresent > 0 ? totalHours / daysPresent : 0;

  const uniqueEngineers = [
    ...new Map(records.map(r => [r.user_id, r.engineer_name])).entries()
  ].map(([id, name]) => ({ id, name }));

  if (loading) return (
    <div style={{ color: "var(--text-2)", textAlign: "center", paddingTop: 60 }}>Loading…</div>
  );

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text)" }}>Attendance</h1>
          <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 2 }}>
            {isEngineer ? "Your time log" : `${records.length} records`}
          </p>
        </div>
        {isEngineer && (
          <button
            onClick={clockStatus.clocked_in ? handleClockOut : openClockModal}
            disabled={clocking}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "9px 18px",
              background: clockStatus.clocked_in ? "#EF4444" : "var(--amber)",
              color: "white", border: "none", borderRadius: "var(--radius)",
              cursor: "pointer", fontWeight: 600, fontSize: 13,
              opacity: clocking ? 0.7 : 1,
            }}
          >
            {clockStatus.clocked_in
              ? <><LogOut size={15} /> Clock Out</>
              : <><LogIn size={15} /> Clock In</>}
          </button>
        )}
      </div>

      {/* Active clock banner */}
      {isEngineer && clockStatus.clocked_in && (
        <div style={{
          background: "#ECFDF5", border: "1px solid #6EE7B7",
          borderRadius: "var(--radius-lg)", padding: "12px 16px",
          marginBottom: 16, display: "flex", alignItems: "center", gap: 10,
        }}>
          <Clock size={16} color="#059669" />
          <span style={{ fontSize: 13, color: "#065F46", fontWeight: 600 }}>
            Clocked in at {fmt(clockStatus.clock_in)}
            {clockStatus.project_id && projects.find(p => p.id === clockStatus.project_id)
              ? ` · ${projects.find(p => p.id === clockStatus.project_id)?.name}` : ""}
          </span>
        </div>
      )}

      {/* Stats row */}
      {daysPresent > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 20 }}>
          {[
            { label: "Days Present", value: String(daysPresent), icon: <Calendar size={16} color="var(--amber)" /> },
            { label: "Total Hours", value: fmtHours(totalHours), icon: <Timer size={16} color="#6366F1" /> },
            { label: "Avg / Day", value: fmtHours(avgHours), icon: <Clock size={16} color="#059669" /> },
          ].map(s => (
            <div key={s.label} style={{
              background: "var(--surface)", border: "1px solid var(--border)",
              borderRadius: "var(--radius-lg)", padding: "12px 14px",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                {s.icon}
                <span style={{ fontSize: 11, color: "var(--text-2)" }}>{s.label}</span>
              </div>
              <p style={{ fontSize: 16, fontWeight: 700, color: "var(--text)" }}>{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Manager filters */}
      {isManager && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10, marginBottom: 16 }}>
          <select style={IS} value={filterEngineer} onChange={e => setFilterEngineer(e.target.value)}>
            <option value="">All Engineers</option>
            {uniqueEngineers.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
          <select style={IS} value={filterProject} onChange={e => setFilterProject(e.target.value)}>
            <option value="">All Projects</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <input style={IS} type="date" value={filterFrom} onChange={e => setFilterFrom(e.target.value)} />
          <input style={IS} type="date" value={filterTo} onChange={e => setFilterTo(e.target.value)} />
        </div>
      )}

      {/* Records list */}
      {records.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-3)" }}>
          <UserCheck size={40} style={{ marginBottom: 12, opacity: 0.4 }} />
          <p>No attendance records yet</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {records.map(r => {
            const todayStr = new Date().toISOString().split("T")[0];
            const isToday = r.log_date === todayStr;
            const active = r.clock_in && !r.clock_out;
            return (
              <div key={r.id} style={{
                background: "var(--surface)",
                border: `1px solid ${active ? "#6EE7B7" : "var(--border)"}`,
                borderRadius: "var(--radius-lg)", padding: "12px 14px",
                display: "flex", alignItems: "center", gap: 12,
              }}>
                {/* Icon */}
                <div style={{
                  width: 38, height: 38, flexShrink: 0,
                  background: active ? "#ECFDF5" : "var(--bg)",
                  borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <UserCheck size={18} color={active ? "#059669" : "var(--text-3)"} />
                </div>

                {/* Middle info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  {isManager && (
                    <p style={{ fontSize: 12, fontWeight: 700, color: "var(--amber)", marginBottom: 1 }}>
                      {r.engineer_name}
                    </p>
                  )}
                  <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {r.project_name || "No project"}
                    {isToday && (
                      <span style={{ marginLeft: 6, fontSize: 10, background: "var(--amber)", color: "white", borderRadius: 4, padding: "1px 5px" }}>
                        TODAY
                      </span>
                    )}
                  </p>
                  <p style={{ fontSize: 11, color: "var(--text-2)", marginTop: 2, display: "flex", alignItems: "center", gap: 4 }}>
                    <LogIn size={10} />{fmt(r.clock_in)}
                    {r.clock_out
                      ? <><span style={{ margin: "0 4px" }}>→</span><LogOut size={10} />{fmt(r.clock_out)}</>
                      : <span style={{ marginLeft: 6, color: "#059669", fontWeight: 600 }}>● Active</span>}
                  </p>
                </div>

                {/* Right side — date, force clock-out, duration */}
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <p style={{ fontSize: 12, fontWeight: 600, color: "var(--text)" }}>{fmtDate(r.log_date)}</p>

                  {/* Force clock-out button — only for stale active records (not today) */}
                  {active && !isToday && (
                    <button
                      onClick={() => handleForceClockOut(r.id, r.log_date)}
                      style={{
                        marginTop: 4, padding: "3px 8px",
                        background: "#EF4444", color: "white",
                        border: "none", borderRadius: 4,
                        fontSize: 11, cursor: "pointer", fontWeight: 600,
                        display: "block", marginLeft: "auto",
                      }}
                    >
                      Clock Out
                    </button>
                  )}

                  <p style={{
                    fontSize: 12, marginTop: 3, fontWeight: 600,
                    color: active ? "#059669" : r.working_hours ? "#6366F1" : "var(--text-3)",
                  }}>
                    {active
                      ? <LiveDuration clockIn={r.clock_in} />
                      : r.working_hours
                        ? fmtHours(r.working_hours)
                        : (r.clock_in && r.clock_out)
                          ? fmtHours((new Date(r.clock_out) - new Date(r.clock_in)) / 3600000)
                          : "—"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Clock In modal */}
      {showClockModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>Clock In</h2>
            <p style={{ fontSize: 12, color: "var(--text-2)", marginBottom: 20 }}>
              {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}
            </p>
            <div style={{ marginBottom: 16 }}>
              <label style={LS}>Project</label>
              <select style={IS} value={selectedProject} onChange={e => setSelectedProject(e.target.value)}>
                <option value="">No project</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            {error && (
              <p style={{ fontSize: 12, color: "#EF4444", background: "#FEF2F2", padding: "8px 12px", borderRadius: "var(--radius)", marginBottom: 12 }}>
                {error}
              </p>
            )}
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => { setShowClockModal(false); setError(""); }} style={SecBtn}>Cancel</button>
              <button onClick={handleClock} disabled={clocking} style={PriBtn}>
                {clocking ? "Clocking in…" : "✓ Clock In"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const LS = { display: "block", fontSize: 12, fontWeight: 500, color: "var(--text-2)", marginBottom: 4 };
const IS = { width: "100%", padding: "9px 12px", border: "1px solid var(--border)", borderRadius: "var(--radius)", fontSize: 13, outline: "none", background: "white", boxSizing: "border-box" };
const PriBtn = { flex: 1, padding: "10px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, fontSize: 13 };
const SecBtn = { flex: 1, padding: "10px", background: "var(--border)", color: "var(--text-2)", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, fontSize: 13 };