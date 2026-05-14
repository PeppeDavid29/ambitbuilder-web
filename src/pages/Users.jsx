import { useEffect, useState } from "react";
import { api } from "../api/client";
import { Users as UsersIcon, Plus } from "lucide-react";

const ROLE_COLOR = { owner: { bg: "#FEF3C7", color: "#D97706" }, manager: { bg: "#EFF6FF", color: "#2563EB" }, engineer: { bg: "#ECFDF5", color: "#059669" } };

export default function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "engineer", phone: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { fetchUsers(); }, []);

  async function fetchUsers() {
    try { const { data } = await api.getUsers(); setUsers(data); }
    finally { setLoading(false); }
  }

  async function handleCreate(e) {
    e.preventDefault(); setSaving(true); setError("");
    try {
      await api.register(form);
      setShowCreate(false); setForm({ name: "", email: "", password: "", role: "engineer", phone: "" });
      fetchUsers();
    } catch (err) { setError(err?.response?.data?.detail || "Failed to create user"); }
    finally { setSaving(false); }
  }

  async function handleRoleChange(userId, role) {
    await api.updateUser(userId, { role });
    setSelected(null); fetchUsers();
  }

  async function handleToggleActive(userId, is_active) {
    await api.updateUser(userId, { is_active });
    setSelected(null); fetchUsers();
  }

  if (loading) return <div style={{ color: "var(--text-2)", textAlign: "center", paddingTop: 60 }}>Loading…</div>;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text)" }}>Team Members</h1>
          <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 2 }}>{users.length} users</p>
        </div>
        <button onClick={() => setShowCreate(true)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, fontSize: 13 }}>
          <Plus size={15} /> Add user
        </button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {users.map(u => {
          const rc = ROLE_COLOR[u.role] || { bg: "#F3F4F6", color: "#6B7280" };
          return (
            <div key={u.id} onClick={() => setSelected(u)} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 14, display: "flex", alignItems: "center", gap: 12, cursor: "pointer" }}>
              <div style={{ width: 38, height: 38, borderRadius: "50%", background: rc.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: rc.color, flexShrink: 0 }}>
                {u.name?.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.name}</p>
                <p style={{ fontSize: 12, color: "var(--text-2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.email}</p>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, fontWeight: 600, background: rc.bg, color: rc.color }}>{u.role}</span>
                {!u.is_active && <span style={{ fontSize: 10, color: "var(--red)" }}>Inactive</span>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Create modal */}
      {showCreate && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480, maxHeight: "90vh", overflowY: "auto" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Add Team Member</h2>
            <form onSubmit={handleCreate} autoComplete="off" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div><label style={LS}>Full name *</label><input style={IS} placeholder="" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} autoComplete="new-password" required /></div>
              <div><label style={LS}>Email *</label><input style={IS} type="email" placeholder="" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} autoComplete="new-password" required /></div>
              <div><label style={LS}>Phone</label><input style={IS} type="tel" placeholder="" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} autoComplete="new-password" /></div>
              <div><label style={LS}>Password *</label><input style={IS} type="password" placeholder="Min 6 characters" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} autoComplete="new-password" required minLength={6} /></div>
              <div><label style={LS}>Role *</label>
                <select style={IS} value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                  <option value="engineer">Site Engineer</option>
                  <option value="manager">Project Manager</option>
                  <option value="owner">Owner</option>
                </select></div>
              {error && <p style={{ fontSize: 12, color: "var(--red)", background: "var(--red-bg)", padding: "8px 12px", borderRadius: "var(--radius)" }}>{error}</p>}
              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" onClick={() => { setShowCreate(false); setError(""); }} style={SecBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={PriBtn}>{saving ? "Adding..." : "Add user"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {selected && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Manage User</h2>
            <div style={{ background: "#F9FAFB", borderRadius: 8, padding: 12, marginBottom: 16 }}>
              <p style={{ fontWeight: 600, fontSize: 14 }}>{selected.name}</p>
              <p style={{ fontSize: 12, color: "var(--text-2)" }}>{selected.email}</p>
            </div>
            <p style={{ fontSize: 12, fontWeight: 500, color: "var(--text-2)", marginBottom: 8 }}>Change role</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 16 }}>
              {["engineer", "manager", "owner"].map(r => {
                const rc = ROLE_COLOR[r];
                return (
                  <button key={r} onClick={() => handleRoleChange(selected.id, r)} style={{ padding: "8px", border: `2px solid ${selected.role === r ? "var(--amber)" : "var(--border)"}`, borderRadius: "var(--radius)", cursor: "pointer", background: selected.role === r ? "#FFFBEB" : "white", fontSize: 12, fontWeight: 600, color: selected.role === r ? "var(--amber)" : "var(--text-2)", textTransform: "capitalize" }}>
                    {r}
                  </button>
                );
              })}
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setSelected(null)} style={SecBtn}>Cancel</button>
              <button onClick={() => handleToggleActive(selected.id, !selected.is_active)} style={{ flex: 1, padding: "10px", background: selected.is_active ? "var(--red-bg)" : "var(--green-bg)", color: selected.is_active ? "var(--red)" : "var(--green)", border: `1px solid ${selected.is_active ? "#FCA5A5" : "#6EE7B7"}`, borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600 }}>
                {selected.is_active ? "Deactivate" : "Activate"}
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
const PriBtn = { flex: 1, padding: "10px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600 };
const SecBtn = { flex: 1, padding: "10px", background: "var(--border)", color: "var(--text-2)", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600 };
