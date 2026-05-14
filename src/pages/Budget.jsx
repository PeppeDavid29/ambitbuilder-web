import { useState, useEffect } from "react";
import { api } from "../api/client";
import { DollarSign, Plus, ChevronDown, ChevronRight } from "lucide-react";

const fmt = n => n != null ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n) : "—";

export default function Budget() {
  const [projects, setProjects] = useState([]);
  const [selected, setSelected] = useState("");
  const [summary, setSummary] = useState(null);
  const [costHeads, setCostHeads] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [raBills, setRaBills] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("overview");
  const [showCostHead, setShowCostHead] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);
  const [showRABill, setShowRABill] = useState(false);
  const [chForm, setChForm] = useState({ name: "", category: "Civil", budgeted: "" });
  const [invForm, setInvForm] = useState({ vendor: "", amount: "", cost_head_id: "", invoice_date: "", notes: "" });
  const [raForm, setRaForm] = useState({ contractor: "", bill_number: "", amount: "", period_from: "", period_to: "", notes: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => { api.getProjects().then(r => setProjects(r.data)); }, []);

  useEffect(() => {
    if (!selected) return;
    setLoading(true);
    Promise.all([
      api.getBudgetSummary(selected),
      api.getCostHeads({ project_id: selected }),
      api.getInvoices({ project_id: selected }),
      api.getRABills({ project_id: selected }),
    ]).then(([s, ch, inv, ra]) => {
      setSummary(s.data); setCostHeads(ch.data); setInvoices(inv.data); setRaBills(ra.data);
    }).finally(() => setLoading(false));
  }, [selected]);

  async function handleCreateCostHead(e) {
    e.preventDefault(); setSaving(true);
    try {
      await api.createCostHead({ project_id: Number(selected), name: chForm.name, category: chForm.category, budgeted: Number(chForm.budgeted) });
      setShowCostHead(false); setChForm({ name: "", category: "Civil", budgeted: "" });
      const [s, ch] = await Promise.all([api.getBudgetSummary(selected), api.getCostHeads({ project_id: selected })]);
      setSummary(s.data); setCostHeads(ch.data);
    } finally { setSaving(false); }
  }

  async function handleCreateInvoice(e) {
    e.preventDefault(); setSaving(true);
    try {
      await api.createInvoice({ project_id: Number(selected), vendor: invForm.vendor, amount: Number(invForm.amount), cost_head_id: invForm.cost_head_id ? Number(invForm.cost_head_id) : null, invoice_date: invForm.invoice_date || null, notes: invForm.notes || null });
      setShowInvoice(false); setInvForm({ vendor: "", amount: "", cost_head_id: "", invoice_date: "", notes: "" });
      const [s, inv] = await Promise.all([api.getBudgetSummary(selected), api.getInvoices({ project_id: selected })]);
      setSummary(s.data); setInvoices(inv.data);
    } finally { setSaving(false); }
  }

  async function handleCreateRABill(e) {
    e.preventDefault(); setSaving(true);
    try {
      await api.createRABill({ project_id: Number(selected), contractor: raForm.contractor, bill_number: raForm.bill_number, amount: Number(raForm.amount), period_from: raForm.period_from || null, period_to: raForm.period_to || null, notes: raForm.notes || null });
      setShowRABill(false); setRaForm({ contractor: "", bill_number: "", amount: "", period_from: "", period_to: "", notes: "" });
      const ra = await api.getRABills({ project_id: selected });
      setRaBills(ra.data);
    } finally { setSaving(false); }
  }

  const STATUS_COLOR = { pending: { bg: "#FEF3C7", color: "#D97706" }, approved: { bg: "#ECFDF5", color: "#059669" }, paid: { bg: "#EFF6FF", color: "#2563EB" }, rejected: { bg: "#FEF2F2", color: "#DC2626" }, submitted: { bg: "#FEF3C7", color: "#D97706" } };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: "var(--text)" }}>Financials</h1>
          <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 2 }}>Budget, invoices & RA bills</p>
        </div>
      </div>

      {/* Project selector */}
      <select style={{ ...IS, maxWidth: 320, marginBottom: 20 }} value={selected} onChange={e => setSelected(e.target.value)}>
        <option value="">Select a project</option>
        {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>

      {!selected && (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-3)" }}>
          <DollarSign size={40} style={{ marginBottom: 12, opacity: 0.4 }} />
          <p>Select a project to view financials</p>
        </div>
      )}

      {selected && loading && <div style={{ color: "var(--text-2)", textAlign: "center", paddingTop: 40 }}>Loading…</div>}

      {selected && !loading && summary && (
        <>
          {/* Summary cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 20 }}>
            {[
              { label: "Total budget", value: fmt(summary.total_budget), color: "var(--text)" },
              { label: "Total actual", value: fmt(summary.total_actual), color: summary.total_actual > summary.total_budgeted ? "var(--red)" : "var(--green)" },
              { label: "Variance", value: fmt(summary.variance), color: summary.variance >= 0 ? "var(--green)" : "var(--red)" },
            ].map(m => (
              <div key={m.label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 14 }}>
                <p style={{ fontSize: 11, color: "var(--text-2)", marginBottom: 4 }}>{m.label}</p>
                <p style={{ fontSize: 18, fontWeight: 700, color: m.color }}>{m.value}</p>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
            {[["overview", "Cost heads"], ["invoices", "Invoices"], ["ra", "RA Bills"]].map(([v, l]) => (
              <button key={v} onClick={() => setTab(v)} style={{ padding: "6px 14px", borderRadius: 20, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 500, background: tab === v ? "var(--amber)" : "var(--border)", color: tab === v ? "white" : "var(--text-2)" }}>{l}</button>
            ))}
          </div>

          {/* Cost heads tab */}
          {tab === "overview" && (
            <>
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
                <button onClick={() => setShowCostHead(true)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, fontSize: 12 }}>
                  <Plus size={13} /> Add cost head
                </button>
              </div>
              {summary.cost_heads.length === 0 ? (
                <p style={{ textAlign: "center", color: "var(--text-3)", paddingTop: 40 }}>No cost heads yet. Add one to start tracking.</p>
              ) : summary.cost_heads.map(ch => (
                <div key={ch.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 14, marginBottom: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                    <div>
                      <p style={{ fontWeight: 600, fontSize: 13, color: "var(--text)" }}>{ch.name}</p>
                      {ch.category && <p style={{ fontSize: 11, color: "var(--text-3)" }}>{ch.category}</p>}
                    </div>
                    <p style={{ fontSize: 12, color: ch.pct_used > 100 ? "var(--red)" : "var(--text-2)", fontWeight: 600 }}>{ch.pct_used}% used</p>
                  </div>
                  <div style={{ height: 5, background: "#F3F4F6", borderRadius: 3, marginBottom: 8, overflow: "hidden" }}>
                    <div style={{ width: `${Math.min(ch.pct_used, 100)}%`, height: "100%", background: ch.pct_used > 100 ? "var(--red)" : ch.pct_used > 80 ? "var(--amber)" : "var(--green)", borderRadius: 3 }} />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontSize: 12, color: "var(--text-2)" }}>Budgeted: {fmt(ch.budgeted)}</span>
                    <span style={{ fontSize: 12, color: "var(--text-2)" }}>Actual: {fmt(ch.actual)}</span>
                  </div>
                </div>
              ))}
            </>
          )}

          {/* Invoices tab */}
          {tab === "invoices" && (
            <>
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
                <button onClick={() => setShowInvoice(true)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, fontSize: 12 }}>
                  <Plus size={13} /> Add invoice
                </button>
              </div>
              {invoices.length === 0 ? <p style={{ textAlign: "center", color: "var(--text-3)", paddingTop: 40 }}>No invoices yet.</p>
              : invoices.map(inv => {
                const sc = STATUS_COLOR[inv.status] || { bg: "#F3F4F6", color: "#6B7280" };
                return (
                  <div key={inv.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 14, marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <p style={{ fontWeight: 600, fontSize: 13 }}>{inv.vendor}</p>
                      {inv.notes && <p style={{ fontSize: 12, color: "var(--text-2)" }}>{inv.notes}</p>}
                      {inv.invoice_date && <p style={{ fontSize: 11, color: "var(--text-3)" }}>{new Date(inv.invoice_date).toLocaleDateString("en-IN")}</p>}
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <p style={{ fontWeight: 700, fontSize: 14 }}>{fmt(inv.amount)}</p>
                      <span style={{ fontSize: 10, padding: "2px 7px", borderRadius: 10, fontWeight: 600, background: sc.bg, color: sc.color }}>{inv.status}</span>
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {/* RA Bills tab */}
          {tab === "ra" && (
            <>
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
                <button onClick={() => setShowRABill(true)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600, fontSize: 12 }}>
                  <Plus size={13} /> Add RA bill
                </button>
              </div>
              {raBills.length === 0 ? <p style={{ textAlign: "center", color: "var(--text-3)", paddingTop: 40 }}>No RA bills yet.</p>
              : raBills.map(bill => {
                const sc = STATUS_COLOR[bill.status] || { bg: "#F3F4F6", color: "#6B7280" };
                return (
                  <div key={bill.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 14, marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <p style={{ fontWeight: 600, fontSize: 13 }}>#{bill.bill_number} — {bill.contractor}</p>
                      {bill.period_from && <p style={{ fontSize: 11, color: "var(--text-3)" }}>{new Date(bill.period_from).toLocaleDateString("en-IN")} → {bill.period_to ? new Date(bill.period_to).toLocaleDateString("en-IN") : "—"}</p>}
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <p style={{ fontWeight: 700, fontSize: 14 }}>{fmt(bill.amount)}</p>
                      <span style={{ fontSize: 10, padding: "2px 7px", borderRadius: 10, fontWeight: 600, background: sc.bg, color: sc.color }}>{bill.status}</span>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </>
      )}

      {/* Cost head modal */}
      {showCostHead && (
        <Modal title="Add Cost Head" onClose={() => setShowCostHead(false)}>
          <form onSubmit={handleCreateCostHead} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div><label style={LS}>Name *</label><input style={IS} placeholder="Civil Work" value={chForm.name} onChange={e => setChForm({...chForm, name: e.target.value})} required /></div>
            <div><label style={LS}>Category</label>
              <select style={IS} value={chForm.category} onChange={e => setChForm({...chForm, category: e.target.value})}>
                {["Civil","MEP","Finishing","Labour","Equipment","Contingency","Other"].map(c => <option key={c}>{c}</option>)}
              </select></div>
            <div><label style={LS}>Budgeted amount (₹) *</label><input style={IS} type="number" placeholder="2000000" value={chForm.budgeted} onChange={e => setChForm({...chForm, budgeted: e.target.value})} required /></div>
            <div style={{ display: "flex", gap: 10 }}><button type="button" onClick={() => setShowCostHead(false)} style={SecBtn}>Cancel</button><button type="submit" disabled={saving} style={PriBtn}>{saving ? "Saving..." : "Add cost head"}</button></div>
          </form>
        </Modal>
      )}

      {/* Invoice modal */}
      {showInvoice && (
        <Modal title="Add Invoice" onClose={() => setShowInvoice(false)}>
          <form onSubmit={handleCreateInvoice} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div><label style={LS}>Vendor *</label><input style={IS} placeholder="Kerala Cement Suppliers" value={invForm.vendor} onChange={e => setInvForm({...invForm, vendor: e.target.value})} required /></div>
            <div><label style={LS}>Amount (₹) *</label><input style={IS} type="number" placeholder="48000" value={invForm.amount} onChange={e => setInvForm({...invForm, amount: e.target.value})} required /></div>
            <div><label style={LS}>Cost head</label>
              <select style={IS} value={invForm.cost_head_id} onChange={e => setInvForm({...invForm, cost_head_id: e.target.value})}>
                <option value="">None</option>
                {costHeads.map(ch => <option key={ch.id} value={ch.id}>{ch.name}</option>)}
              </select></div>
            <div><label style={LS}>Invoice date</label><input style={IS} type="date" value={invForm.invoice_date} onChange={e => setInvForm({...invForm, invoice_date: e.target.value})} /></div>
            <div><label style={LS}>Notes</label><input style={IS} placeholder="50 bags cement" value={invForm.notes} onChange={e => setInvForm({...invForm, notes: e.target.value})} /></div>
            <div style={{ display: "flex", gap: 10 }}><button type="button" onClick={() => setShowInvoice(false)} style={SecBtn}>Cancel</button><button type="submit" disabled={saving} style={PriBtn}>{saving ? "Saving..." : "Add invoice"}</button></div>
          </form>
        </Modal>
      )}

      {/* RA Bill modal */}
      {showRABill && (
        <Modal title="Submit RA Bill" onClose={() => setShowRABill(false)}>
          <form onSubmit={handleCreateRABill} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div><label style={LS}>Contractor *</label><input style={IS} placeholder="Kerala Construction Co" value={raForm.contractor} onChange={e => setRaForm({...raForm, contractor: e.target.value})} required /></div>
            <div><label style={LS}>Bill number *</label><input style={IS} placeholder="RA-001" value={raForm.bill_number} onChange={e => setRaForm({...raForm, bill_number: e.target.value})} required /></div>
            <div><label style={LS}>Amount (₹) *</label><input style={IS} type="number" placeholder="150000" value={raForm.amount} onChange={e => setRaForm({...raForm, amount: e.target.value})} required /></div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div><label style={LS}>Period from</label><input style={IS} type="date" value={raForm.period_from} onChange={e => setRaForm({...raForm, period_from: e.target.value})} /></div>
              <div><label style={LS}>Period to</label><input style={IS} type="date" value={raForm.period_to} onChange={e => setRaForm({...raForm, period_to: e.target.value})} /></div>
            </div>
            <div style={{ display: "flex", gap: 10 }}><button type="button" onClick={() => setShowRABill(false)} style={SecBtn}>Cancel</button><button type="submit" disabled={saving} style={PriBtn}>{saving ? "Submitting..." : "Submit RA bill"}</button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
      <div style={{ background: "white", borderRadius: "16px 16px 0 0", padding: 24, width: "100%", maxWidth: 480, maxHeight: "90vh", overflowY: "auto" }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>{title}</h2>
        {children}
      </div>
    </div>
  );
}

const LS = { display: "block", fontSize: 12, fontWeight: 500, color: "var(--text-2)", marginBottom: 4 };
const IS = { width: "100%", padding: "9px 12px", border: "1px solid var(--border)", borderRadius: "var(--radius)", fontSize: 13, outline: "none", background: "white", boxSizing: "border-box" };
const PriBtn = { flex: 1, padding: "10px", background: "var(--amber)", color: "white", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600 };
const SecBtn = { flex: 1, padding: "10px", background: "var(--border)", color: "var(--text-2)", border: "none", borderRadius: "var(--radius)", cursor: "pointer", fontWeight: 600 };
