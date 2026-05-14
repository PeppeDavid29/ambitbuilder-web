import { useEffect, useState } from "react";
import { api } from "../api/client";
import { Bell, CheckCheck } from "lucide-react";

function timeAgo(d) {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  if (s < 86400) return `${Math.floor(s/3600)}h ago`;
  return `${Math.floor(s/86400)}d ago`;
}

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    try {
      const { data } = await api.getNotifications();
      setNotifications(data);
    } finally { setLoading(false); }
  }

  async function markAll() {
    await api.markAllRead();
    setNotifications(notifications.map(n => ({ ...n, is_read: true })));
  }

  async function markOne(id) {
    await api.markRead(id);
    setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: true } : n));
  }

  const unread = notifications.filter(n => !n.is_read).length;

  if (loading) return <div style={{ color: "var(--text-2)", textAlign: "center", paddingTop: 60 }}>Loading…</div>;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text)" }}>Notifications</h1>
          <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 2 }}>{unread > 0 ? `${unread} unread` : "All caught up"}</p>
        </div>
        {unread > 0 && (
          <button onClick={markAll} style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", background: "var(--border)", color: "var(--text-2)", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
            <CheckCheck size={14} /> Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-3)" }}>
          <Bell size={40} style={{ marginBottom: 12, opacity: 0.4 }} />
          <p>No notifications yet</p>
        </div>
      ) : (
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", overflow: "hidden" }}>
          {notifications.map((n, i) => (
            <div key={n.id} onClick={() => !n.is_read && markOne(n.id)} style={{ padding: "14px 16px", borderBottom: i < notifications.length - 1 ? "1px solid var(--border)" : "none", cursor: !n.is_read ? "pointer" : "default", background: !n.is_read ? "#FFFBEB" : "white", display: "flex", gap: 12, alignItems: "flex-start" }}>
              {!n.is_read && <div style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--amber)", flexShrink: 0, marginTop: 4 }} />}
              <div style={{ flex: 1, paddingLeft: n.is_read ? 20 : 0 }}>
                <p style={{ fontSize: 13, fontWeight: n.is_read ? 400 : 600, color: "var(--text)" }}>{n.title}</p>
                {n.message && <p style={{ fontSize: 12, color: "var(--text-2)", marginTop: 2 }}>{n.message}</p>}
                <p style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4 }}>{timeAgo(n.created_at)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
