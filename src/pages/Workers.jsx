import { useState, useEffect } from "react";
import { api } from "../api/client";
import toast from "react-hot-toast";
import { Plus, Wifi, WifiOff } from "lucide-react";

const ROLES = ["Foreman","Carpenter","Electrician","Plumber","Mason","Crane Operator","Safety Officer","Site Engineer","Welder","Laborer"];
const AVATAR_COLORS = ["#D97706","#2563EB","#059669","#DC2626","#7C3AED","#EA580C"];

export default function Workers() {
  const [workers, setWorkers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [filterOnsite, setFilterOnsite] = useState(null);
  const [form, setForm] = useState({ name:"", role:"", phone:"", email:"", certification:"", is_onsite:false, project_id:"", daily_rate:"" });

  const load = () => Promise.all([api.getWorkers(filterOnsite!==null?{is_onsite:filterOnsite}:{}), api.getProjects()]).then(([w,p])=>{setWorkers(w.data);setProjects(p.data);}).catch(console.error);
  useEffect(()=>{load();},[filterOnsite]);

  const pMap = Object.fromEntries(projects.map(p=>[p.id,p.name]));
  const initials = n => n?.split(" ").map(x=>x[0]).join("").slice(0,2).toUpperCase();

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.createWorker({...form, project_id:form.project_id?parseInt(form.project_id):null, daily_rate:form.daily_rate?parseFloat(form.daily_rate):null});
      toast.success("Worker added");
      setShowForm(false);
      setForm({name:"",role:"",phone:"",email:"",certification:"",is_onsite:false,project_id:"",daily_rate:""});
      load();
    } catch { toast.error("Failed"); }
  };

  const onsite = workers.filter(w=>w.is_onsite).length;

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
        <div>
          <h1 style={{ fontSize:20, fontWeight:700 }}>Workers</h1>
          <p style={{ fontSize:13, color:"#6B7280" }}>{onsite} on-site · {workers.length-onsite} off-site</p>
        </div>
        <button className="btn btn-primary" onClick={()=>setShowForm(!showForm)}><Plus size={15}/> Add Worker</button>
      </div>

      <div style={{ display:"flex", gap:6, marginBottom:16 }}>
        {[{label:"All",val:null},{label:"On-site",val:true},{label:"Off-site",val:false}].map(f=>(
          <button key={String(f.val)} className="btn btn-sm" onClick={()=>setFilterOnsite(f.val)} style={{ background:filterOnsite===f.val?"#D97706":"", color:filterOnsite===f.val?"white":"", borderColor:filterOnsite===f.val?"#D97706":"" }}>{f.label}</button>
        ))}
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom:16 }}>
          <form onSubmit={submit}>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:12 }}>
              <div className="form-group"><label className="form-label">Full name *</label><input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} required /></div>
              <div className="form-group"><label className="form-label">Role</label><select value={form.role} onChange={e=>setForm(f=>({...f,role:e.target.value}))}><option value="">Select…</option>{ROLES.map(r=><option key={r}>{r}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Phone</label><input value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))} /></div>
              <div className="form-group"><label className="form-label">Email</label><input type="email" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} /></div>
              <div className="form-group"><label className="form-label">Certification</label><input value={form.certification} onChange={e=>setForm(f=>({...f,certification:e.target.value}))} /></div>
              <div className="form-group"><label className="form-label">Daily rate (₹)</label><input type="number" value={form.daily_rate} onChange={e=>setForm(f=>({...f,daily_rate:e.target.value}))} /></div>
              <div className="form-group"><label className="form-label">Assign to project</label><select value={form.project_id} onChange={e=>setForm(f=>({...f,project_id:e.target.value}))}><option value="">None</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
              <div className="form-group" style={{ justifyContent:"flex-end" }}>
                <label style={{ display:"flex", alignItems:"center", gap:6, fontSize:13, cursor:"pointer", marginTop:18 }}>
                  <input type="checkbox" checked={form.is_onsite} onChange={e=>setForm(f=>({...f,is_onsite:e.target.checked}))} style={{ width:"auto" }} /> Currently on-site
                </label>
              </div>
            </div>
            <div style={{ display:"flex", gap:8 }}>
              <button type="submit" className="btn btn-sm btn-primary">Add Worker</button>
              <button type="button" className="btn btn-sm" onClick={()=>setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))", gap:12 }}>
        {workers.map((w,i) => (
          <div key={w.id} className="card card-sm">
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:10 }}>
              <div style={{ width:40, height:40, borderRadius:"50%", background:AVATAR_COLORS[i%AVATAR_COLORS.length], display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, fontWeight:700, color:"white", flexShrink:0 }}>
                {initials(w.name)}
              </div>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontWeight:600, fontSize:13 }} className="truncate">{w.name}</div>
                <div style={{ fontSize:11, color:"#6B7280" }}>{w.role??"—"}</div>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:4, fontSize:11, color:w.is_onsite?"#059669":"#9CA3AF" }}>
                {w.is_onsite?<Wifi size={12}/>:<WifiOff size={12}/>}
                {w.is_onsite?"On-site":"Off"}
              </div>
            </div>
            {w.phone && <div style={{ fontSize:11, color:"#6B7280", marginBottom:2 }}>{w.phone}</div>}
            {w.certification && <div style={{ fontSize:11, color:"#6B7280", marginBottom:6 }}>Cert: {w.certification}</div>}
            {w.project_id && <div style={{ fontSize:11, color:"#6B7280", marginBottom:8 }}>{pMap[w.project_id]?.split(" ").slice(0,3).join(" ")}</div>}
            <button className="btn btn-sm" style={{ fontSize:11 }} onClick={async()=>{await api.toggleOnsite(w.id,!w.is_onsite);load();}}>
              Mark {w.is_onsite?"off-site":"on-site"}
            </button>
          </div>
        ))}
        {workers.length===0&&<div style={{ gridColumn:"1/-1", textAlign:"center", padding:"40px 0", color:"#9CA3AF" }}>No workers found.</div>}
      </div>
    </div>
  );
}
