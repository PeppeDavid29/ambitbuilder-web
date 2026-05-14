import { useState, useEffect, useRef } from "react";
import { api } from "../api/client";
import { useAuthStore } from "../store/authStore";
import { CheckSquare, Plus, ChevronRight, ChevronDown, RefreshCw, Clock } from "lucide-react";

const PRIORITY_COLOR = {
  low: { bg: "#EFF6FF", color: "#2563EB" },
  medium: { bg: "#FFFBEB", color: "#D97706" },
  high: { bg: "#FFF7ED", color: "#EA580C" },
};
const STATUS_COLOR = {
  not_started: { bg: "#F3F4F6", color: "#6B7280" },
  in_progress: { bg: "#EFF6FF", color: "#2563EB" },
  completed: { bg: "#ECFDF5", color: "#059669" },
  blocked: { bg: "#FEF2F2", color: "#DC2626" },
};
const VERIFY_COLOR = {
  not_started: { bg: "#F3F4F6", color: "#6B7280" },
  in_progress: { bg: "#EFF6FF", color: "#2563EB" },
  verified: { bg: "#ECFDF5", color: "#059669" },
  rejected: { bg: "#FEF2F2", color: "#DC2626" },
};
const ENGINEER_STATUS_LABELS = {
  not_started: "Not yet started",
  in_progress: "Started",
  completed: "Completed",
  blocked: "Blocked",
};

function Badge({ value, map, labelOverride }) {
  const s = map?.[value] || { bg: "#F3F4F6", color: "#6B7280" };
  const label = labelOverride?.[value] || value?.replace(/_/g, " ");
  return (
    <span style={{ background: s.bg, color: s.color, fontSize: 10, fontWeight: 600, padding: "2px 7px", borderRadius: 10, textTransform: "capitalize", whiteSpace: "nowrap" }}>
      {label}
    </span>
  );
}

// ── Multi-select engineer checkboxes ───────────────────────
function EngineerMultiSelect({ engineers, selected, onChange, loading }) {
  if (loading) return <p style={{ fontSize: 12, color: "var(--text-3)", padding: "6px 0" }}>Loading engineers…</p>;
  if (engineers.length === 0) return <p style={{ fontSize: 12, color: "var(--amber)", padding: "6px 0" }}>No engineers on this project.</p>;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 160, overflowY: "auto", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "8px 10px" }}>
      {engineers.map(u => {
        const checked = selected.includes(u.id);
        return (
          <label key={u.id} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13 }}>
            <input
              type="checkbox"
              checked={checked}
              onChange={() => {
                if (checked) onChange(selected.filter(id => id !== u.id));
                else onChange([...selected, u.id]);
              }}
              style={{ accentColor: "var(--amber)", width: 15, height: 15 }}
            />
            <span style={{ color: "var(--text)" }}>{u.name}</span>
          </label>
        );
      })}
    </div>
  );
}

// ── Activity Log ───────────────────────────────────────────
function ActivityLog({ taskId, currentUser }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ description: "", photo_url: "" });

  useEffect(() => {
    api.getTaskLogs(taskId)
      .then(r => setLogs(r.data))
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, [taskId]);

  async function handleAdd(e) {
    e.preventDefault(); setSaving(true);
    try {
      const res = await api.addTaskLog(taskId, { description: form.description, photo_url: form.photo_url || null });
      setLogs(prev => [...prev, res.data]);
      setForm({ description: "", photo_url: "" });
      setShowAdd(false);
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  }

  function fmtTime(dt) {
    return new Date(dt).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true });
  }
  function initials(name) { if (!name) return "?"; return name.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase(); }
  function roleColor(role) { return role === "owner" || role === "manager" ? "#D97706" : "#2563EB"; }

  return (
    <div style={{ padding: "12px 16px 16px", borderTop: "1px solid var(--border)", background: "#FAFAFA" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
          Activity Log {logs.length > 0 && `· ${logs.length}`}
        </p>
        <button onClick={() => setShowAdd(!showAdd)}
          style={{ fontSize: 12, fontWeight: 600, color: "white", background: "var(--amber)", border: "none", borderRadius: "var(--radius)", padding: "4px 12px", cursor: "pointer" }}>
          + Add Update
        </button>
      </div>
      {showAdd && (
        <form onSubmit={handleAdd} style={{ background: "white", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 14, marginBottom: 14, display: "flex", flexDirection: "column", gap: 10 }}>
          <div>
            <label style={ALS}>What was done? *</label>
            <textarea style={{ ...AIS, height: 80, resize: "none" }} placeholder="Describe what was done..."
              value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} required />
          </div>
          <div>
            <label style={ALS}>Photo URL (optional)</label>
            <input style={AIS} type="url" placeholder="https://..." value={form.photo_url} onChange={e => setForm({ ...form, photo_url: e.target.value })} />
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" onClick={() => setShowAdd(false)} style={ASec}>Cancel</button>
            <button type="submit" disabled={saving} style={APri}>{saving ? "Saving..." : "Save update"}</button>
          </div>
        </form>
      )}
      {loading ? (
        <p style={{ fontSize: 12, color: "var(--text-3)" }}>Loading…</p>
      ) : logs.length === 0 ? (
        <p style={{ fontSize: 12, color: "var(--text-3)", fontStyle: "italic" }}>No activity logged yet.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column" }}>
          {logs.map((log, idx) => (
            <div key={log.id} style={{ display: "flex", gap: 10, paddingBottom: idx < logs.length - 1 ? 14 : 0 }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0 }}>
                <div style={{ width: 30, height: 30, borderRadius: "50%", background: roleColor(log.author_role), display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: 11, fontWeight: 700 }}>
                  {initials(log.author_name)}
                </div>
                {idx < logs.length - 1 && <div style={{ width: 2, flex: 1, background: "#E5E7EB", marginTop: 4 }} />}
              </div>
              <div style={{ flex: 1, paddingTop: 2 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text)" }}>{log.author_name}</span>
                  <span style={{ fontSize: 10, color: roleColor(log.author_role), fontWeight: 600, background: roleColor(log.author_role) + "18", padding: "1px 6px", borderRadius: 6, textTransform: "capitalize" }}>{log.author_role}</span>
                  <span style={{ fontSize: 11, color: "var(--text-3)" }}>{fmtTime(log.created_at)}</span>
                </div>
                <p style={{ fontSize: 13, color: "var(--text)", lineHeight: 1.5, background: "white", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "8px 12px", margin: 0 }}>{log.description}</p>
                {log.photo_url && <a href={log.photo_url} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: "var(--amber)", marginTop: 4, display: "inline-block" }}>📎 View photo</a>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const ALS = { display: "block", fontSize: 12, fontWeight: 500, color: "var(--text-2)", marginBottom: 4 };
const AIS = { width: "100%", padding: "9px 12px", border: "1px solid var(--border)", borderRadius: "var(--radius)", fontSize: 13, outline: "none", background: "white", boxSizing: "border-box" };
const APri = { flex: 1, padding: "8px 16px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, fontSize: 13 };
const ASec = { flex: 1, padding: "8px 16px", background: "var(--border)", color: "var(--text-2)", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, fontSize: 13 };

// ── Subtask Edit Modal (engineer) ──────────────────────────
function SubtaskEditModal({ task, onClose, onSaved }) {
  const [form, setForm] = useState({ status: task.status, note: "" });
  const [saving, setSaving] = useState(false);

  // Auto-derive progress from status
  const statusProgress = { not_started: 0, in_progress: 50, completed: 100 };

  async function handleSave(e) {
    e.preventDefault(); setSaving(true);
    try {
      await api.updateTask(task.id, {
        status: form.status,
        progress: statusProgress[form.status] ?? task.progress,
      });
      if (form.note.trim()) await api.addTaskLog(task.id, { description: form.note, photo_url: null });
      onSaved(); onClose();
    } finally { setSaving(false); }
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 200 }}>
      <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480, maxHeight: "90vh", overflowY: "auto" }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Update Sub Task</h2>
        <p style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 12 }}>{task.title}</p>
        {task.description && (
          <p style={{ fontSize: 13, color: "var(--text-2)", background: "#F9FAFB", padding: "8px 12px", borderRadius: 8, marginBottom: 16 }}>
            {task.description}
          </p>
        )}
        <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={LS}>Status</label>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[
                { value: "not_started", label: "Not yet started", color: "#6B7280", bg: "#F3F4F6" },
                { value: "in_progress", label: "Started", color: "#2563EB", bg: "#EFF6FF" },
                { value: "completed", label: "Completed", color: "#059669", bg: "#ECFDF5" },
              ].map(opt => (
                <label key={opt.value} style={{
                  display: "flex", alignItems: "center", gap: 10, cursor: "pointer",
                  padding: "10px 12px", borderRadius: "var(--radius)",
                  border: `2px solid ${form.status === opt.value ? opt.color : "var(--border)"}`,
                  background: form.status === opt.value ? opt.bg : "white",
                }}>
                  <input type="radio" name="status" value={opt.value} checked={form.status === opt.value}
                    onChange={() => setForm({ ...form, status: opt.value })}
                    style={{ accentColor: opt.color }} />
                  <span style={{ fontSize: 13, fontWeight: 600, color: opt.color }}>{opt.label}</span>
                  <span style={{ fontSize: 11, color: "var(--text-3)", marginLeft: "auto" }}>
                    {statusProgress[opt.value]}%
                  </span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label style={LS}>What was done? (optional)</label>
            <textarea style={{ ...IS, height: 80, resize: "none" }}
              placeholder="Describe progress, findings, next steps..."
              value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} />
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button type="button" onClick={onClose} style={SecBtn}>Cancel</button>
            <button type="submit" disabled={saving} style={PriBtn}>{saving ? "Saving..." : "Save"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
// ── Recurring Task Modal (owner only) ──────────────────────
function RecurringTaskModal({ projects, allUsers, onClose, onSaved }) {
  const [form, setForm] = useState({
    project_id: projects.length === 1 ? String(projects[0].id) : "",
    title: "", description: "", engineer_ids: [],
    verifier_id: "", priority: "medium",
    recurrence_type: "monthly", recurrence_day: "1", recurrence_end_date: "",
  });
  const [saving, setSaving] = useState(false);
  const [engList, setEngList] = useState([]);
  const [engLoading, setEngLoading] = useState(false);
  const verifiers = allUsers.filter(u => u.role === "owner" || u.role === "manager");

  async function loadEngineers(pid) {
    if (!pid) return;
    setEngLoading(true);
    try { const res = await api.getProjectEngineers(Number(pid)); setEngList(res.data); }
    catch { setEngList([]); }
    finally { setEngLoading(false); }
  }

  useEffect(() => { if (form.project_id) loadEngineers(form.project_id); }, [form.project_id]);

  async function handleSave(e) {
    e.preventDefault(); setSaving(true);
    try {
      await api.createTask({
        project_id: Number(form.project_id),
        title: form.title,
        description: form.description || null,
        engineer_ids: form.engineer_ids,
        assigned_to: form.engineer_ids[0] || null,
        verifier_id: form.verifier_id ? Number(form.verifier_id) : null,
        priority: form.priority,
        is_recurring: true,
        recurrence_type: form.recurrence_type,
        recurrence_day: Number(form.recurrence_day),
        recurrence_end_date: form.recurrence_end_date || null,
        due_date: null,
      });
      onSaved(); onClose();
    } finally { setSaving(false); }
  }

  const weekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
      <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480, maxHeight: "92vh", overflowY: "auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20 }}>
          <RefreshCw size={16} color="var(--amber)" />
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>New Recurring Task</h2>
        </div>
        <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={LS}>Project *</label>
            {projects.length === 1 ? (
              <div style={{ padding: "9px 12px", background: "#F9FAFB", border: "1px solid var(--border)", borderRadius: "var(--radius)", fontSize: 13 }}>📍 {projects[0].name}</div>
            ) : (
              <select style={IS} value={form.project_id}
                onChange={e => { setForm({ ...form, project_id: e.target.value, engineer_ids: [] }); }}
                required>
                <option value="">Select project</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            )}
          </div>
          <div>
            <label style={LS}>Task title *</label>
            <input style={IS} placeholder="Monthly safety inspection" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div>
            <label style={LS}>Description</label>
            <textarea style={{ ...IS, height: 60, resize: "none" }} placeholder="Details..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
          <div style={{ background: "#F9FAFB", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 12 }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-3)", textTransform: "uppercase", marginBottom: 10 }}>Recurrence</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div>
                <label style={LS}>Repeat</label>
                <select style={IS} value={form.recurrence_type}
                  onChange={e => setForm({ ...form, recurrence_type: e.target.value, recurrence_day: e.target.value === "weekly" ? "0" : "1" })}>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
              <div>
                <label style={LS}>{form.recurrence_type === "weekly" ? "Day of week" : "Day of month"}</label>
                {form.recurrence_type === "weekly" ? (
                  <select style={IS} value={form.recurrence_day} onChange={e => setForm({ ...form, recurrence_day: e.target.value })}>
                    {weekDays.map((d, i) => <option key={i} value={i}>{d}</option>)}
                  </select>
                ) : (
                  <input style={IS} type="number" min="1" max="31" value={form.recurrence_day} onChange={e => setForm({ ...form, recurrence_day: e.target.value })} />
                )}
              </div>
            </div>
            <div style={{ marginTop: 10 }}>
              <label style={LS}>End date (optional)</label>
              <input style={IS} type="date" value={form.recurrence_end_date} onChange={e => setForm({ ...form, recurrence_end_date: e.target.value })} />
            </div>
          </div>
          <div>
            <label style={LS}>Assign to engineers</label>
            {!form.project_id
              ? <p style={{ fontSize: 12, color: "var(--text-3)", padding: "6px 0" }}>Select a project first</p>
              : <EngineerMultiSelect engineers={engList} selected={form.engineer_ids} onChange={ids => setForm({ ...form, engineer_ids: ids })} loading={engLoading} />
            }
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={LS}>Verifier</label>
              <select style={IS} value={form.verifier_id} onChange={e => setForm({ ...form, verifier_id: e.target.value })}>
                <option value="">None</option>
                {verifiers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
            <div>
              <label style={LS}>Priority</label>
              <select style={IS} value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <p style={{ fontSize: 11, color: "var(--text-3)", background: "#FFFBEB", padding: "8px 12px", borderRadius: 6 }}>
            ℹ️ Task instances are auto-created daily at midnight. Each instance is independent — no dependency on previous completion.
          </p>
          <div style={{ display: "flex", gap: 10 }}>
            <button type="button" onClick={onClose} style={SecBtn}>Cancel</button>
            <button type="submit" disabled={saving} style={PriBtn}>{saving ? "Creating..." : "Create recurring task"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────
export default function Tasks() {
  const { user } = useAuthStore();
  const isManager = user?.role === "owner" || user?.role === "manager";
  const isOwner = user?.role === "owner";
  const isEngineer = user?.role === "engineer";

  const [tasks, setTasks] = useState([]);
  const [recurringTasks, setRecurringTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("normal");
  const [filterProject, setFilterProject] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterEngineer, setFilterEngineer] = useState("");
  const [expanded, setExpanded] = useState({});
  const [subTasks, setSubTasks] = useState({});
  const [engExpanded, setEngExpanded] = useState({});
  const [showCreate, setShowCreate] = useState(false);
  const [showRecurring, setShowRecurring] = useState(false);
  const [showUpdate, setShowUpdate] = useState(null);
  const [showSubEdit, setShowSubEdit] = useState(null);
  const [saving, setSaving] = useState(false);

  // Create form state
  const [form, setForm] = useState({
    project_id: "", parent_task_id: "", title: "", description: "",
    engineer_ids: [], verifier_id: "", priority: "medium", due_date: "",
  });
  const [updateForm, setUpdateForm] = useState({});
  const [projectEngineerMap, setProjectEngineerMap] = useState({});
  const [engLoading, setEngLoading] = useState(false);

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    try {
      const taskParams = isEngineer ? {} : { main_only: true };
      const [taskRes, projRes] = await Promise.all([
        api.getTasks(taskParams),
        api.getProjects(),
      ]);
      const allTasks = taskRes.data;
      setTasks(allTasks.filter(t => !t.is_recurring));
      setRecurringTasks(allTasks.filter(t => t.is_recurring));
      setProjects(projRes.data);

      if (isEngineer) {
        const mainTasks = allTasks.filter(t => !t.parent_task_id && !t.is_recurring);
        const subResults = await Promise.allSettled(mainTasks.map(t => api.getSubtasks(t.id)));
        const subMap = {};
        mainTasks.forEach((t, i) => {
          subMap[t.id] = subResults[i].status === "fulfilled" ? subResults[i].value.data : [];
        });
        setSubTasks(subMap);
      }

      if (isManager) {
        try { const u = await api.getUsers(); setAllUsers(u.data); } catch { }
      }
    } catch (e) { console.error("Tasks fetch error:", e); }
    finally { setLoading(false); }
  }

  // Load engineers for a project — always fresh fetch
  async function loadProjectEngineers(projectId) {
    if (!projectId) return;
    setEngLoading(true);
    try {
      const res = await api.getProjectEngineers(Number(projectId));
      setProjectEngineerMap(prev => ({ ...prev, [projectId]: res.data }));
    } catch {
      setProjectEngineerMap(prev => ({ ...prev, [projectId]: [] }));
    } finally {
      setEngLoading(false);
    }
  }

  function projectEngineers(pid) { return projectEngineerMap[pid] || []; }
  const verifiers = allUsers.filter(u => u.role === "owner" || u.role === "manager");

  // When modal opens with a project already set (subtask flow), load engineers immediately
  useEffect(() => {
    if (showCreate && form.project_id) {
      loadProjectEngineers(form.project_id);
    }
  }, [showCreate, form.project_id]);

  async function toggleExpand(taskId) {
    if (expanded[taskId]) { setExpanded(e => ({ ...e, [taskId]: false })); return; }
    if (!subTasks[taskId]) {
      try { const { data } = await api.getSubtasks(taskId); setSubTasks(s => ({ ...s, [taskId]: data })); }
      catch { setSubTasks(s => ({ ...s, [taskId]: [] })); }
    }
    setExpanded(e => ({ ...e, [taskId]: true }));
  }

  function toggleEngExpand(taskId) { setEngExpanded(e => ({ ...e, [taskId]: !e[taskId] })); }

  function openCreateModal(overrides = {}) {
    const newForm = {
      project_id: "", parent_task_id: "", title: "", description: "",
      engineer_ids: [], verifier_id: "", priority: "medium", due_date: "",
      ...overrides,
    };
    setForm(newForm);
    setShowCreate(true);
    // Load engineers if project is preset (subtask flow)
    if (newForm.project_id) {
      loadProjectEngineers(String(newForm.project_id));
    }
  }

  async function handleCreate(e) {
    e.preventDefault(); setSaving(true);
    try {
      await api.createTask({
        ...form,
        project_id: Number(form.project_id),
        parent_task_id: form.parent_task_id ? Number(form.parent_task_id) : null,
        engineer_ids: form.engineer_ids || [],
        assigned_to: form.engineer_ids?.[0] || null,
        verifier_id: form.verifier_id ? Number(form.verifier_id) : null,
        due_date: form.due_date || null,
      });
      setShowCreate(false);
      setForm({ project_id: "", parent_task_id: "", title: "", description: "", engineer_ids: [], verifier_id: "", priority: "medium", due_date: "" });
      fetchAll();
    } finally { setSaving(false); }
  }

  async function handleUpdate(e) {
    e.preventDefault(); setSaving(true);
    try {
      await api.updateTask(showUpdate.id, {
        status: updateForm.status,
        progress: Number(updateForm.progress),
        verification_status: updateForm.verification_status,
      });
      if (updateForm.note?.trim()) {
        await api.addTaskLog(showUpdate.id, { description: updateForm.note, photo_url: null });
      }
      setShowUpdate(null); fetchAll();
    } finally { setSaving(false); }
  }

  const userName = id => allUsers.find(u => u.id === id)?.name?.split(" ")[0] || "";
  const projectName = id => projects.find(p => p.id === id)?.name || `Project ${id}`;
  const today = new Date(); today.setHours(0, 0, 0, 0);

  let filtered = tasks;
  if (filterProject) filtered = filtered.filter(t => String(t.project_id) === filterProject);
  if (filterEngineer) filtered = filtered.filter(t =>
    String(t.assigned_to) === filterEngineer ||
    (t.engineer_ids || []).map(String).includes(filterEngineer)
  );
  if (filterStatus === "due_today") {
    filtered = filtered.filter(t => { if (!t.due_date || t.status === "completed") return false; const d = new Date(t.due_date); d.setHours(0, 0, 0, 0); return d.getTime() === today.getTime(); });
  } else if (filterStatus === "overdue") {
    filtered = filtered.filter(t => { if (!t.due_date || t.status === "completed") return false; const d = new Date(t.due_date); d.setHours(0, 0, 0, 0); return d < today; });
  } else if (filterStatus) {
    filtered = filtered.filter(t => t.status === filterStatus);
  }

  const normalTasks = filtered.filter(t => !t.is_recurring_instance);
  const recurringInst = filtered.filter(t => t.is_recurring_instance);

  // Engineer: recurring instances assigned to them
  const engineerRecurring = isEngineer ? tasks.filter(t => t.is_recurring_instance) : [];

  const groupedByProject = filtered.reduce((acc, t) => {
    if (!acc[t.project_id]) acc[t.project_id] = { main: [], subs: {} };
    if (!t.parent_task_id) { acc[t.project_id].main.push(t); }
    else {
      if (!acc[t.project_id].subs[t.parent_task_id]) acc[t.project_id].subs[t.parent_task_id] = [];
      acc[t.project_id].subs[t.parent_task_id].push(t);
    }
    return acc;
  }, {});

  if (loading) return <div style={{ color: "var(--text-2)", textAlign: "center", paddingTop: 60 }}>Loading…</div>;

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text)" }}>Tasks</h1>
          <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 2 }}>{filtered.length} task{filtered.length !== 1 ? "s" : ""}</p>
        </div>
        {isManager && (
          <div style={{ display: "flex", gap: 8 }}>
            {isOwner && (
              <button onClick={() => setShowRecurring(true)}
                style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", background: "#EFF6FF", color: "#2563EB", border: "1px solid #BFDBFE", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, fontSize: 13 }}>
                <RefreshCw size={14} /> Recurring
              </button>
            )}
            <button onClick={() => openCreateModal()}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, fontSize: 13 }}>
              <Plus size={15} /> New task
            </button>
          </div>
        )}
      </div>

      {/* Tabs — manager sees normal/recurring, engineer sees tasks/recurring */}
      {(isManager && (recurringInst.length > 0 || recurringTasks.length > 0)) || (isEngineer && engineerRecurring.length > 0) ? (
        <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
          {["normal", "recurring"].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              style={{ padding: "5px 14px", borderRadius: 20, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 500, background: activeTab === tab ? "var(--amber)" : "var(--border)", color: activeTab === tab ? "white" : "var(--text-2)" }}>
              {tab === "normal" ? "My tasks" : `Recurring (${isEngineer ? engineerRecurring.length : recurringInst.length})`}
            </button>
          ))}
        </div>
      ) : null}

      {/* Filters */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        {projects.length > 1 && (
          <select style={{ ...IS, maxWidth: 200, padding: "6px 10px" }} value={filterProject} onChange={e => setFilterProject(e.target.value)}>
            <option value="">All projects</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        )}
        {isManager && allUsers.filter(u => u.role === "engineer").length > 0 && (
          <select style={{ ...IS, maxWidth: 180, padding: "6px 10px" }} value={filterEngineer} onChange={e => setFilterEngineer(e.target.value)}>
            <option value="">All engineers</option>
            {allUsers.filter(u => u.role === "engineer").map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        )}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {["", "not_started", "in_progress", "completed", "blocked", "due_today", "overdue"].map(s => (
            <button key={s} onClick={() => setFilterStatus(s)}
              style={{ padding: "5px 12px", borderRadius: 20, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 500, background: filterStatus === s ? (s === "overdue" ? "#DC2626" : s === "due_today" ? "#D97706" : "var(--amber)") : "var(--border)", color: filterStatus === s ? "white" : "var(--text-2)" }}>
              {s ? s.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase()) : "All"}
            </button>
          ))}
        </div>
      </div>

      {/* ── RECURRING TAB ── */}
      {activeTab === "recurring" && (
        <div>
          {/* Engineer: their recurring instances */}
          {isEngineer && engineerRecurring.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {engineerRecurring.map(task => (
                <div key={task.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderLeft: "4px solid #D97706", borderRadius: "var(--radius-lg)", overflow: "hidden" }}>
                  <div style={{ padding: 14, display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", gap: 6, marginBottom: 4, alignItems: "center" }}>
                        <Clock size={11} color="#D97706" />
                        <span style={{ fontSize: 10, background: "#FFFBEB", color: "#D97706", padding: "1px 7px", borderRadius: 10, fontWeight: 600 }}>Recurring</span>
                        <Badge value={task.priority} map={PRIORITY_COLOR} />
                        <Badge value={task.status} map={STATUS_COLOR} labelOverride={ENGINEER_STATUS_LABELS} />
                      </div>
                      <p style={{ fontWeight: 600, fontSize: 14, color: "var(--text)" }}>{task.title}</p>
                      {task.description && <p style={{ fontSize: 12, color: "var(--text-2)", marginTop: 3 }}>{task.description}</p>}
                      <div style={{ display: "flex", gap: 10, marginTop: 4, flexWrap: "wrap" }}>
                        <span style={{ fontSize: 11, color: "var(--text-3)" }}>📍 {projectName(task.project_id)}</span>
                        {task.due_date && <span style={{ fontSize: 11, color: "var(--text-3)" }}>📅 Due: {new Date(task.due_date).toLocaleDateString("en-IN")}</span>}
                      </div>
                    </div>
                    {task.status !== "completed" && (
                      <button onClick={() => { setShowUpdate(task); setUpdateForm({ status: task.status, progress: task.progress || 0, verification_status: task.verification_status }); }}
                        style={{ fontSize: 12, padding: "5px 12px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, flexShrink: 0 }}>
                        Update
                      </button>
                    )}
                  </div>
                  <ActivityLog taskId={task.id} currentUser={user} />
                </div>
              ))}
            </div>
          )}

          {/* Manager: recurring templates + instances */}
          {isManager && (
            <>
              {recurringTasks.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                  <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>Recurring Templates</p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {recurringTasks.map(rt => (
                      <div key={rt.id} style={{ background: "var(--surface)", border: "1px solid #BFDBFE", borderLeft: "4px solid #2563EB", borderRadius: "var(--radius-lg)", padding: 14 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                          <RefreshCw size={12} color="#2563EB" />
                          <p style={{ fontWeight: 600, fontSize: 14, color: "var(--text)" }}>{rt.title}</p>
                          <span style={{ fontSize: 11, background: "#EFF6FF", color: "#2563EB", padding: "1px 8px", borderRadius: 10, fontWeight: 600 }}>
                            {rt.recurrence_type === "weekly" ? `Every ${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][rt.recurrence_day]}` : `Monthly — day ${rt.recurrence_day}`}
                          </span>
                        </div>
                        {rt.description && <p style={{ fontSize: 12, color: "var(--text-2)", marginTop: 2 }}>{rt.description}</p>}
                        <div style={{ display: "flex", gap: 10, marginTop: 6, flexWrap: "wrap" }}>
                          <span style={{ fontSize: 11, color: "var(--text-3)" }}>📍 {projectName(rt.project_id)}</span>
                          {rt.engineers?.length > 0 && (
                            <span style={{ fontSize: 11, color: "var(--text-2)" }}>
                              👥 {rt.engineers.map(e => e.name.split(" ")[0]).join(", ")}
                            </span>
                          )}
                          {rt.recurrence_end_date && <span style={{ fontSize: 11, color: "var(--text-3)" }}>Ends: {new Date(rt.recurrence_end_date).toLocaleDateString("en-IN")}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {recurringInst.length > 0 && (
                <div>
                  <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>Pending Recurring Instances</p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {recurringInst.map(task => (
                      <div key={task.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderLeft: "4px solid #D97706", borderRadius: "var(--radius-lg)", padding: 14 }}>
                        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", gap: 6, marginBottom: 4, alignItems: "center" }}>
                              <Clock size={11} color="#D97706" />
                              <Badge value={task.status} map={STATUS_COLOR} />
                              <Badge value={task.priority} map={PRIORITY_COLOR} />
                            </div>
                            <p style={{ fontWeight: 600, fontSize: 14, color: "var(--text)" }}>{task.title}</p>
                            <div style={{ display: "flex", gap: 10, marginTop: 4, flexWrap: "wrap" }}>
                              <span style={{ fontSize: 11, color: "var(--text-3)" }}>📍 {projectName(task.project_id)}</span>
                              {task.engineers?.length > 0 && <span style={{ fontSize: 11, color: "var(--text-2)" }}>👥 {task.engineers.map(e => e.name.split(" ")[0]).join(", ")}</span>}
                              {task.due_date && <span style={{ fontSize: 11, color: "var(--text-3)" }}>📅 {new Date(task.due_date).toLocaleDateString("en-IN")}</span>}
                            </div>
                          </div>
                          {task.status === "completed" && task.verification_status === "not_started" && (
                            <button onClick={() => { setShowUpdate(task); setUpdateForm({ status: task.status, progress: task.progress, verification_status: "verified" }); }}
                              style={{ fontSize: 11, color: "#059669", fontWeight: 600, background: "none", border: "none", cursor: "pointer" }}>Verify →</button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {recurringTasks.length === 0 && recurringInst.length === 0 && (
                <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-3)" }}>
                  <RefreshCw size={40} style={{ marginBottom: 12, opacity: 0.4 }} />
                  <p>No recurring tasks yet</p>
                  <p style={{ fontSize: 12, marginTop: 4 }}>Click "Recurring" button to create one</p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ── NORMAL TAB ── */}
      {activeTab === "normal" && (
        <>
          {filtered.length === 0 && (
            <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-3)" }}>
              <CheckSquare size={40} style={{ marginBottom: 12, opacity: 0.4 }} />
              <p>{isEngineer ? "No tasks assigned to you yet" : "No tasks found"}</p>
            </div>
          )}

          {/* ENGINEER VIEW */}
          {isEngineer && filtered.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {Object.entries(groupedByProject).map(([projId, { main, subs }]) => (
                <div key={projId}>
                  <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>{projectName(Number(projId))}</p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {/* Standalone subtasks (parent not in engineer's list) */}
                    {Object.entries(subs).filter(([pid]) => !main.find(t => t.id === Number(pid))).flatMap(([, sl]) => sl).map(task => (
                      <div key={task.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", overflow: "hidden" }}>
                        <div style={{ padding: 14, display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                          <div style={{ flex: 1 }}>
                            <p style={{ fontSize: 10, color: "var(--text-3)", marginBottom: 2 }}>↳ Sub task</p>
                            <p style={{ fontWeight: 600, fontSize: 14, color: "var(--text)" }}>{task.title}</p>
                            {task.description && <p style={{ fontSize: 12, color: "var(--text-2)", marginTop: 3 }}>{task.description}</p>}
                            <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                              <Badge value={task.priority} map={PRIORITY_COLOR} />
                              <Badge value={task.status} map={STATUS_COLOR} labelOverride={ENGINEER_STATUS_LABELS} />
                            </div>
                          </div>
                          {task.status !== "completed" && (
                            <button onClick={() => { setShowUpdate(task); setUpdateForm({ status: task.status, progress: task.progress || 0, verification_status: task.verification_status }); }}
                              style={{ fontSize: 12, padding: "5px 12px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, flexShrink: 0 }}>Update</button>
                          )}
                        </div>
                        <ActivityLog taskId={task.id} currentUser={user} />
                      </div>
                    ))}

                    {/* Main tasks with subtasks nested */}
                    {main.map(task => (
                      <div key={task.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", overflow: "hidden" }}>
                        <div style={{ padding: 14, display: "flex", alignItems: "flex-start", gap: 8 }}>
                          {(subs[task.id]?.length > 0) && (
                            <button onClick={() => toggleEngExpand(task.id)}
                              style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-3)", padding: 2, marginTop: 1, flexShrink: 0 }}>
                              {engExpanded[task.id] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                            </button>
                          )}
                          <div style={{ flex: 1 }}>
                            <p style={{ fontWeight: 600, fontSize: 14, color: "var(--text)" }}>{task.title}</p>
                            {task.description && <p style={{ fontSize: 12, color: "var(--text-2)", marginTop: 3 }}>{task.description}</p>}
                            <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                              <Badge value={task.priority} map={PRIORITY_COLOR} />
                              <Badge value={task.status} map={STATUS_COLOR} labelOverride={ENGINEER_STATUS_LABELS} />
                              {task.status === "completed" && <Badge value={task.verification_status} map={VERIFY_COLOR} />}
                              {task.due_date && <span style={{ fontSize: 10, color: "var(--text-3)" }}>📅 {new Date(task.due_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>}
                              {subs[task.id]?.length > 0 && <span style={{ fontSize: 10, color: "var(--text-3)", background: "var(--border)", padding: "1px 7px", borderRadius: 10 }}>{subs[task.id].length} sub task{subs[task.id].length > 1 ? "s" : ""}</span>}
                            </div>
                            {task.progress > 0 && (
                              <div style={{ marginTop: 8, height: 3, background: "#F3F4F6", borderRadius: 2, overflow: "hidden" }}>
                                <div style={{ width: `${task.progress}%`, height: "100%", background: task.status === "completed" ? "#059669" : "var(--amber)", borderRadius: 2 }} />
                              </div>
                            )}
                          </div>
                          {task.status !== "completed" && (
                            <button onClick={() => { setShowUpdate(task); setUpdateForm({ status: task.status, progress: task.progress || 0, verification_status: task.verification_status }); }}
                              style={{ fontSize: 12, padding: "5px 12px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, flexShrink: 0 }}>Update</button>
                          )}
                        </div>

                        {engExpanded[task.id] && subs[task.id]?.length > 0 && (
                          <div style={{ borderTop: "1px solid var(--border)", background: "#FAFAFA" }}>
                            <p style={{ fontSize: 10, fontWeight: 600, color: "var(--text-3)", padding: "6px 14px 2px", textTransform: "uppercase", letterSpacing: "0.04em" }}>Sub tasks</p>
                            {subs[task.id].map(sub => (
                              <div key={sub.id} style={{ borderTop: "1px solid #F3F4F6" }}>
                                <div style={{ padding: "10px 14px", display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                                  <div style={{ flex: 1 }}>
                                    <p style={{ fontSize: 10, color: "var(--text-3)", marginBottom: 3 }}>↳ Sub task</p>
                                    <p style={{ fontWeight: 500, fontSize: 13, color: "var(--text)" }}>{sub.title}</p>
                                    {sub.description && <p style={{ fontSize: 12, color: "var(--text-2)", marginTop: 3 }}>{sub.description}</p>}
                                    <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                                      <Badge value={sub.priority} map={PRIORITY_COLOR} />
                                      <Badge value={sub.status} map={STATUS_COLOR} labelOverride={ENGINEER_STATUS_LABELS} />
                                      {sub.status === "completed" && <Badge value={sub.verification_status} map={VERIFY_COLOR} />}
                                    </div>
                                    {sub.progress > 0 && (
                                      <div style={{ marginTop: 6, height: 3, background: "#F3F4F6", borderRadius: 2, overflow: "hidden" }}>
                                        <div style={{ width: `${sub.progress}%`, height: "100%", background: sub.status === "completed" ? "#059669" : "var(--amber)", borderRadius: 2 }} />
                                      </div>
                                    )}
                                  </div>
                                  {sub.status !== "completed" && (
                                    <button onClick={() => setShowSubEdit(sub)}
                                      style={{ fontSize: 12, padding: "5px 12px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, flexShrink: 0 }}>Edit</button>
                                  )}
                                </div>
                                <ActivityLog taskId={sub.id} currentUser={user} />
                              </div>
                            ))}
                          </div>
                        )}
                        <ActivityLog taskId={task.id} currentUser={user} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* MANAGER VIEW */}
          {isManager && normalTasks.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {normalTasks.map(task => (
                <div key={task.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", overflow: "hidden" }}>
                  <div style={{ padding: 14 }}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                      <button onClick={() => toggleExpand(task.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-3)", padding: 2, marginTop: 1, flexShrink: 0 }}>
                        {expanded[task.id] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      </button>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                          <p style={{ fontWeight: 600, fontSize: 14, color: "var(--text)", flex: 1 }}>{task.title}</p>
                          <div style={{ display: "flex", gap: 5, flexShrink: 0 }}>
                            <Badge value={task.priority} map={PRIORITY_COLOR} />
                            <Badge value={task.status} map={STATUS_COLOR} />
                          </div>
                        </div>
                        {task.description && <p style={{ fontSize: 12, color: "var(--text-2)", marginTop: 4 }}>{task.description}</p>}
                        <div style={{ display: "flex", gap: 10, marginTop: 6, flexWrap: "wrap" }}>
                          <span style={{ fontSize: 11, color: "var(--text-3)" }}>{projectName(task.project_id)}</span>
                          {task.engineers?.length > 0 && (
                            <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
                              {task.engineers.map(e => (
                                <span key={e.id} style={{ fontSize: 10, background: "#F3F4F6", color: "var(--text-2)", padding: "1px 7px", borderRadius: 10, fontWeight: 500 }}>
                                  👤 {e.name.split(" ")[0]}
                                </span>
                              ))}
                            </div>
                          )}
                          {task.due_date && (
                            <span style={{ fontSize: 11, color: (() => { const d = new Date(task.due_date); d.setHours(0, 0, 0, 0); return d < today && task.status !== "completed" ? "#DC2626" : d.getTime() === today.getTime() && task.status !== "completed" ? "#D97706" : "var(--text-3)"; })() }}>
                              📅 {new Date(task.due_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                            </span>
                          )}
                          {task.progress > 0 && <span style={{ fontSize: 11, color: "var(--text-2)" }}>{task.progress}%</span>}
                        </div>
                        {task.progress > 0 && (
                          <div style={{ marginTop: 8, height: 4, background: "#F3F4F6", borderRadius: 2, overflow: "hidden" }}>
                            <div style={{ width: `${task.progress}%`, height: "100%", background: task.status === "completed" ? "#059669" : "var(--amber)", borderRadius: 2 }} />
                          </div>
                        )}
                        {task.status === "completed" && (
                          <div style={{ marginTop: 6, display: "flex", alignItems: "center", gap: 8 }}>
                            <Badge value={task.verification_status} map={VERIFY_COLOR} />
                            {task.verification_status === "not_started" && (
                              <button onClick={() => { setShowUpdate(task); setUpdateForm({ status: task.status, progress: task.progress, verification_status: "verified" }); }}
                                style={{ fontSize: 11, color: "#059669", fontWeight: 600, background: "none", border: "none", cursor: "pointer" }}>Verify →</button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {expanded[task.id] && (
                    <div style={{ borderTop: "1px solid var(--border)", background: "#FAFAFA" }}>
                      {!subTasks[task.id] ? (
                        <p style={{ padding: "10px 40px", fontSize: 12, color: "var(--text-3)" }}>Loading…</p>
                      ) : subTasks[task.id].length === 0 ? (
                        <p style={{ padding: "10px 40px", fontSize: 12, color: "var(--text-3)" }}>No sub tasks</p>
                      ) : subTasks[task.id].map((sub, i) => (
                        <div key={sub.id} style={{ padding: "10px 40px", borderBottom: i < subTasks[task.id].length - 1 ? "1px solid #F3F4F6" : "none" }}>
                          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                            <div style={{ flex: 1 }}>
                              <p style={{ fontSize: 13, color: "var(--text)", fontWeight: 500 }}>{sub.title}</p>
                              {sub.description && <p style={{ fontSize: 12, color: "var(--text-2)", marginTop: 2 }}>{sub.description}</p>}
                              <div style={{ display: "flex", gap: 6, marginTop: 4, flexWrap: "wrap" }}>
                                <Badge value={sub.status} map={STATUS_COLOR} />
                                <Badge value={sub.verification_status} map={VERIFY_COLOR} />
                                {sub.engineers?.length > 0 && (
                                  <span style={{ fontSize: 11, background: "#EFF6FF", color: "#2563EB", padding: "1px 7px", borderRadius: 10, fontWeight: 500 }}>
                                    👤 {sub.engineers.map(e => e.name.split(" ")[0]).join(", ")}
                                  </span>
                                )}
                                {sub.progress > 0 && (
                                  <span style={{ fontSize: 10, color: "var(--text-3)" }}>{sub.progress}%</span>
                                )}
                              </div>
                            </div>
                            {sub.status === "completed" && sub.verification_status === "not_started" && (
                              <button onClick={() => { setShowUpdate(sub); setUpdateForm({ status: sub.status, progress: sub.progress, verification_status: "verified" }); }}
                                style={{ fontSize: 11, color: "#059669", fontWeight: 600, background: "none", border: "none", cursor: "pointer", whiteSpace: "nowrap" }}>Verify</button>
                            )}
                          </div>
                        </div>
                      ))}
                      <div style={{ padding: "8px 40px" }}>
                        <button onClick={() => openCreateModal({ project_id: String(task.project_id), parent_task_id: String(task.id) })}
                          style={{ fontSize: 12, color: "var(--text-3)", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
                          <Plus size={12} /> Add sub task
                        </button>
                      </div>
                    </div>
                  )}
                  {expanded[task.id] && <ActivityLog taskId={task.id} currentUser={user} />}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* CREATE MODAL */}
      {showCreate && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480, maxHeight: "90vh", overflowY: "auto" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>{form.parent_task_id ? "New Sub Task" : "New Task"}</h2>
            <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={LS}>Project *</label>
                <select style={IS} value={form.project_id}
                  onChange={e => {
                    const pid = e.target.value;
                    setForm({ ...form, project_id: pid, engineer_ids: [] });
                    if (pid) loadProjectEngineers(pid);
                  }}
                  required disabled={!!form.parent_task_id}>
                  <option value="">Select project</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label style={LS}>Task title *</label>
                <input style={IS} placeholder="Task title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div>
                <label style={LS}>Description</label>
                <textarea style={{ ...IS, height: 60, resize: "none" }} placeholder="Details..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div>
                <label style={LS}>Assign to engineers</label>
                {!form.project_id
                  ? <p style={{ fontSize: 12, color: "var(--text-3)", padding: "6px 0" }}>Select a project first</p>
                  : <EngineerMultiSelect
                    engineers={projectEngineers(form.project_id)}
                    selected={form.engineer_ids}
                    onChange={ids => setForm({ ...form, engineer_ids: ids })}
                    loading={engLoading}
                  />
                }
              </div>
              <div>
                <label style={LS}>Verifier</label>
                <select style={IS} value={form.verifier_id} onChange={e => setForm({ ...form, verifier_id: e.target.value })}>
                  <option value="">None</option>
                  {verifiers.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
                </select>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={LS}>Priority</label>
                  <select style={IS} value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
                    <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                  </select>
                </div>
                <div>
                  <label style={LS}>Due date</label>
                  <input style={IS} type="date" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} />
                </div>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" onClick={() => { setShowCreate(false); setForm({ project_id: "", parent_task_id: "", title: "", description: "", engineer_ids: [], verifier_id: "", priority: "medium", due_date: "" }); }} style={SecBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={PriBtn}>{saving ? "Creating..." : "Create task"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* UPDATE MODAL */}
      {showUpdate && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Update Task</h2>
            <p style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 20 }}>{showUpdate.title}</p>
            <form onSubmit={handleUpdate} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={LS}>Status</label>
                <select style={IS} value={updateForm.status} onChange={e => setUpdateForm({ ...updateForm, status: e.target.value })}>
                  <option value="not_started">Not started</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                  <option value="blocked">Blocked</option>
                </select>
              </div>
              <div>
                <label style={LS}>Progress ({updateForm.progress}%)</label>
                <input type="range" min="0" max="100" step="5" value={updateForm.progress}
                  onChange={e => setUpdateForm({ ...updateForm, progress: Number(e.target.value) })}
                  style={{ width: "100%", accentColor: "var(--amber)" }} />
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "var(--text-3)", marginTop: 2 }}>
                  <span>0%</span><span>50%</span><span>100%</span>
                </div>
              </div>
              {isManager && (updateForm.status === "completed" || showUpdate.status === "completed") && (
                <div>
                  <label style={LS}>Verification status</label>
                  <select style={IS} value={updateForm.verification_status} onChange={e => setUpdateForm({ ...updateForm, verification_status: e.target.value })}>
                    <option value="not_started">Not started</option>
                    <option value="in_progress">In progress</option>
                    <option value="verified">Verified ✓</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              )}
              <div>
                <label style={LS}>What was done? (optional)</label>
                <textarea style={{ ...IS, height: 80, resize: "none" }} placeholder="Describe progress, findings, next steps..."
                  value={updateForm.note || ""} onChange={e => setUpdateForm({ ...updateForm, note: e.target.value })} />
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" onClick={() => setShowUpdate(null)} style={SecBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={PriBtn}>{saving ? "Saving..." : "Save update"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showSubEdit && <SubtaskEditModal task={showSubEdit} onClose={() => setShowSubEdit(null)} onSaved={fetchAll} />}
      {showRecurring && <RecurringTaskModal projects={projects} allUsers={allUsers} onClose={() => setShowRecurring(false)} onSaved={fetchAll} />}
    </div>
  );
}

const LS = { display: "block", fontSize: 12, fontWeight: 500, color: "var(--text-2)", marginBottom: 4 };
const IS = { width: "100%", padding: "9px 12px", border: "1px solid var(--border)", borderRadius: "var(--radius)", fontSize: 13, outline: "none", background: "white", boxSizing: "border-box" };
const PriBtn = { flex: 1, padding: "10px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600 };
const SecBtn = { flex: 1, padding: "10px", background: "var(--border)", color: "var(--text-2)", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600 };
