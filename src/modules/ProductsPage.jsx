import { useEffect, useRef, useState } from "react";
import { Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../authorization/AuthContext";
import { useApi } from "../useApi";
import "./ProductsPage.css";

const emptyProduct = {
  item_code: "", product_name: "", category: "", brand: "", unit: "pcs",
  buying_price: "0", selling_price: "", current_stock: "0", reorder_level: "0", vat_status: "",
};
const money = (value) => "KES " + Number(value || 0).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function ProductDialog({ product, mode, onClose, onSaved, products }) {
  const dialog = useRef(null);
  const [form, setForm] = useState(() => ({ ...emptyProduct, ...product, vat_status: product?.vat_status || "" }));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => { if (element.open) element.close(); };
  }, []);

  function change(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (mode !== "delete") {
      if (![form.item_code, form.product_name, form.category].every((value) => value.trim())) {
        setError("Item code, product name and category are required."); return;
      }
      if (products.some((item) => item.id !== product?.id && item.item_code === form.item_code.trim())) {
        setError("Item code already exists."); return;
      }
      const numbers = ["buying_price", "selling_price", "reorder_level", ...(mode === "create" ? ["current_stock"] : [])];
      if (numbers.some((key) => form[key] === "" || !Number.isFinite(Number(form[key])) || Number(form[key]) < 0)) {
        setError("Prices and stock values must be nonnegative numbers."); return;
      }
    }
    setSaving(true);
    try {
      if (mode === "delete") {
        await api("/products/" + product.id, { method: "DELETE" });
        onSaved("Product deleted.");
      } else {
        const body = {
          item_code: form.item_code.trim(), product_name: form.product_name.trim(),
          category: form.category.trim(), brand: form.brand?.trim() || "", unit: form.unit?.trim() || "pcs",
          buying_price: Number(form.buying_price), selling_price: Number(form.selling_price),
          reorder_level: Number(form.reorder_level),
        };
        if (mode === "create") body.current_stock = Number(form.current_stock);
        if (form.vat_status) body.vat_status = form.vat_status;
        await api(mode === "create" ? "/products" : "/products/" + product.id, {
          method: mode === "create" ? "POST" : "PATCH", body,
        });
        onSaved(mode === "create" ? "Product created." : "Product updated.");
      }
    } catch (err) { setError(err.message || "Unable to save the product."); }
    finally { setSaving(false); }
  }

  const input = (name, label, options = {}) => <label className="field" key={name}>
    <span>{label}</span>
    <input name={name} value={form[name] ?? ""} onChange={change} {...options} />
  </label>;
  return <dialog ref={dialog} className="product-dialog" onCancel={(event) => { event.preventDefault(); if (!saving) onClose(); }}>
    <form onSubmit={submit}>
      <div className="dialog-heading">
        <h2>{mode === "create" ? "Add product" : mode === "edit" ? "Edit product" : "Delete product"}</h2>
        <button type="button" className="dialog-close" aria-label="Close" onClick={onClose} disabled={saving}><X size={20} /></button>
      </div>
      {mode === "delete" ? <p className="muted">Delete {product.product_name} ({product.item_code})? This removes it from the active product list.</p> :
        <div className="product-form-grid">
          {input("item_code", "Item code", { required: true })}
          {input("product_name", "Product name", { required: true })}
          {input("category", "Category", { required: true })}
          {input("brand", "Brand")}
          {input("unit", "Unit")}
          <label className="field"><span>VAT status</span>
            <select name="vat_status" value={form.vat_status} onChange={change}>
              {mode === "create" && <option value="">Use category setting</option>}
              <option value="vatable">Vatable</option><option value="exempt">Exempt</option>
            </select>
          </label>
          {input("buying_price", "Buying price (KES)", { type: "number", min: 0, step: "any", required: true })}
          {input("selling_price", "Selling price (KES)", { type: "number", min: 0, step: "any", required: true })}
          {mode === "create" && input("current_stock", "Initial stock", { type: "number", min: 0, step: "any", required: true })}
          {input("reorder_level", "Reorder level", { type: "number", min: 0, step: "any", required: true })}
          {mode === "edit" && <p className="muted product-stock-note">Current stock is {product.current_stock}. Use Stock Transactions to adjust it.</p>}
        </div>}
      {error && <div className="notice error" role="alert">{error}</div>}
      <div className="dialog-actions">
        <button type="button" className="secondary-button" onClick={onClose} disabled={saving}>Cancel</button>
        <button className={mode === "delete" ? "danger-button" : "primary-button"} disabled={saving}>
          {saving ? "Saving…" : mode === "delete" ? "Delete product" : "Save product"}
        </button>
      </div>
    </form>
  </dialog>;
}

export default function ProductsPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi("/products");
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState(null);
  const [message, setMessage] = useState("");
  const products = Array.isArray(data) ? data : [];
  const shown = products.filter((item) => [item.item_code, item.product_name, item.category, item.brand]
    .some((value) => String(value || "").toLowerCase().includes(query.trim().toLowerCase())));
  function saved(text) { setDialog(null); setMessage(text); reload(); }
  return <div className="page-stack">
    <div className="page-heading">
      <div><div className="eyebrow">PROCUREMENT</div><h1>Products</h1><p className="muted">Manage your product catalogue and reorder levels.</p></div>
      <button className="primary-button" onClick={() => { setMessage(""); setDialog({ mode: "create" }); }}><Plus size={18} /> Add product</button>
    </div>
    {message && <div className="notice success" role="status">{message}</div>}
    <section className="panel table-panel">
      <div className="table-toolbar">
        <label className="search-field"><Search size={18} /><input placeholder="Search products" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
        <button className="secondary-button" onClick={reload}><RefreshCw size={16} /> Refresh</button>
      </div>
      {loading && <div className="state-message">Loading products…</div>}
      {error && <div className="notice error" role="alert">{error} <button onClick={reload}>Retry</button></div>}
      {!loading && !error && (shown.length ? <div className="table-scroll"><table>
        <thead><tr><th>Item code</th><th>Product</th><th>Category</th><th>Selling price</th><th>Stock</th><th>VAT</th><th>Actions</th></tr></thead>
        <tbody>{shown.map((item) => <tr key={item.id}>
          <td>{item.item_code}</td><td>{item.product_name}</td><td>{item.category}</td>
          <td>{money(item.selling_price)}</td><td>{item.current_stock}</td><td>{item.vat_status}</td>
          <td><div className="row-actions">
            <button className="secondary-button" onClick={() => { setMessage(""); setDialog({ mode: "edit", product: item }); }}><Pencil size={15} /> Edit</button>
            {user?.role === "admin" && <button className="secondary-button delete-action" onClick={() => { setMessage(""); setDialog({ mode: "delete", product: item }); }}><Trash2 size={15} /> Delete</button>}
          </div></td>
        </tr>)}</tbody>
      </table></div> : <div className="state-message">No matching products.</div>)}
    </section>
    {dialog && <ProductDialog key={dialog.mode + (dialog.product?.id || "")} {...dialog} products={products}
      onClose={() => setDialog(null)} onSaved={saved} />}
  </div>;
}
