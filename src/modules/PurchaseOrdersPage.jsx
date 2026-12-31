import { useEffect, useRef, useState } from "react";
import { Eye, Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../authorization/AuthContext";
import { useApi } from "../useApi";
import "./PurchaseOrdersPage.css";

const money = (value) => new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES" }).format(Number(value || 0));
const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const newLine = () => ({ product_id: "", item_description: "", quantity_ordered: "1", quantity_received: 0, unit_price: "" });

function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const element = ref.current;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog ref={ref} className="po-dialog" onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <div className="po-heading"><h2>{title}</h2>
      <button type="button" className="po-close" onClick={onClose} aria-label="Close"><X size={20} /></button></div>
    {children}
  </dialog>;
}

function OrderForm({ order, onClose, onSaved }) {
  const suppliers = useApi("/suppliers");
  const products = useApi("/products");
  const [form, setForm] = useState(() => ({
    supplier_id: order?.supplier_id ? String(order.supplier_id) : "",
    po_date: order?.po_date || today(), required_date: order?.required_date || "",
    expected_delivery: order?.expected_delivery || "", status: order?.status || "open", notes: order?.notes || "",
  }));
  const [lines, setLines] = useState(() => order?.items?.length ? order.items.map((line) => ({
    product_id: line.product_id ? String(line.product_id) : "", item_description: line.item_description || "",
    quantity_ordered: String(line.quantity_ordered), quantity_received: Number(line.quantity_received || 0),
    unit_price: String(line.unit_price ?? ""),
  })) : [newLine()]);
  const [linesChanged, setLinesChanged] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const received = !!order?.items?.some((line) => Number(line.quantity_received) > 0);
  const supplierList = Array.isArray(suppliers.data) ? suppliers.data : [];
  const productList = Array.isArray(products.data) ? products.data : [];
  const close = () => { if (!saving) onClose(); };
  function changeLine(index, key, value) {
    setLinesChanged(true);
    setLines((previous) => previous.map((line, i) => {
      if (i !== index) return line;
      if (key === "product_id") {
        const product = productList.find((entry) => String(entry.id) === value);
        return { ...line, product_id: value, item_description: product?.product_name || "",
          unit_price: product ? String(product.buying_price ?? "") : "" };
      }
      return { ...line, [key]: value };
    }));
  }
  async function submit(event) {
    event.preventDefault(); setError("");
    if (!form.supplier_id || !form.po_date || !form.status.trim()) { setError("Supplier, order date and status are required."); return; }
    if ((!order || linesChanged) && (!lines.length || lines.some((line) =>
      (!line.product_id && !line.item_description.trim()) || !Number.isFinite(Number(line.quantity_ordered)) ||
      Number(line.quantity_ordered) <= 0 || line.unit_price === "" || !Number.isFinite(Number(line.unit_price)) || Number(line.unit_price) < 0))) {
      setError("Each line needs a product or description, a positive quantity and a valid unit price."); return;
    }
    const values = { ...form, supplier_id: Number(form.supplier_id), status: form.status.trim(), notes: form.notes.trim() };
    const body = order ? Object.fromEntries(Object.entries(values).filter(([key, value]) => value !== (order[key] ?? ""))) : values;
    if (!order || linesChanged) body.items = lines.map((line) => ({
      product_id: line.product_id ? Number(line.product_id) : null, item_description: line.item_description.trim(),
      quantity_ordered: Number(line.quantity_ordered), quantity_received: Number(line.quantity_received || 0),
      unit_price: Number(line.unit_price),
    }));
    if (order && !Object.keys(body).length) { close(); return; }
    setSaving(true);
    try {
      await api(order ? "/purchaseorders/" + order.id : "/purchaseorders", { method: order ? "PATCH" : "POST", body });
      onSaved(order ? "Purchase order updated." : "Purchase order created.");
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }
  const total = lines.reduce((sum, line) => sum + (Number(line.quantity_ordered) || 0) * (Number(line.unit_price) || 0), 0);
  return <Dialog title={order ? "Edit purchase order" : "Add purchase order"} onClose={close}>
    <form onSubmit={submit}>
      <div className="po-grid">
        <label className="field"><span>Supplier</span><select required value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}>
          <option value="">Select supplier</option>{supplierList.map((entry) => <option key={entry.id} value={entry.id}>{entry.supplier_name}</option>)}
        </select></label>
        {[["po_date", "Order date"], ["required_date", "Required date"], ["expected_delivery", "Expected delivery"]].map(([key, label]) =>
          <label className="field" key={key}><span>{label}</span><input type="date" required={key === "po_date"} value={form[key]}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>)}
        <label className="field"><span>Status</span><input required value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} /></label>
        <label className="field"><span>Notes</span><input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
      </div>
      {(suppliers.error || products.error) && <div className="notice error">{suppliers.error || products.error} <button type="button" onClick={() => { suppliers.reload(); products.reload(); }}>Retry</button></div>}
      <h3>Order items</h3>
      {received && <p className="muted">Items with recorded receipts are read-only here.</p>}
      {lines.map((line, index) => <div className="po-line" key={index}>
        <label className="field"><span>Product</span><select disabled={received} value={line.product_id} onChange={(e) => changeLine(index, "product_id", e.target.value)}>
          <option value="">Custom item</option>{productList.map((entry) => <option key={entry.id} value={entry.id}>{entry.product_name}</option>)}
        </select></label>
        <label className="field"><span>Description</span><input disabled={received} required={!line.product_id} value={line.item_description}
          onChange={(e) => changeLine(index, "item_description", e.target.value)} /></label>
        <label className="field"><span>Quantity</span><input type="number" min="0.000001" step="any" required disabled={received}
          value={line.quantity_ordered} onChange={(e) => changeLine(index, "quantity_ordered", e.target.value)} /></label>
        <label className="field"><span>Unit price</span><input type="number" min="0" step="any" required disabled={received}
          value={line.unit_price} onChange={(e) => changeLine(index, "unit_price", e.target.value)} /></label>
        {!received && <button type="button" className="secondary-button" disabled={lines.length === 1} onClick={() => {
          setLinesChanged(true); setLines((previous) => previous.filter((_, i) => i !== index));
        }}>Remove</button>}
      </div>)}
      {!received && <button type="button" className="secondary-button" onClick={() => { setLinesChanged(true); setLines((previous) => [...previous, newLine()]); }}><Plus size={16} /> Add item</button>}
      <p><strong>Order total {money(total)}</strong></p>
      {error && <div className="notice error" role="alert">{error}</div>}
      <div className="po-actions"><button type="button" className="secondary-button" disabled={saving} onClick={close}>Cancel</button>
        <button className="primary-button" disabled={saving || suppliers.loading || products.loading || !!suppliers.error || !!products.error}>{saving ? "Saving…" : "Save purchase order"}</button></div>
    </form>
  </Dialog>;
}

function OrderDetails({ id, onClose }) {
  const { data, loading, error } = useApi("/purchaseorders/" + id);
  return <Dialog title="Purchase order details" onClose={onClose}>
    {loading && <p>Loading purchase order…</p>}
    {error && <div className="notice error" role="alert">{error}</div>}
    {data && <><h3>{data.po_number}</h3><dl className="po-grid">
      {[["Supplier", data.supplier?.supplier_name], ["Order date", data.po_date], ["Required date", data.required_date],
        ["Expected delivery", data.expected_delivery], ["Status", data.status], ["Notes", data.notes],
        ["Total", money(data.total_amount)]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}
      </dl><h3>Items</h3>{(data.items || []).map((line) => <p key={line.id}>
        {line.item_description} · {line.quantity_ordered} ordered · {line.quantity_received} received · {money(line.line_total)}
      </p>)}</>}
    <div className="po-actions"><button className="secondary-button" onClick={onClose}>Close</button></div>
  </Dialog>;
}

function DeleteOrder({ order, onClose, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const close = () => { if (!saving) onClose(); };
  async function remove() {
    setSaving(true);
    try { await api("/purchaseorders/" + order.id, { method: "DELETE" }); onSaved("Purchase order deleted."); }
    catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }
  return <Dialog title="Delete purchase order" onClose={close}>
    <p>Delete {order.po_number} from the purchase order list?</p>
    {error && <div className="notice error" role="alert">{error}</div>}
    <div className="po-actions"><button className="secondary-button" onClick={close} disabled={saving}>Cancel</button>
      <button className="danger-button" onClick={remove} disabled={saving}>{saving ? "Deleting…" : "Delete purchase order"}</button></div>
  </Dialog>;
}

export default function PurchaseOrdersPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi("/purchaseorders");
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState(null);
  const [message, setMessage] = useState("");
  const orders = Array.isArray(data) ? data : [];
  const shown = orders.filter((entry) => [entry.po_number, entry.supplier?.supplier_name, entry.status]
    .join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  function open(mode, order) { setMessage(""); setDialog({ mode, order }); }
  function saved(text) { setDialog(null); setMessage(text); reload(); }
  const close = () => setDialog(null);
  return <div className="page-stack">
    <div className="page-heading"><div><div className="eyebrow">PROCUREMENT</div><h1>Purchase orders</h1>
      <p className="muted">Create and manage supplier purchase orders.</p></div>
      <button className="primary-button" onClick={() => open("create")}><Plus size={18} /> Add purchase order</button></div>
    {message && <div className="notice success" role="status">{message}</div>}
    <section className="panel table-panel"><div className="table-toolbar">
      <label className="search-field"><Search size={18} /><input placeholder="Search purchase orders" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      <button className="secondary-button" onClick={reload}><RefreshCw size={16} /> Refresh</button></div>
      {loading && <div className="state-message">Loading purchase orders…</div>}
      {error && <div className="notice error" role="alert">{error} <button onClick={reload}>Retry</button></div>}
      {!loading && !error && (shown.length ? <div className="table-scroll"><table>
        <thead><tr><th>Order number</th><th>Supplier</th><th>Date</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{shown.map((entry) => <tr key={entry.id}><td>{entry.po_number}</td><td>{entry.supplier?.supplier_name || "—"}</td>
          <td>{entry.po_date}</td><td>{money(entry.total_amount)}</td><td>{entry.status}</td><td><div className="row-actions">
            <button className="secondary-button" onClick={() => open("view", entry)}><Eye size={15} /> View</button>
            <button className="secondary-button" onClick={() => open("edit", entry)}><Pencil size={15} /> Edit</button>
            {user?.role === "admin" && <button className="secondary-button delete-action" onClick={() => open("delete", entry)}><Trash2 size={15} /> Delete</button>}
          </div></td></tr>)}</tbody>
      </table></div> : <div className="state-message">No matching purchase orders.</div>)}
    </section>
    {dialog?.mode === "create" && <OrderForm onClose={close} onSaved={saved} />}
    {dialog?.mode === "edit" && <OrderForm order={dialog.order} onClose={close} onSaved={saved} />}
    {dialog?.mode === "view" && <OrderDetails id={dialog.order.id} onClose={close} />}
    {dialog?.mode === "delete" && <DeleteOrder order={dialog.order} onClose={close} onSaved={saved} />}
  </div>;
}
