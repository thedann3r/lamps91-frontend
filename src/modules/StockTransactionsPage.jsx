import { useEffect, useRef, useState } from "react";
import { Eye, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../authorization/AuthContext";
import { useApi } from "../useApi";
import "./StockTransactionsPage.css";

const types = [
  ["grn", "Goods received (GRN)"], ["issue", "Issue"], ["return", "Return"],
  ["adjustment_positive", "Positive adjustment"], ["adjustment_negative", "Negative adjustment"],
  ["transfer_out", "Transfer out"],
];
const label = (value) => types.find(([key]) => key === value)?.[1] || value;
const money = (value) => new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES" }).format(Number(value || 0));

function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const element = ref.current;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog ref={ref} className="stock-dialog" onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <div className="stock-heading"><h2>{title}</h2>
      <button type="button" className="stock-close" onClick={onClose} aria-label="Close"><X size={20} /></button></div>
    {children}
  </dialog>;
}

function StockForm({ onClose, onSaved }) {
  const { data, loading, error: loadError, reload } = useApi("/products");
  const products = Array.isArray(data) ? data : [];
  const [form, setForm] = useState({ transaction_type: "grn", product_id: "", quantity_change: "", unit_cost: "", reference_number: "", notes: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const product = products.find((entry) => String(entry.id) === form.product_id);
  const outgoing = ["issue", "adjustment_negative", "transfer_out"].includes(form.transaction_type);
  const close = () => { if (!saving) onClose(); };
  async function submit(event) {
    event.preventDefault(); setError("");
    const quantity = Number(form.quantity_change);
    const cost = Number(form.unit_cost);
    if (!product || !Number.isFinite(quantity) || quantity <= 0 || form.unit_cost === "" || !Number.isFinite(cost) || cost < 0) {
      setError("Select a product and enter a positive quantity and valid unit cost."); return;
    }
    if (outgoing && quantity > Number(product.current_stock)) { setError("Insufficient stock for this movement."); return; }
    setSaving(true);
    try {
      await api("/stocktransactions", { method: "POST", body: { ...form, product_id: Number(form.product_id), quantity_change: quantity, unit_cost: cost } });
      onSaved("Stock transaction recorded.");
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }
  return <Dialog title="Record stock transaction" onClose={close}>
    <form onSubmit={submit}>
      {loading && <p>Loading products…</p>}
      {loadError && <div className="notice error">{loadError} <button type="button" onClick={reload}>Retry</button></div>}
      <div className="stock-grid">
        <label className="field"><span>Transaction type</span><select value={form.transaction_type} onChange={(e) => setForm({ ...form, transaction_type: e.target.value })}>
          {types.map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label>
        <label className="field"><span>Product</span><select required value={form.product_id} onChange={(e) => {
          const selected = products.find((entry) => String(entry.id) === e.target.value);
          setForm({ ...form, product_id: e.target.value, unit_cost: selected ? String(selected.buying_price ?? 0) : "" });
        }}><option value="">Select product</option>{products.map((entry) => <option key={entry.id} value={entry.id}>{entry.product_name}</option>)}</select></label>
        <label className="field"><span>Quantity</span><input type="number" min="0.000001" step="any" required value={form.quantity_change}
          onChange={(e) => setForm({ ...form, quantity_change: e.target.value })} /></label>
        <label className="field"><span>Unit cost (KES)</span><input type="number" min="0" step="any" required value={form.unit_cost}
          onChange={(e) => setForm({ ...form, unit_cost: e.target.value })} /></label>
        <label className="field"><span>Reference number</span><input value={form.reference_number}
          onChange={(e) => setForm({ ...form, reference_number: e.target.value })} /></label>
        <label className="field"><span>Notes</span><input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
      </div>
      {product && <p className="muted">Current stock {product.current_stock}</p>}
      {error && <div className="notice error" role="alert">{error}</div>}
      <div className="stock-actions"><button type="button" className="secondary-button" onClick={close} disabled={saving}>Cancel</button>
        <button className="primary-button" disabled={saving || loading || !!loadError}>{saving ? "Saving…" : "Record transaction"}</button></div>
    </form>
  </Dialog>;
}

function StockDetails({ id, onClose }) {
  const { data, loading, error } = useApi("/stocktransactions/" + id);
  return <Dialog title="Stock transaction details" onClose={onClose}>
    {loading && <p>Loading transaction…</p>}
    {error && <div className="notice error" role="alert">{error}</div>}
    {data && <dl className="stock-grid stock-details">{[
      ["Type", label(data.transaction_type)], ["Product", data.product_name], ["Quantity", data.quantity_change],
      ["Stock before", data.quantity_before], ["Stock after", data.quantity_after], ["Unit cost", money(data.unit_cost)],
      ["Reference", data.reference_number], ["Notes", data.notes], ["Performed by", data.performed_by], ["Created", data.created_at],
    ].map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value === null || value === undefined || value === "" ? "—" : value}</dd></div>)}</dl>}
    <div className="stock-actions"><button className="secondary-button" onClick={onClose}>Close</button></div>
  </Dialog>;
}

function DeleteTransaction({ transaction, onClose, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const close = () => { if (!saving) onClose(); };
  async function remove() {
    setSaving(true);
    try { await api("/stocktransactions/" + transaction.id, { method: "DELETE" }); onSaved("Transaction removed from the list. Stock was not reversed."); }
    catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }
  return <Dialog title="Delete stock transaction" onClose={close}>
    <p>Remove this transaction from the list? The backend does not reverse the stock change when deleting a transaction.</p>
    {error && <div className="notice error" role="alert">{error}</div>}
    <div className="stock-actions"><button className="secondary-button" onClick={close} disabled={saving}>Cancel</button>
      <button className="danger-button" onClick={remove} disabled={saving}>{saving ? "Deleting…" : "Delete transaction"}</button></div>
  </Dialog>;
}

export default function StockTransactionsPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi("/stocktransactions");
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState(null);
  const [message, setMessage] = useState("");
  const rows = Array.isArray(data) ? data : [];
  const shown = rows.filter((entry) => [entry.product_name, entry.transaction_type, entry.reference_number, entry.performed_by]
    .join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  function open(mode, transaction) { setMessage(""); setDialog({ mode, transaction }); }
  function saved(text) { setDialog(null); setMessage(text); reload(); }
  const close = () => setDialog(null);
  return <div className="page-stack">
    <div className="page-heading"><div><div className="eyebrow">PROCUREMENT</div><h1>Stock transactions</h1>
      <p className="muted">Record and review inventory movements.</p></div>
      <button className="primary-button" onClick={() => open("create")}><Plus size={18} /> Record transaction</button></div>
    {message && <div className="notice success" role="status">{message}</div>}
    <section className="panel table-panel"><div className="table-toolbar">
      <label className="search-field"><Search size={18} /><input placeholder="Search transactions" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      <button className="secondary-button" onClick={reload}><RefreshCw size={16} /> Refresh</button></div>
      {loading && <div className="state-message">Loading stock transactions…</div>}
      {error && <div className="notice error" role="alert">{error} <button onClick={reload}>Retry</button></div>}
      {!loading && !error && (shown.length ? <div className="table-scroll"><table>
        <thead><tr><th>Product</th><th>Type</th><th>Quantity</th><th>Before</th><th>After</th><th>Actions</th></tr></thead>
        <tbody>{shown.map((entry) => <tr key={entry.id}><td>{entry.product_name || "—"}</td><td>{label(entry.transaction_type)}</td>
          <td>{entry.quantity_change}</td><td>{entry.quantity_before}</td><td>{entry.quantity_after}</td><td><div className="row-actions">
            <button className="secondary-button" onClick={() => open("view", entry)}><Eye size={15} /> View</button>
            {user?.role === "admin" && <button className="secondary-button delete-action" onClick={() => open("delete", entry)}><Trash2 size={15} /> Delete</button>}
          </div></td></tr>)}</tbody>
      </table></div> : <div className="state-message">No matching transactions.</div>)}
    </section>
    {dialog?.mode === "create" && <StockForm onClose={close} onSaved={saved} />}
    {dialog?.mode === "view" && <StockDetails id={dialog.transaction.id} onClose={close} />}
    {dialog?.mode === "delete" && <DeleteTransaction transaction={dialog.transaction} onClose={close} onSaved={saved} />}
  </div>;
}
