import { useState } from "react";
import { useAuthStore } from "../store/authStore";
import { api } from "../api/client";
import { User, Moon, Sun } from "lucide-react";

export default function Settings() {
  const { user } = useAuthStore();
  const [form, setForm] = useState({ name: user?.name || "", phone: user?.phone || "" });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "light");

  function applyTheme(t) {
    setTheme(t);
    localStorage.setItem("theme", t);
    document.documentElement.setAttribute("data-theme", t);
  }

  async function handleSave(e) {
    e.preventDefault(); setSaving(true);
    try {
      await api.updateMe(form);
      setMsg("Profile updated successfully");
      setTimeout(() => setMsg(""), 3000);
    } finally { setSaving(false); }
  }

  return (
    <div style={{ maxWidth: 480 }}>
      <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text)", marginBottom: 20 }}>Settings</h1>

      {/* Theme */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 16, marginBottom: 16 }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 12 }}>Appearance</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {[["light", "Light", Sun], ["dark", "Dark", Moon]].map(([v, l, Icon]) => (
            <button key={v} onClick={() => applyTheme(v)} style={{ padding: "10px", border: `2px solid ${theme === v ? "var(--amber)" : "var(--border)"}`, borderRadius: "var(--radius)", cursor: "pointer", background: theme === v ? "#FFFBEB" : "white", display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <Icon size={18} color={theme === v ? "var(--amber)" : "var(--text-3)"} />
              <span style={{ fontSize: 12, fontWeight: 600, color: theme === v ? "var(--amber)" : "var(--text-2)" }}>{l}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Profile */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 16, marginBottom: 16 }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 12, display: "flex", alignItems: "center", gap: 6 }}>
          <User size={14} /> Profile
        </p>
        <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div><label style={LS}>Full name</label>
            <input style={IS} value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
          <div><label style={LS}>Phone</label>
            <input style={IS} type="tel" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} /></div>
          <div><label style={LS}>Email</label>
            <input style={{...IS, opacity: 0.6, cursor: "not-allowed"}} value={user?.email || ""} disabled /></div>
          <div><label style={LS}>Role</label>
            <input style={{...IS, opacity: 0.6, cursor: "not-allowed", textTransform: "capitalize"}} value={user?.role || ""} disabled /></div>
          {msg && <p style={{ fontSize: 12, color: "var(--green)", background: "var(--green-bg)", padding: "8px 12px", borderRadius: "var(--radius)" }}>{msg}</p>}
          <button type="submit" disabled={saving} style={{ padding: "10px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600 }}>
            {saving ? "Saving..." : "Save changes"}
          </button>
        </form>
      </div>

      {/* About */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 16 }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 10 }}>About</p>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
          <span style={{ fontSize: 12, color: "var(--text-2)" }}>Version</span>
          <span style={{ fontSize: 12, color: "var(--text)" }}>1.0.0</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ fontSize: 12, color: "var(--text-2)" }}>Platform</span>
          <span style={{ fontSize: 12, color: "var(--text)" }}>AmbitBuilder PWA</span>
        </div>
      </div>
    </div>
  );
}

const LS = { display: "block", fontSize: 12, fontWeight: 500, color: "var(--text-2)", marginBottom: 4 };
const IS = { width: "100%", padding: "9px 12px", border: "1px solid var(--border)", borderRadius: "var(--radius)", fontSize: 13, outline: "none", background: "white", boxSizing: "border-box" };
