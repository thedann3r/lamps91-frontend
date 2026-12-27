import { useMemo, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { useApi } from "../useApi";

const columns = {
  "/customers": ["customer_name", "contact_person", "phone", "email", "customer_type"],
  "/quotations": ["quote_number", "customer.customer_name", "project_name", "grand_total", "status"],
  "/salesorders": ["so_number", "customer.customer_name", "so_date", "total_amount", "status"],
  "/client-lpos": ["lpo_number", "customer.customer_name", "quotation_id", "status"],
  "/invoices": ["invoice_number", "customer.customer_name", "invoice_date", "invoice_total", "balance_due", "status"],
  "/receipts": ["receipt_number", "customer.customer_name", "payment_method", "amount_received", "receipt_date"],
  "/supplier-invoices": ["invoice_number", "supplier_name", "invoice_date", "invoice_total", "balance_due", "status"],
  "/supplier-payments": ["payment_number", "supplier_id", "payment_date", "amount_paid", "payment_method"],
  "/products": ["item_code", "product_name", "category", "selling_price", "current_stock", "vat_status"],
  "/suppliers": ["supplier_name", "contact_person", "phone", "email", "is_active"],
  "/purchaseorders": ["po_number", "supplier.supplier_name", "po_date", "total_amount", "status"],
  "/stocktransactions": ["transaction_type", "product_name", "quantity_change", "reference_number", "created_at"],
  "/requisitions": ["requisition_number", "requested_by_name", "status", "created_at"],
  "/projects": ["project_name", "customer.customer_name", "status", "start_date", "end_date"],
  "/users": ["name", "email", "phone", "role", "is_active"],
};

export function formatLabel(key) {
  return key.split(".").at(-1).replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function fieldValue(row, field) {
  return field.split(".").reduce((value, key) => value?.[key], row);
}

function display(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") return "—";
  return String(value);
}

export default function ResourcePage({ item }) {
  const { data, loading, error, reload } = useApi(item.endpoint);
  const [query, setQuery] = useState("");
  const rows = Array.isArray(data) ? data : [];
  const fields = columns[item.endpoint] || ["id", "status"];
  const shown = useMemo(() => rows.filter((row) =>
    fields.some((field) => display(fieldValue(row, field)).toLowerCase().includes(query.toLowerCase().trim()))
  ), [rows, fields, query]);
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div><div className="eyebrow">{item.group.toUpperCase()}</div><h1>{item.label}</h1>
          <p className="muted">View and search {item.label.toLowerCase()} in your workspace.</p></div>
        <button className="secondary-button" onClick={reload}><RefreshCw size={16} /> Refresh</button>
      </div>
      <section className="panel table-panel">
        <div className="table-toolbar">
          <label className="search-field"><Search size={18} /><input placeholder={"Search " + item.label.toLowerCase()}
            value={query} onChange={(e) => setQuery(e.target.value)} /></label>
          <span className="muted">{shown.length} records</span>
        </div>
        {loading && <div className="state-message">Loading…</div>}
        {error && <div className="notice error" role="alert">{error} <button onClick={reload}>Retry</button></div>}
        {!loading && !error && (shown.length ? <div className="table-scroll"><table>
          <thead><tr>{fields.map((field) => <th key={field}>{formatLabel(field)}</th>)}</tr></thead>
          <tbody>{shown.map((row, index) => <tr key={row.id ?? index}>
            {fields.map((field) => <td key={field}>{display(fieldValue(row, field))}</td>)}
          </tr>)}</tbody>
        </table></div> : <div className="state-message">No matching records.</div>)}
      </section>
    </div>
  );
}
