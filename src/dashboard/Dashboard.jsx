import { Link } from "react-router-dom";
import { AlertTriangle, CircleDollarSign, ClipboardList, Package, ReceiptText, RefreshCw, Users, Warehouse } from "lucide-react";
import { useAuth } from "../authorization/AuthContext";
import { useApi } from "../useApi";
import { roleLabel } from "../navigation";

const money = (value) => "KES " + Number(value || 0).toLocaleString("en-KE", { maximumFractionDigits: 0 });

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi("/dashboard");
  const role = user?.role;
  const stats = data?.stats || {};
  const metrics = [
    { label: "Monthly sales", value: money(stats.monthly_sales), icon: CircleDollarSign, tone: "gold", roles: ["admin", "finance_officer", "sales_officer"] },
    { label: "Pending invoices", value: stats.pending_invoices?.count ?? 0, icon: ReceiptText, tone: "blue", roles: ["admin", "finance_officer"] },
    { label: "Customers", value: stats.total_customers ?? 0, icon: Users, tone: "teal", roles: ["admin", "sales_officer"] },
    { label: "Quotations", value: stats.total_quotations ?? 0, icon: ClipboardList, tone: "blue", roles: ["admin", "sales_officer"] },
    { label: "Products", value: stats.total_products ?? 0, icon: Package, tone: "teal", roles: ["admin", "store_manager"] },
    { label: "Inventory value", value: money(stats.inventory_value), icon: Warehouse, tone: "gold", roles: ["admin", "store_manager"] },
    { label: "Low stock items", value: stats.low_stock_count ?? 0, icon: AlertTriangle, tone: "gold", roles: ["admin", "store_manager"] },
  ].filter((item) => item.roles.includes(role));
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div><div className="eyebrow">WORKSPACE OVERVIEW</div><h1>Dashboard</h1>
          <p className="muted">Welcome back, {user?.name}. Here is your {roleLabel(role).toLowerCase()} workspace.</p></div>
        <button className="secondary-button" onClick={reload}><RefreshCw size={16} /> Refresh</button>
      </div>
      {loading && <div className="panel state-message">Loading dashboard…</div>}
      {error && <div className="notice error" role="alert">{error} <button onClick={reload}>Retry</button></div>}
      {!loading && !error && data && <>
        <div className="metric-grid">
          {metrics.map(({ label, value, icon: Icon, tone }) => (
            <article className="metric-card" key={label}>
              <span className={"metric-icon " + tone}><Icon size={22} /></span>
              <div><p>{label}</p><strong>{value}</strong></div>
            </article>
          ))}
        </div>
        <div className="dashboard-grid">
          {["admin", "sales_officer"].includes(role) && <section className="panel">
            <div className="panel-heading"><h2>Recent quotations</h2><Link to="/quotations">View all</Link></div>
            {data.recent_quotations?.length ? <div className="activity-list">{data.recent_quotations.map((q) => (
              <div className="activity-row" key={q.id}><span>{q.quote_number || "Quotation #" + q.id}</span><small>{q.status || "Quotation"}</small></div>
            ))}</div> : <p className="muted">No quotations yet.</p>}
          </section>}
          {["admin", "store_manager"].includes(role) && <section className="panel">
            <div className="panel-heading"><h2>Low stock</h2><Link to="/products">View products</Link></div>
            {data.low_stock_items?.length ? <div className="activity-list">{data.low_stock_items.map((p) => (
              <div className="activity-row" key={p.id}><span>{p.product_name}</span><small>{p.current_stock} available</small></div>
            ))}</div> : <p className="muted">No low stock items.</p>}
          </section>}
          {["admin", "finance_officer"].includes(role) && <section className="panel">
            <div className="panel-heading"><h2>Recent receipts</h2><Link to="/receipts">View all</Link></div>
            {data.recent_payments?.length ? <div className="activity-list">{data.recent_payments.map((r) => (
              <div className="activity-row" key={r.id}><span>{r.receipt_number || "Receipt #" + r.id}</span><small>{money(r.amount_received)}</small></div>
            ))}</div> : <p className="muted">No receipts yet.</p>}
          </section>}
        </div>
        {!metrics.length && <section className="panel"><h2>Operations workspace</h2><p className="muted">Choose a module from the navigation to get started.</p></section>}
      </>}
    </div>
  );
}
