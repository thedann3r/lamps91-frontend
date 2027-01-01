import { useEffect, useRef, useState } from "react";
import { Check, Download, Eye, Pencil, Plus, RefreshCw, Search, ShoppingCart, Trash2, X } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../authorization/AuthContext";
import { useApi } from "../useApi";
import "./RequisitionsPage.css";

const money = (value) => new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES" }).format(Number(value || 0));
const newLine = () => ({ product_id: "", item_description: "", quantity_requested: "1", estimated_unit_price: "", notes: "" });

function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const element = ref.current;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog ref={ref} className="req-dialog" onCancel={(e) => { e.preventDefault(); onClose(); }}>
    <div className="req-heading"><h2>{title}</h2><button type="button" className="req-close" onClick={onClose} aria-label="Close"><X size={20} /></button></div>
    {children}
  </dialog>;
}

function RequisitionForm({ entry, onClose, onSaved }) {
  const { data, loading, error: loadError, reload } = useApi("/products");
  const products = Array.isArray(data) ? data : [];
  const [department, setDepartment] = useState(entry?.department || "");
  const [justification, setJustification] = useState(entry?.justification || "");
  const [lines, setLines] = useState(() => entry?.items?.length ? entry.items.map((line) => ({
    product_id: line.product_id ? String(line.product_id) : "", item_description: line.item_description || "",
    quantity_requested: String(line.quantity_requested), estimated_unit_price: String(line.estimated_unit_price ?? 0), notes: line.notes || "",
  })) : [newLine()]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const close = () => { if (!saving) onClose(); };
  function change(index, key, value) {
    setLines((previous) => previous.map((line, i) => {
      if (i !== index) return line;
      if (key === "product_id") {
        const product = products.find((item) => String(item.id) === value);
        return { ...line, product_id: value, item_description: product?.product_name || "",
          estimated_unit_price: product ? String(product.buying_price ?? 0) : "" };
      }
      return { ...line, [key]: value };
    }));
  }
  async function submit(event) {
    event.preventDefault(); setError("");
    if (!lines.length || lines.some((line) => (!line.product_id && !line.item_description.trim()) ||
      !Number.isFinite(Number(line.quantity_requested)) || Number(line.quantity_requested) <= 0 ||
      line.estimated_unit_price === "" || !Number.isFinite(Number(line.estimated_unit_price)) || Number(line.estimated_unit_price) < 0)) {
      setError("Each item needs a product or description, positive quantity and valid estimated price."); return;
    }
    const body = { department: department.trim(), justification: justification.trim(), items: lines.map((line) => ({
      product_id: line.product_id ? Number(line.product_id) : null, item_description: line.item_description.trim(),
      quantity_requested: Number(line.quantity_requested), estimated_unit_price: Number(line.estimated_unit_price), notes: line.notes.trim(),
    })) };
    setSaving(true);
    try {
      await api(entry ? "/requisitions/" + entry.id : "/requisitions", { method: entry ? "PATCH" : "POST", body });
      onSaved(entry ? "Requisition updated." : "Requisition created.");
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }
  const total = lines.reduce((sum, line) => sum + (Number(line.quantity_requested) || 0) * (Number(line.estimated_unit_price) || 0), 0);
  return <Dialog title={entry ? "Edit requisition" : "Add requisition"} onClose={close}>
    <form onSubmit={submit}>
      <div className="req-grid">
        <label className="field"><span>Department</span><input value={department} onChange={(e) => setDepartment(e.target.value)} /></label>
        <label className="field"><span>Justification</span><input value={justification} onChange={(e) => setJustification(e.target.value)} /></label>
      </div>
      {loading && <p>Loading products…</p>}
      {loadError && <div className="notice error">{loadError} <button type="button" onClick={reload}>Retry</button></div>}
      <h3>Requested items</h3>
      {lines.map((line, index) => <div className="req-line" key={index}>
        <label className="field"><span>Product</span><select value={line.product_id} onChange={(e) => change(index, "product_id", e.target.value)}>
          <option value="">Custom item</option>{products.map((product) => <option key={product.id} value={product.id}>{product.product_name}</option>)}</select></label>
        <label className="field"><span>Description</span><input required={!line.product_id} value={line.item_description}
          onChange={(e) => change(index, "item_description", e.target.value)} /></label>
        <label className="field"><span>Quantity</span><input type="number" min="0.000001" step="any" required value={line.quantity_requested}
          onChange={(e) => change(index, "quantity_requested", e.target.value)} /></label>
        <label className="field"><span>Estimated unit price</span><input type="number" min="0" step="any" required value={line.estimated_unit_price}
          onChange={(e) => change(index, "estimated_unit_price", e.target.value)} /></label>
        <label className="field"><span>Item notes</span><input value={line.notes} onChange={(e) => change(index, "notes", e.target.value)} /></label>
        <button type="button" className="secondary-button" disabled={lines.length === 1} onClick={() => setLines((previous) => previous.filter((_, i) => i !== index))}>Remove</button>
      </div>)}
      <button type="button" className="secondary-button" onClick={() => setLines((previous) => [...previous, newLine()])}><Plus size={16} /> Add item</button>
      <p><strong>Estimated total {money(total)}</strong></p>
      {error && <div className="notice error" role="alert">{error}</div>}
      <div className="req-actions"><button type="button" className="secondary-button" onClick={close} disabled={saving}>Cancel</button>
        <button className="primary-button" disabled={saving || loading || !!loadError}>{saving ? "Saving…" : "Save requisition"}</button></div>
    </form>
  </Dialog>;
}

function Details({ id, onClose }) {
  const { data, loading, error } = useApi("/requisitions/" + id);
  return <Dialog title="Requisition details" onClose={onClose}>
    {loading && <p>Loading requisition…</p>}
    {error && <div className="notice error" role="alert">{error}</div>}
    {data && <><h3>{data.requisition_number}</h3><dl className="req-grid req-details">
      {[["Requested by", data.requested_by_name], ["Department", data.department], ["Status", data.status],
        ["Approved by", data.approved_by_name], ["Purchase order ID", data.purchase_order_id], ["Justification", data.justification]]
        .map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value || "—"}</dd></div>)}</dl>
      <h3>Items</h3>{data.items?.map((line) => <p key={line.id}>{line.item_description} · {line.quantity_requested} × {money(line.estimated_unit_price)} · {money(line.line_total)}</p>)}</>}
    <div className="req-actions"><button className="secondary-button" onClick={onClose}>Close</button></div>
  </Dialog>;
}

function ActionDialog({ mode, entry, onClose, onSaved }) {
  const { data, loading, error: loadError, reload } = useApi("/suppliers");
  const suppliers = Array.isArray(data) ? data : [];
  const [supplier, setSupplier] = useState("");
  const [requiredDate, setRequiredDate] = useState("");
  const [delivery, setDelivery] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const close = () => { if (!saving) onClose(); };
  async function submit(event) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const path = "/requisitions/" + entry.id;
      if (mode === "delete") await api(path, { method: "DELETE" });
      else if (mode === "convert") await api(path + "/convert-to-po", { method: "POST", body: {
        supplier_id: Number(supplier), required_date: requiredDate, expected_delivery: delivery,
      } });
      else await api(path + "/approve", { method: "POST", body: { status: mode === "approve" ? "approved" : "rejected", notes } });
      onSaved(mode === "convert" ? "Purchase order created." : mode === "delete" ? "Requisition deleted." : mode === "approve" ? "Requisition approved." : "Requisition rejected.");
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }
  const title = { approve: "Approve requisition", reject: "Reject requisition", convert: "Convert to purchase order", delete: "Delete requisition" }[mode];
  return <Dialog title={title} onClose={close}><form onSubmit={submit}>
    <p>{entry.requisition_number}</p>
    {mode === "convert" && <>
      {loading && <p>Loading suppliers…</p>}
      {loadError && <div className="notice error">{loadError} <button type="button" onClick={reload}>Retry</button></div>}
      <label className="field"><span>Supplier</span><select required value={supplier} onChange={(e) => setSupplier(e.target.value)}>
        <option value="">Select supplier</option>{suppliers.map((item) => <option key={item.id} value={item.id}>{item.supplier_name}</option>)}</select></label>
      <div className="req-grid"><label className="field"><span>Required date</span><input type="date" value={requiredDate} onChange={(e) => setRequiredDate(e.target.value)} /></label>
        <label className="field"><span>Expected delivery</span><input type="date" value={delivery} onChange={(e) => setDelivery(e.target.value)} /></label></div>
    </>}
    {(mode === "approve" || mode === "reject") && <label className="field"><span>Decision notes</span><input value={notes} onChange={(e) => setNotes(e.target.value)} /></label>}
    {mode === "delete" && <p>Remove this requisition from the list?</p>}
    {error && <div className="notice error" role="alert">{error}</div>}
    <div className="req-actions"><button type="button" className="secondary-button" onClick={close} disabled={saving}>Cancel</button>
      <button className={mode === "delete" ? "danger-button" : "primary-button"} disabled={saving || (mode === "convert" && (loading || !!loadError))}>
        {saving ? "Saving…" : title}</button></div>
  </form></Dialog>;
}

export default function RequisitionsPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi("/requisitions");
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState(null);
  const [message, setMessage] = useState("");
  const [pdfError, setPdfError] = useState("");
  const rows = Array.isArray(data) ? data : [];
  const shown = rows.filter((entry) => [entry.requisition_number, entry.department, entry.status, entry.requested_by_name]
    .join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const close = () => setDialog(null);
  function open(mode, entry) { setMessage(""); setPdfError(""); setDialog({ mode, entry }); }
  function saved(text) { close(); setMessage(text); reload(); }
  async function download(entry) {
    setPdfError("");
    try {
      const blob = await api("/requisitions/" + entry.id + "/pdf", { responseType: "blob" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = "requisition_" + entry.requisition_number + ".pdf";
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) { setPdfError(err.message); }
  }
  return <div className="page-stack">
    <div className="page-heading"><div><div className="eyebrow">PROCUREMENT</div><h1>Requisitions</h1>
      <p className="muted">Request items, review approvals and create purchase orders.</p></div>
      <button className="primary-button" onClick={() => open("create")}><Plus size={18} /> Add requisition</button></div>
    {message && <div className="notice success" role="status">{message}</div>}
    {pdfError && <div className="notice error" role="alert">{pdfError}</div>}
    <section className="panel table-panel"><div className="table-toolbar">
      <label className="search-field"><Search size={18} /><input placeholder="Search requisitions" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      <button className="secondary-button" onClick={reload}><RefreshCw size={16} /> Refresh</button></div>
      {loading && <div className="state-message">Loading requisitions…</div>}
      {error && <div className="notice error" role="alert">{error} <button onClick={reload}>Retry</button></div>}
      {!loading && !error && (shown.length ? <div className="table-scroll"><table>
        <thead><tr><th>Number</th><th>Department</th><th>Requested by</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{shown.map((entry) => <tr key={entry.id}><td>{entry.requisition_number}</td><td>{entry.department || "—"}</td>
          <td>{entry.requested_by_name || "—"}</td><td>{entry.status}</td><td><div className="row-actions req-row-actions">
            <button className="secondary-button" onClick={() => open("view", entry)}><Eye size={15} /> View</button>
            <button className="secondary-button" onClick={() => download(entry)}><Download size={15} /> PDF</button>
            {entry.status === "pending" && <button className="secondary-button" onClick={() => open("edit", entry)}><Pencil size={15} /> Edit</button>}
            {entry.status === "pending" && user?.role === "admin" && <>
              <button className="secondary-button" onClick={() => open("approve", entry)}><Check size={15} /> Approve</button>
              <button className="secondary-button" onClick={() => open("reject", entry)}>Reject</button></>}
            {entry.status === "approved" && !entry.purchase_order_id && <button className="secondary-button" onClick={() => open("convert", entry)}><ShoppingCart size={15} /> Convert to PO</button>}
            {user?.role === "admin" && <button className="secondary-button delete-action" onClick={() => open("delete", entry)}><Trash2 size={15} /> Delete</button>}
          </div></td></tr>)}</tbody>
      </table></div> : <div className="state-message">No matching requisitions.</div>)}
    </section>
    {dialog?.mode === "create" && <RequisitionForm onClose={close} onSaved={saved} />}
    {dialog?.mode === "edit" && <RequisitionForm entry={dialog.entry} onClose={close} onSaved={saved} />}
    {dialog?.mode === "view" && <Details id={dialog.entry.id} onClose={close} />}
    {["approve", "reject", "convert", "delete"].includes(dialog?.mode) && <ActionDialog mode={dialog.mode} entry={dialog.entry} onClose={close} onSaved={saved} />}
  </div>;
}
