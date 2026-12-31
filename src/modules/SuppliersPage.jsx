import { useEffect, useRef, useState } from "react";
import { Eye, Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../authorization/AuthContext";
import { useApi } from "../useApi";
import "./SuppliersPage.css";

const fields = [
  ["supplier_name", "Supplier name", true], ["phone", "Phone", true],
  ["contact_person", "Contact person"], ["email", "Email"],
  ["kra_pin", "KRA PIN"], ["physical_address", "Physical address"],
  ["county", "County"], ["products_supplied", "Products supplied"],
];

function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const element = ref.current;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog ref={ref} className="supplier-dialog" onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <div className="supplier-heading"><h2>{title}</h2>
      <button type="button" className="supplier-close" onClick={onClose} aria-label="Close"><X size={20} /></button>
    </div>{children}
  </dialog>;
}

function SupplierForm({ supplier, onClose, onSaved }) {
  const [form, setForm] = useState(() => Object.fromEntries(fields.map(([key]) => [key, supplier?.[key] ?? ""])));
  const [active, setActive] = useState(supplier?.is_active ?? true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()]));
    if (!values.supplier_name || !values.phone) { setError("Supplier name and phone are required."); return; }
    const all = { ...values, is_active: active };
    const body = supplier ? Object.fromEntries(Object.entries(all).filter(([key, value]) => value !== (supplier[key] ?? ""))) : all;
    if (supplier && !Object.keys(body).length) { onClose(); return; }
    setSaving(true); setError("");
    try {
      await api(supplier ? "/suppliers/" + supplier.id : "/suppliers", { method: supplier ? "PATCH" : "POST", body });
      onSaved(supplier ? "Supplier updated." : "Supplier created.");
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }
  const close = () => { if (!saving) onClose(); };
  return <Dialog title={supplier ? "Edit supplier" : "Add supplier"} onClose={close}>
    <form onSubmit={submit}>
      <div className="supplier-grid">{fields.map(([key, label, required]) => <label className="field" key={key}>
        <span>{label}</span><input name={key} type={key === "email" ? "email" : key === "phone" ? "tel" : "text"}
          value={form[key]} required={!!required} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
      </label>)}</div>
      <label className="supplier-active"><input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} /> Active supplier</label>
      {error && <div className="notice error" role="alert">{error}</div>}
      <div className="supplier-actions"><button type="button" className="secondary-button" onClick={close} disabled={saving}>Cancel</button>
        <button className="primary-button" disabled={saving}>{saving ? "Saving…" : "Save supplier"}</button></div>
    </form>
  </Dialog>;
}

function SupplierDetails({ id, onClose }) {
  const { data, loading, error } = useApi("/suppliers/" + id);
  return <Dialog title="Supplier details" onClose={onClose}>
    {loading && <p>Loading supplier…</p>}
    {error && <div className="notice error" role="alert">{error}</div>}
    {data && <><h3>{data.supplier_name}</h3><dl className="supplier-grid supplier-details">
      {fields.slice(1).map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{data[key] || "—"}</dd></div>)}
      <div><dt>Status</dt><dd>{data.is_active ? "Active" : "Inactive"}</dd></div>
      <div><dt>Outstanding orders</dt><dd>{data.outstanding_orders ?? 0}</dd></div>
    </dl></>}
    <div className="supplier-actions"><button className="secondary-button" onClick={onClose}>Close</button></div>
  </Dialog>;
}

function DeleteSupplier({ supplier, onClose, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function remove() {
    setSaving(true);
    try { await api("/suppliers/" + supplier.id, { method: "DELETE" }); onSaved("Supplier deleted."); }
    catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }
  const close = () => { if (!saving) onClose(); };
  return <Dialog title="Delete supplier" onClose={close}>
    <p>Delete {supplier.supplier_name} from the supplier list?</p>
    {error && <div className="notice error" role="alert">{error}</div>}
    <div className="supplier-actions"><button className="secondary-button" onClick={close} disabled={saving}>Cancel</button>
      <button className="danger-button" onClick={remove} disabled={saving}>{saving ? "Deleting…" : "Delete supplier"}</button></div>
  </Dialog>;
}

export default function SuppliersPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi("/suppliers");
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState(null);
  const [message, setMessage] = useState("");
  const suppliers = Array.isArray(data) ? data : [];
  const shown = suppliers.filter((entry) => {
    const text = [entry.supplier_name, entry.contact_person, entry.phone, entry.email].join(" ").toLowerCase();
    return text.includes(query.trim().toLowerCase());
  });
  function open(mode, supplier) { setMessage(""); setDialog({ mode, supplier }); }
  function saved(text) { setDialog(null); setMessage(text); reload(); }
  const close = () => setDialog(null);
  return <div className="page-stack">
    <div className="page-heading"><div><div className="eyebrow">PROCUREMENT</div><h1>Suppliers</h1>
      <p className="muted">Manage supplier contacts and availability.</p></div>
      <button className="primary-button" onClick={() => open("create")}><Plus size={18} /> Add supplier</button></div>
    {message && <div className="notice success" role="status">{message}</div>}
    <section className="panel table-panel"><div className="table-toolbar">
      <label className="search-field"><Search size={18} /><input placeholder="Search suppliers" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <button className="secondary-button" onClick={reload}><RefreshCw size={16} /> Refresh</button>
    </div>
    {loading && <div className="state-message">Loading suppliers…</div>}
    {error && <div className="notice error" role="alert">{error} <button onClick={reload}>Retry</button></div>}
    {!loading && !error && (shown.length ? <div className="table-scroll"><table>
      <thead><tr><th>Supplier</th><th>Contact</th><th>Phone</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>{shown.map((entry) => <tr key={entry.id}><td>{entry.supplier_name}</td><td>{entry.contact_person || "—"}</td>
        <td>{entry.phone}</td><td>{entry.is_active ? "Active" : "Inactive"}</td>
        <td><div className="row-actions">
          <button className="secondary-button" onClick={() => open("details", entry)}><Eye size={15} /> View</button>
          <button className="secondary-button" onClick={() => open("edit", entry)}><Pencil size={15} /> Edit</button>
          {user?.role === "admin" && <button className="secondary-button delete-action" onClick={() => open("delete", entry)}><Trash2 size={15} /> Delete</button>}
        </div></td></tr>)}</tbody>
    </table></div> : <div className="state-message">No matching suppliers.</div>)}
    </section>
    {dialog?.mode === "create" && <SupplierForm onClose={close} onSaved={saved} />}
    {dialog?.mode === "edit" && <SupplierForm supplier={dialog.supplier} onClose={close} onSaved={saved} />}
    {dialog?.mode === "details" && <SupplierDetails id={dialog.supplier.id} onClose={close} />}
    {dialog?.mode === "delete" && <DeleteSupplier supplier={dialog.supplier} onClose={close} onSaved={saved} />}
  </div>;
}
