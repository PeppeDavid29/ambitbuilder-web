import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuthStore } from "../store/authStore";
import { Package, Plus, CheckCircle, XCircle, Truck } from "lucide-react";

const STATUS_COLOR = {
  pending:   { bg: "#FFFBEB", color: "#D97706" },
  approved:  { bg: "#ECFDF5", color: "#059669" },
  rejected:  { bg: "#FEF2F2", color: "#DC2626" },
  delivered: { bg: "#EFF6FF", color: "#2563EB" },
};
const URGENCY_COLOR = {
  normal:   { bg: "#F3F4F6", color: "#6B7280" },
  urgent:   { bg: "#FEF3C7", color: "#D97706" },
  critical: { bg: "#FEF2F2", color: "#DC2626" },
};

function Badge({ value, map }) {
  const s = map[value] || { bg: "#F3F4F6", color: "#6B7280" };
  return (
    <span style={{ background: s.bg, color: s.color, fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 10, textTransform: "capitalize" }}>
      {value?.replace("_", " ")}
    </span>
  );
}

export default function Indents() {
  const { user } = useAuthStore();
  const isManager = user?.role === "owner" || user?.role === "manager";

  const [indents, setIndents]         = useState([]);
  const [projects, setProjects]       = useState([]);
  const [engineers, setEngineers]     = useState([]); // for manager engineer filter
  const [loading, setLoading]         = useState(true);
  const [filterStatus, setFilterStatus]   = useState("");
  const [filterEngineer, setFilterEngineer] = useState(""); // manager only
  const [showCreate, setShowCreate]   = useState(false);
  const [showApprove, setShowApprove] = useState(null);
  const [showGRN, setShowGRN]         = useState(null);
  const [form, setForm] = useState({
    project_id: "", material_name: "", quantity: "",
    unit: "bags", urgency: "normal", notes: "", required_by: ""
  });
  const [approveForm, setApproveForm] = useState({ expected_delivery: "", rejection_reason: "" });
  const [grnForm, setGrnForm]         = useState({ qty_received: "", notes: "" });
  const [saving, setSaving]           = useState(false);
  const [grnError, setGrnError]       = useState("");

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    try {
      const [i, p, u] = await Promise.allSettled([
        api.getIndents(),
        api.getProjects(),
        isManager ? api.getUsers() : Promise.resolve({ data: [] }),
      ]);
      if (i.status === "fulfilled") setIndents(i.value.data);
      if (p.status === "fulfilled") {
        const projs = p.value.data;
        setProjects(projs);
        if (projs.length === 1) setForm(f => ({ ...f, project_id: String(projs[0].id) }));
      }
      if (u.status === "fulfilled") {
        setEngineers(u.value.data.filter(usr => usr.role === "engineer"));
      }
    } finally { setLoading(false); }
  }

  async function handleCreate(e) {
    e.preventDefault(); setSaving(true);
    try {
      await api.createIndent({
        ...form,
        project_id: Number(form.project_id),
        quantity: Number(form.quantity),
        required_by: form.required_by || null
      });
      setShowCreate(false);
      setForm({ project_id: "", material_name: "", quantity: "", unit: "bags", urgency: "normal", notes: "", required_by: "" });
      fetchAll();
    } finally { setSaving(false); }
  }

  async function handleApprove() {
    setSaving(true);
    try {
      await api.updateIndent(showApprove.id, {
        status: "approved",
        expected_delivery: approveForm.expected_delivery || null
      });
      setShowApprove(null); fetchAll();
    } finally { setSaving(false); }
  }

  async function handleReject() {
    setSaving(true);
    try {
      await api.updateIndent(showApprove.id, {
        status: "rejected",
        rejection_reason: approveForm.rejection_reason
      });
      setShowApprove(null); fetchAll();
    } finally { setSaving(false); }
  }

  async function handleGRN(e) {
    e.preventDefault(); setSaving(true); setGrnError("");
    try {
      const qtyReceived = Number(grnForm.qty_received);
      if (!qtyReceived || qtyReceived <= 0) {
        setGrnError("Please enter a valid quantity received");
        setSaving(false); return;
      }
      await api.createGRN({
        indent_id:    showGRN.id,
        project_id:   showGRN.project_id,
        qty_received: qtyReceived,
        qty_ordered:  showGRN.quantity,
        photo_url:    "pending-upload",
        notes:        grnForm.notes || null,
      });
      setShowGRN(null);
      setGrnForm({ qty_received: "", notes: "" });
      fetchAll();
    } catch (err) {
      setGrnError(err?.response?.data?.detail || "Failed to record delivery");
    } finally { setSaving(false); }
  }

  const projectName = (id) => projects.find(p => p.id === id)?.name || `Project ${id}`;
  const engineerName = (id) => engineers.find(e => e.id === id)?.name || null;

  let filtered = filterStatus ? indents.filter(i => i.status === filterStatus) : indents;
  if (filterEngineer) filtered = filtered.filter(i => String(i.raised_by) === filterEngineer);

  if (loading) return <div style={{ color: "var(--text-2)", textAlign: "center", paddingTop: 60 }}>Loading…</div>;

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text)" }}>Material Indents</h1>
          <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 2 }}>{filtered.length} requests</p>
        </div>
        <button onClick={() => setShowCreate(true)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, fontSize: 13 }}>
          <Plus size={15} /> Raise indent
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
        {/* Engineer filter — managers only */}
        {isManager && engineers.length > 0 && (
          <select
            style={{ padding: "6px 10px", border: "1px solid var(--border)", borderRadius: "var(--radius)", fontSize: 12, outline: "none", background: "white", maxWidth: 180 }}
            value={filterEngineer}
            onChange={e => setFilterEngineer(e.target.value)}
          >
            <option value="">All engineers</option>
            {engineers.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        )}
        {/* Status tabs */}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {["", "pending", "approved", "rejected", "delivered"].map(s => (
            <button key={s} onClick={() => setFilterStatus(s)} style={{ padding: "5px 12px", borderRadius: 20, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 500, background: filterStatus === s ? "var(--amber)" : "var(--border)", color: filterStatus === s ? "white" : "var(--text-2)" }}>
              {s ? s.charAt(0).toUpperCase() + s.slice(1) : "All"}
            </button>
          ))}
        </div>
      </div>

      {/* Indent list */}
      {filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-3)" }}>
          <Package size={40} style={{ marginBottom: 12, opacity: 0.4 }} />
          <p>No indents found</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered.map(indent => (
            <div key={indent.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 16 }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <Badge value={indent.urgency} map={URGENCY_COLOR} />
                    <Badge value={indent.status} map={STATUS_COLOR} />
                  </div>
                  <p style={{ fontWeight: 600, fontSize: 14, color: "var(--text)" }}>{indent.material_name}</p>
                  <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 2 }}>{indent.quantity} {indent.unit}</p>
                  {/* Description / notes */}
                  {indent.notes && (
                    <p style={{ fontSize: 12, color: "var(--text-3)", marginTop: 4 }}>{indent.notes}</p>
                  )}
                  {/* Raiser name + site */}
                  <div style={{ display: "flex", gap: 10, marginTop: 6, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 11, color: "var(--text-3)" }}>📍 {projectName(indent.project_id)}</span>
                    {indent.raised_by && (
                      <span style={{ fontSize: 11, color: "var(--text-3)" }}>
                        👤 {indent.raiser_name || engineerName(indent.raised_by) || `User ${indent.raised_by}`}
                      </span>
                    )}
                  </div>
                  {indent.required_by && (
                    <p style={{ fontSize: 12, color: "var(--text-3)", marginTop: 2 }}>
                      Required by: {new Date(indent.required_by).toLocaleDateString("en-IN")}
                    </p>
                  )}
                  {indent.rejection_reason && (
                    <p style={{ fontSize: 12, color: "#DC2626", marginTop: 4 }}>Rejected: {indent.rejection_reason}</p>
                  )}
                  {indent.expected_delivery && (
                    <p style={{ fontSize: 12, color: "#059669", marginTop: 2 }}>
                      Expected delivery: {new Date(indent.expected_delivery).toLocaleDateString("en-IN")}
                    </p>
                  )}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 6, flexShrink: 0 }}>
                  {isManager && indent.status === "pending" && (
                    <button
                      onClick={() => { setShowApprove(indent); setApproveForm({ expected_delivery: "", rejection_reason: "" }); }}
                      style={{ padding: "6px 14px", background: "#EFF6FF", color: "#2563EB", border: "1px solid #BFDBFE", borderRadius: "var(--radius)", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
                      Review
                    </button>
                  )}
                  {indent.status === "approved" && (
                    <button
                      onClick={() => { setShowGRN(indent); setGrnForm({ qty_received: String(indent.quantity), notes: "" }); setGrnError(""); }}
                      style={{ padding: "6px 14px", background: "#ECFDF5", color: "#059669", border: "1px solid #6EE7B7", borderRadius: "var(--radius)", cursor: "pointer", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}>
                      <Truck size={12} /> Record delivery
                    </button>
                  )}
                </div>
              </div>
              <p style={{ fontSize: 11, color: "var(--text-3)", marginTop: 8 }}>
                {new Date(indent.created_at).toLocaleDateString("en-IN")}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* ── Create modal ── */}
      {showCreate && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480, maxHeight: "90vh", overflowY: "auto" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Raise Material Indent</h2>
            <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={LS}>Project *</label>
                {projects.length === 0 ? (
                  <p style={{ fontSize: 12, color: "#EF4444", padding: "8px 0" }}>No project assigned yet.</p>
                ) : projects.length === 1 ? (
                  <div style={{ padding: "9px 12px", background: "#F9FAFB", border: "1px solid var(--border)", borderRadius: "var(--radius)", fontSize: 13, color: "var(--text)", fontWeight: 500 }}>
                    📍 {projects[0].name}
                  </div>
                ) : (
                  <select style={IS} value={form.project_id} onChange={e => setForm({ ...form, project_id: e.target.value })} required>
                    <option value="">Select project</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                )}
              </div>
              <div>
                <label style={LS}>Material name *</label>
                <input style={IS} placeholder="Cement, Steel, Sand..." value={form.material_name} onChange={e => setForm({ ...form, material_name: e.target.value })} required />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={LS}>Quantity *</label>
                  <input style={IS} type="number" step="0.1" placeholder="50" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} required />
                </div>
                <div>
                  <label style={LS}>Unit *</label>
                  <select style={IS} value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })}>
                    {["bags","kg","tonnes","litres","pieces","metres","sqft","cft","nos","rmt","cum"].map(u => <option key={u}>{u}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={LS}>Urgency</label>
                  <select style={IS} value={form.urgency} onChange={e => setForm({ ...form, urgency: e.target.value })}>
                    <option value="normal">Normal</option>
                    <option value="urgent">Urgent</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label style={LS}>Required by</label>
                  <input style={IS} type="date" value={form.required_by} onChange={e => setForm({ ...form, required_by: e.target.value })} />
                </div>
              </div>
              <div>
                <label style={LS}>Notes</label>
                <textarea style={{ ...IS, height: 70, resize: "none" }} placeholder="Additional details..." value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" onClick={() => setShowCreate(false)} style={SecBtn}>Cancel</button>
                <button type="submit" disabled={saving || projects.length === 0} style={PriBtn}>{saving ? "Raising..." : "Raise indent"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Approve / Reject modal ── */}
      {showApprove && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Review Indent</h2>
            <div style={{ background: "#F9FAFB", borderRadius: 8, padding: 12, marginBottom: 16 }}>
              <p style={{ fontWeight: 600 }}>{showApprove.material_name}</p>
              <p style={{ fontSize: 13, color: "var(--text-2)" }}>{showApprove.quantity} {showApprove.unit}</p>
              <p style={{ fontSize: 12, color: "var(--text-3)", marginTop: 4 }}>
                📍 {projectName(showApprove.project_id)}
              </p>
              {showApprove.raised_by && (
                <p style={{ fontSize: 12, color: "var(--text-3)", marginTop: 2 }}>
                  👤 Raised by: {showApprove.raiser_name || engineerName(showApprove.raised_by) || `User ${showApprove.raised_by}`}
                </p>
              )}
              {showApprove.notes && (
                <p style={{ fontSize: 12, color: "var(--text-3)", marginTop: 4 }}>{showApprove.notes}</p>
              )}
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={LS}>Expected delivery date</label>
              <input style={IS} type="date" value={approveForm.expected_delivery} onChange={e => setApproveForm({ ...approveForm, expected_delivery: e.target.value })} />
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={LS}>Rejection reason (if rejecting)</label>
              <textarea style={{ ...IS, height: 60, resize: "none" }} placeholder="Reason..." value={approveForm.rejection_reason} onChange={e => setApproveForm({ ...approveForm, rejection_reason: e.target.value })} />
            </div>
            {/* FIX: Cancel button added */}
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setShowApprove(null)} disabled={saving} style={SecBtn}>Cancel</button>
              <button onClick={handleReject} disabled={saving} style={{ flex: 1, padding: "10px", background: "#FEF2F2", color: "#DC2626", border: "1px solid #FCA5A5", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <XCircle size={15} /> Reject
              </button>
              <button onClick={handleApprove} disabled={saving} style={{ flex: 1, padding: "10px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <CheckCircle size={15} /> Approve
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Record Delivery (GRN) modal ── */}
      {showGRN && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <Truck size={18} color="#059669" />
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>Record Delivery</h2>
            </div>
            <p style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 16 }}>
              Record what was actually received on site
            </p>
            <div style={{ background: "#F9FAFB", borderRadius: 8, padding: 12, marginBottom: 16 }}>
              <p style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 4 }}>Material ordered</p>
              <p style={{ fontWeight: 600, fontSize: 14 }}>{showGRN.material_name}</p>
              <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 2 }}>
                Ordered: <strong>{showGRN.quantity} {showGRN.unit}</strong>
              </p>
            </div>
            <form onSubmit={handleGRN} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={LS}>Quantity received *</label>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <input style={{ ...IS, flex: 1 }} type="number" step="0.1" min="0"
                    placeholder={showGRN.quantity}
                    value={grnForm.qty_received}
                    onChange={e => setGrnForm({ ...grnForm, qty_received: e.target.value })}
                    required />
                  <span style={{ fontSize: 13, color: "var(--text-2)", whiteSpace: "nowrap" }}>{showGRN.unit}</span>
                </div>
                {grnForm.qty_received && Number(grnForm.qty_received) < showGRN.quantity && (
                  <p style={{ fontSize: 12, color: "var(--amber)", marginTop: 4 }}>
                    ⚠️ Shortfall of {(showGRN.quantity - Number(grnForm.qty_received)).toFixed(1)} {showGRN.unit}
                  </p>
                )}
                {grnForm.qty_received && Number(grnForm.qty_received) === showGRN.quantity && (
                  <p style={{ fontSize: 12, color: "#059669", marginTop: 4 }}>✓ Full quantity received</p>
                )}
              </div>
              <div>
                <label style={LS}>Notes</label>
                <textarea style={{ ...IS, height: 70, resize: "none" }}
                  placeholder="e.g. 2 bags damaged, delivery slip #1234..."
                  value={grnForm.notes}
                  onChange={e => setGrnForm({ ...grnForm, notes: e.target.value })} />
              </div>
              {grnError && (
                <p style={{ fontSize: 12, color: "#DC2626", background: "#FEF2F2", padding: "8px 12px", borderRadius: "var(--radius)" }}>
                  {grnError}
                </p>
              )}
              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" onClick={() => setShowGRN(null)} style={SecBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={{ ...PriBtn, background: "#059669", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                  <Truck size={14} /> {saving ? "Saving..." : "Confirm delivery"}
                </button>
              </div>
            </form>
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
