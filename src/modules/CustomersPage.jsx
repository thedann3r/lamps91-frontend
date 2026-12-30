import { useEffect, useRef, useState } from "react";
import { Eye, Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../authorization/AuthContext";
import { useApi } from "../useApi";
import "./CustomersPage.css";

const fields = [
  ["customer_name", "Customer name", true], ["phone", "Phone", true],
  ["contact_person", "Contact person"], ["email", "Email"],
  ["kra_pin", "KRA PIN"], ["physical_address", "Physical address"],
  ["county", "County"], ["customer_type", "Customer type", true],
];
const money = (value) => new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES" }).format(Number(value || 0));

function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const element = ref.current;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog ref={ref} className="customer-dialog" onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <div className="customer-dialog-heading"><h2>{title}</h2>
      <button type="button" className="customer-close" onClick={onClose} aria-label="Close"><X size={20} /></button>
    </div>
    {children}
  </dialog>;
}

function CustomerForm({ customer, onClose, onSaved }) {
  const [form, setForm] = useState(() => Object.fromEntries(fields.map(([key]) => [key, customer?.[key] ?? (key === "customer_type" ? "commercial" : "")])));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()]));
    if (!values.customer_name || !values.phone || !values.customer_type) { setError("Name, phone and customer type are required."); return; }
    setSaving(true); setError("");
    try {
      const body = customer ? Object.fromEntries(Object.entries(values).filter(([key, value]) => value !== (customer[key] ?? ""))) : values;
      if (customer && !Object.keys(body).length) { onClose(); return; }
      await api(customer ? "/customers/" + customer.id : "/customers", { method: customer ? "PATCH" : "POST", body });
      onSaved(customer ? "Customer updated." : "Customer created.");
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }
  return <Dialog title={customer ? "Edit customer" : "Add customer"} onClose={() => { if (!saving) onClose(); }}>
    <form onSubmit={submit}>
      <div className="customer-form-grid">{fields.map(([key, label, required]) => <label className="field" key={key}>
        <span>{label}</span><input name={key} type={key === "email" ? "email" : key === "phone" ? "tel" : "text"}
          value={form[key]} required={!!required} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
      </label>)}</div>
      {error && <div className="notice error" role="alert">{error}</div>}
      <div className="customer-dialog-actions"><button type="button" className="secondary-button" onClick={onClose} disabled={saving}>Cancel</button>
        <button className="primary-button" disabled={saving}>{saving ? "Saving…" : "Save customer"}</button></div>
    </form>
  </Dialog>;
}

function CustomerDetails({ id, onClose }) {
  const { data, loading, error } = useApi("/customers/" + id + "/details");
  const stats = data?.stats || {};
  return <Dialog title="Customer details" onClose={onClose}>
    {loading && <p>Loading customer details…</p>}
    {error && <div className="notice error" role="alert">{error}</div>}
    {data && <>
      <h3>{data.customer.customer_name}</h3>
      <dl className="customer-details-grid">{fields.slice(1).map(([key, label]) => <div key={key}>
        <dt>{label}</dt><dd>{data.customer[key] || "—"}</dd>
      </div>)}<div><dt>Outstanding balance</dt><dd>{money(data.outstanding_balance)}</dd></div></dl>
      <h3>Activity summary</h3>
      <dl className="customer-details-grid">{[["total_quotations", "Quotations"], ["total_sales_orders", "Sales orders"],
        ["total_invoices", "Invoices"], ["total_payments", "Payments"], ["total_projects", "Projects"],
        ["total_spent", "Invoice total"], ["total_paid", "Total paid"]].map(([key, label]) => <div key={key}>
        <dt>{label}</dt><dd>{key === "total_spent" || key === "total_paid" ? money(stats[key]) : stats[key] ?? 0}</dd>
      </div>)}</dl>
    </>}
    <div className="customer-dialog-actions"><button className="secondary-button" onClick={onClose}>Close</button></div>
  </Dialog>;
}

function DeleteCustomer({ customer, onClose, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function remove() {
    setSaving(true);
    try { await api("/customers/" + customer.id, { method: "DELETE" }); onSaved("Customer deleted."); }
    catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }
  return <Dialog title="Delete customer" onClose={() => { if (!saving) onClose(); }}>
    <p>Delete {customer.customer_name} from the customer list?</p>
    {error && <div className="notice error" role="alert">{error}</div>}
    <div className="customer-dialog-actions"><button className="secondary-button" onClick={onClose} disabled={saving}>Cancel</button>
      <button className="danger-button" onClick={remove} disabled={saving}>{saving ? "Deleting…" : "Delete customer"}</button></div>
  </Dialog>;
}

export default function CustomersPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi("/customers");
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState(null);
  const [message, setMessage] = useState("");
  const customers = Array.isArray(data) ? data : [];
  const shown = customers.filter((entry) => [entry.customer_name, entry.contact_person, entry.phone, entry.email]
    .some((value) => String(value || "").toLowerCase().includes(query.trim().toLowerCase())));
  function open(mode, customer) { setMessage(""); setDialog({ mode, customer }); }
  function saved(text) { setDialog(null); setMessage(text); reload(); }
  const close = () => setDialog(null);
  return <div className="page-stack">
    <div className="page-heading"><div><div className="eyebrow">SALES</div><h1>Customers</h1>
      <p className="muted">Manage customer contacts and review account activity.</p></div>
      <button className="primary-button" onClick={() => open("create")}><Plus size={18} /> Add customer</button></div>
    {message && <div className="notice success" role="status">{message}</div>}
    <section className="panel table-panel"><div className="table-toolbar">
      <label className="search-field"><Search size={18} /><input placeholder="Search customers" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <button className="secondary-button" onClick={reload}><RefreshCw size={16} /> Refresh</button>
    </div>
    {loading && <div className="state-message">Loading customers…</div>}
    {error && <div className="notice error" role="alert">{error} <button onClick={reload}>Retry</button></div>}
    {!loading && !error && (shown.length ? <div className="table-scroll"><table>
      <thead><tr><th>Customer</th><th>Contact</th><th>Phone</th><th>Type</th><th>Outstanding</th><th>Actions</th></tr></thead>
      <tbody>{shown.map((entry) => <tr key={entry.id}><td>{entry.customer_name}</td><td>{entry.contact_person || "—"}</td>
        <td>{entry.phone}</td><td>{entry.customer_type}</td><td>{money(entry.outstanding_balance)}</td>
        <td><div className="row-actions">
          <button className="secondary-button" onClick={() => open("details", entry)}><Eye size={15} /> View</button>
          <button className="secondary-button" onClick={() => open("edit", entry)}><Pencil size={15} /> Edit</button>
          {user?.role === "admin" && <button className="secondary-button delete-action" onClick={() => open("delete", entry)}><Trash2 size={15} /> Delete</button>}
        </div></td></tr>)}</tbody>
    </table></div> : <div className="state-message">No matching customers.</div>)}
    </section>
    {dialog?.mode === "create" && <CustomerForm onClose={close} onSaved={saved} />}
    {dialog?.mode === "edit" && <CustomerForm customer={dialog.customer} onClose={close} onSaved={saved} />}
    {dialog?.mode === "details" && <CustomerDetails id={dialog.customer.id} onClose={close} />}
    {dialog?.mode === "delete" && <DeleteCustomer customer={dialog.customer} onClose={close} onSaved={saved} />}
  </div>;
}
