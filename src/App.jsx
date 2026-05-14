import { useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "./store/authStore";
import { useWSStore } from "./store/wsStore";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/Projects";
import Tasks from "./pages/Tasks";
import Indents from "./pages/Indents";
import Equipment from "./pages/Equipment";
import Issues from "./pages/Issues";
import Budget from "./pages/Budget";
import DailyLogs from "./pages/DailyLogs";
import Drawings from "./pages/Drawings";
import Attendance from "./pages/Attendance";
import Notifications from "./pages/Notifications";
import Users from "./pages/Users";
import Settings from "./pages/Settings";
import Inventory from "./pages/Inventory";

function RequireAuth({ children }) {
  const { user, loading } = useAuthStore();
  const location = useLocation();
  if (loading) return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100vh", color:"#6B7280", fontSize:14 }}>
      Loading…
    </div>
  );
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

function RequireManager({ children }) {
  const { user } = useAuthStore();
  if (user?.role === "engineer") return <Navigate to="/dashboard" replace />;
  return children;
}

function RequireOwner({ children }) {
  const { user } = useAuthStore();
  if (user?.role !== "owner") return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  const { init, user } = useAuthStore();
  const { connect, disconnect } = useWSStore();

  useEffect(() => { init(); }, []);

  useEffect(() => {
    if (user) {
      const token = localStorage.getItem("access_token");
      connect(token);
    } else {
      disconnect();
    }
  }, [user]);

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<RequireAuth><Layout /></RequireAuth>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard"     element={<Dashboard />} />
        <Route path="projects"      element={<Projects />} />
        <Route path="tasks"         element={<Tasks />} />
        <Route path="indents"       element={<Indents />} />
        <Route path="equipment"     element={<Equipment />} />
        <Route path="issues"        element={<Issues />} />
        <Route path="daily-logs"    element={<DailyLogs />} />
        <Route path="drawings"      element={<Drawings />} />
        <Route path="attendance"    element={<Attendance />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="settings"      element={<Settings />} />
        <Route path="budget"        element={<RequireManager><Budget /></RequireManager>} />
        <Route path="inventory"     element={<RequireManager><Inventory /></RequireManager>} />
        <Route path="users"         element={<RequireOwner><Users /></RequireOwner>} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
