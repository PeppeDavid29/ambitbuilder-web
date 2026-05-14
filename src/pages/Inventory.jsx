import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuthStore } from "../store/authStore";
import { Package, AlertTriangle } from "lucide-react";

export default function Inventory() {
  const { user } = useAuthStore();
  const isManager = user?.role === "owner" || user?.role === "manager";

  const [inventory, setInventory]         = useState([]);
  const [projects, setProjects]           = useState([]);
  const [allUsers, setAllUsers]           = useState([]);
  const [projectEngineerMap, setProjectEngineerMap] = useState({}); // { projectId: [engineerIds] }
  const [loading, setLoading]             = useState(true);
  const [filterProject, setFilterProject] = useState("");
  const [filterEngineer, setFilterEngineer] = useState("");
  const [lowStockOnly, setLowStockOnly]   = useState(false);

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    try {
      const [inv, proj, usr] = await Promise.allSettled([
        api.getInventory({}),
        api.getProjects(),
        isManager ? api.getUsers() : Promise.resolve({ data: [] }),
      ]);

      const projs = proj.status === "fulfilled" ? proj.value.data : [];
      const users = usr.status === "fulfilled" ? usr.value.data : [];

      if (inv.status === "fulfilled") setInventory(inv.value.data);
      setProjects(projs);
      setAllUsers(users);

      // Build engineer → projects map
      if (isManager && projs.length > 0) {
        const map = {};
        await Promise.allSettled(
          projs.map(async p => {
            try {
              const res = await api.getProjectEngineers(p.id);
              res.data.forEach(eng => {
                if (!map[eng.id]) map[eng.id] = [];
                map[eng.id].push(p.id);
              });
            } catch { /* skip */ }
          })
        );
        setProjectEngineerMap(map);
      }
    } finally { setLoading(false); }
  }

  const projectName = (id) => projects.find(p => p.id === id)?.name || `Project ${id}`;
  const engineers = allUsers.filter(u => u.role === "engineer");

  // Apply filters
  let filtered = inventory;

  if (filterProject) {
    filtered = filtered.filter(i => String(i.project_id) === filterProject);
  } else if (filterEngineer) {
    // Show inventory for all projects assigned to this engineer
    const engProjectIds = projectEngineerMap[filterEngineer] || [];
    filtered = filtered.filter(i => engProjectIds.includes(i.project_id));
  }

  if (lowStockOnly) {
    filtered = filtered.filter(i => i.quantity <= i.reorder_level && i.reorder_level > 0);
  }

  // Group by project
  const grouped = filtered.reduce((acc, item) => {
    const key = item.project_id;
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  const totalItems = filtered.length;
  const lowStockItems = filtered.filter(i => i.quantity <= i.reorder_level && i.reorder_level > 0).length;

  if (loading) return <div style={{ color: "var(--text-2)", textAlign: "center", paddingTop: 60 }}>Loading…</div>;

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text)" }}>Site Inventory</h1>
        <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 2 }}>
          {totalItems} materials on site
          {lowStockItems > 0 && (
            <span style={{ marginLeft: 10, color: "#DC2626", fontWeight: 600 }}>
              · {lowStockItems} low stock
            </span>
          )}
        </p>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
        {/* Project filter */}
        {projects.length > 1 && (
          <select
            style={{ ...IS, maxWidth: 220 }}
            value={filterProject}
            onChange={e => { setFilterProject(e.target.value); setFilterEngineer(""); }}
          >
            <option value="">All projects</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        )}

        {/* Engineer filter — managers only */}
        {isManager && engineers.length > 0 && (
          <select
            style={{ ...IS, maxWidth: 180 }}
            value={filterEngineer}
            onChange={e => { setFilterEngineer(e.target.value); setFilterProject(""); }}
          >
            <option value="">All engineers</option>
            {engineers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        )}

        {/* Low stock toggle */}
        <button
          onClick={() => setLowStockOnly(!lowStockOnly)}
          style={{ padding: "7px 14px", borderRadius: 20, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 500, background: lowStockOnly ? "#FEF2F2" : "var(--border)", color: lowStockOnly ? "#DC2626" : "var(--text-2)", display: "flex", alignItems: "center", gap: 5 }}>
          <AlertTriangle size={12} /> Low stock only
        </button>
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-3)" }}>
          <Package size={40} style={{ marginBottom: 12, opacity: 0.4 }} />
          <p>No inventory records found</p>
          <p style={{ fontSize: 12, marginTop: 4 }}>Inventory is auto-updated when GRN deliveries are recorded</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {Object.entries(grouped).map(([projId, items]) => (
            <div key={projId}>
              {/* Project header */}
              {(!filterProject) && projects.length > 1 && (
                <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
                  {projectName(Number(projId))}
                </p>
              )}

              <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", overflow: "hidden" }}>
                {/* Table header */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 100px 80px 100px", padding: "10px 16px", background: "#F9FAFB", borderBottom: "1px solid var(--border)" }}>
                  <span style={{ fontSize: 11, fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase" }}>Material</span>
                  <span style={{ fontSize: 11, fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase", textAlign: "right" }}>In stock</span>
                  <span style={{ fontSize: 11, fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase", textAlign: "right" }}>Unit</span>
                  <span style={{ fontSize: 11, fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase", textAlign: "right" }}>Status</span>
                </div>

                {/* Rows */}
                {items.map((item, i) => {
                  const isLow = item.reorder_level > 0 && item.quantity <= item.reorder_level;
                  const isOut = item.quantity === 0;
                  return (
                    <div key={item.id} style={{ display: "grid", gridTemplateColumns: "1fr 100px 80px 100px", padding: "12px 16px", borderBottom: i < items.length - 1 ? "1px solid #F3F4F6" : "none", alignItems: "center" }}>
                      <div>
                        <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{item.material_name}</p>
                        {item.reorder_level > 0 && (
                          <p style={{ fontSize: 11, color: "var(--text-3)", marginTop: 1 }}>Reorder at: {item.reorder_level} {item.unit}</p>
                        )}
                      </div>
                      <p style={{ fontSize: 15, fontWeight: 700, color: isOut ? "#DC2626" : isLow ? "#D97706" : "var(--text)", textAlign: "right" }}>
                        {item.quantity}
                      </p>
                      <p style={{ fontSize: 13, color: "var(--text-2)", textAlign: "right" }}>{item.unit}</p>
                      <div style={{ textAlign: "right" }}>
                        {isOut ? (
                          <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: "#FEF2F2", color: "#DC2626", fontWeight: 600 }}>Out of stock</span>
                        ) : isLow ? (
                          <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: "#FFFBEB", color: "#D97706", fontWeight: 600 }}>Low stock</span>
                        ) : (
                          <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: "#ECFDF5", color: "#059669", fontWeight: 600 }}>In stock</span>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Project totals row */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 100px 80px 100px", padding: "10px 16px", background: "#FFFBEB", borderTop: "1px solid var(--border)" }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: "#D97706" }}>{items.length} material{items.length !== 1 ? "s" : ""} on site</span>
                  <span /><span />
                  <span style={{ fontSize: 11, color: "var(--text-3)", textAlign: "right" }}>
                    {items.filter(i => i.quantity <= i.reorder_level && i.reorder_level > 0).length > 0
                      ? `${items.filter(i => i.quantity <= i.reorder_level && i.reorder_level > 0).length} low stock`
                      : "All stocked"}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const IS = { width: "100%", padding: "9px 12px", border: "1px solid var(--border)", borderRadius: "var(--radius)", fontSize: 13, outline: "none", background: "white", boxSizing: "border-box" };
