import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { useWSStore } from "../store/wsStore";
import {
  LayoutDashboard, FolderKanban, CheckSquare, Package, Wrench,
  AlertTriangle, DollarSign, ClipboardList, Bell, LogOut, Wifi, WifiOff,
  ShieldCheck, BookOpen, PenLine, HardHat, UserCheck, Settings, Archive
} from "lucide-react";

const NAV = [
  { to: "/dashboard",     label: "Dashboard",   icon: LayoutDashboard },
  { to: "/projects",      label: "Projects",    icon: FolderKanban },
  { to: "/tasks",         label: "Tasks",       icon: CheckSquare },
  { to: "/indents",       label: "Indents",     icon: Package },
  { to: "/issues",        label: "Issues",      icon: AlertTriangle },
  { to: "/daily-logs",    label: "Site diary",  icon: PenLine },
  { to: "/drawings",      label: "Drawings",    icon: BookOpen },
  { to: "/attendance",    label: "Attendance",  icon: UserCheck },
  { to: "/equipment",     label: "Equipment",   icon: Wrench },
  { to: "/budget",        label: "Financials",  icon: DollarSign,     managerOnly: true },
  { to: "/inventory",     label: "Inventory",   icon: Archive,        managerOnly: true },
  { to: "/users",         label: "Users",       icon: ShieldCheck,    adminOnly: true },
  { to: "/settings",      label: "Settings",    icon: Settings },
];

const ROLE_COLOR = {
  owner:    "#D97706",
  manager:  "#7C3AED",
  engineer: "#2563EB",
};

export default function Layout() {
  const { user, logout } = useAuthStore();
  const { connected, notifications } = useWSStore();
  const navigate = useNavigate();
  const unread = notifications.filter(n => !n.is_read).length;

  const initials = (name) => name?.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();

  const visibleNav = NAV.filter(item => {
    const role = user?.role;
    if (item.adminOnly && role !== "owner") return false;
    if (item.managerOnly && role !== "owner" && role !== "manager") return false;
    return true;
  });

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden" }}>
      {/* Sidebar */}
      <aside style={{ width: 210, background: "#111827", display: "flex", flexDirection: "column", flexShrink: 0 }}>
        {/* Logo */}
        <div style={{ padding: "18px 16px", borderBottom: "1px solid #1F2937" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, background: "#D97706", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="white"><path d="M2 15V8l7-6 7 6v7H11V10H7v5H2z"/></svg>
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "white" }}>AmbitBuilder</div>
              <div style={{ fontSize: 10, color: "#6B7280" }}>Construction Management</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: "10px 8px", overflowY: "auto" }}>
          {visibleNav.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} style={({ isActive }) => ({
              display: "flex", alignItems: "center", gap: 10, padding: "8px 12px",
              borderRadius: 8, marginBottom: 2, textDecoration: "none", fontSize: 13,
              color: isActive ? "white" : "#9CA3AF",
              background: isActive ? "#1F2937" : "transparent",
              fontWeight: isActive ? 600 : 400,
            })}>
              <Icon size={15} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User footer */}
        <div style={{ padding: "12px 8px", borderTop: "1px solid #1F2937" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", borderRadius: 8 }}>
            <div style={{ width: 30, height: 30, borderRadius: "50%", background: ROLE_COLOR[user?.role] ?? "#6B7280", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "white", flexShrink: 0 }}>
              {initials(user?.name)}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: "white", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user?.name}</div>
              <div style={{ fontSize: 10, color: "#6B7280", textTransform: "capitalize" }}>{user?.role}</div>
            </div>
            <button onClick={logout} title="Logout" style={{ background: "none", border: "none", cursor: "pointer", color: "#6B7280", padding: 2, display: "flex" }}>
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Topbar */}
        <header style={{ height: 52, background: "white", borderBottom: "1px solid #E5E7EB", display: "flex", alignItems: "center", justifyContent: "flex-end", padding: "0 24px", gap: 12, flexShrink: 0 }}>
          <div title={connected ? "Live — connected" : "Disconnected"} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: connected ? "#059669" : "#9CA3AF" }}>
            {connected ? <Wifi size={14} /> : <WifiOff size={14} />}
            {connected ? "Live" : "Offline"}
          </div>
          <button onClick={() => navigate("/notifications")} style={{ position: "relative", background: "none", border: "none", cursor: "pointer", color: "#6B7280", display: "flex" }}>
            <Bell size={18} />
            {unread > 0 && (
              <span style={{ position: "absolute", top: -4, right: -4, width: 16, height: 16, borderRadius: "50%", background: "#DC2626", color: "white", fontSize: 9, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </button>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, overflowY: "auto", padding: "24px" }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
