import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { useApi } from "../useApi";
import { formatLabel } from "./ResourcePage";

const views = {
  reports: [
    ["Sales", "/reports/sales"], ["VAT", "/reports/vat"],
    ["Outstanding", "/reports/outstanding"], ["Monthly sales", "/reports/monthly-sales"],
    ["KRA VAT", "/reports/kra/vat"],
  ],
  settings: [["Company", "/company-settings"], ["VAT settings", "/vat-settings"]],
};

function DataBlock({ value }) {
  if (Array.isArray(value)) {
    if (!value.length) return <p className="muted">No records.</p>;
    return <div className="data-block">{value.map((item, index) => <div className="data-entry" key={index}><DataBlock value={item} /></div>)}</div>;
  }
  if (value && typeof value === "object") {
    return <dl className="data-block">{Object.entries(value).map(([key, item]) => <div className="data-entry" key={key}>
      <dt>{formatLabel(key)}</dt><dd>{typeof item === "object" && item !== null ? <DataBlock value={item} /> : String(item ?? "—")}</dd>
    </div>)}</dl>;
  }
  return <span>{String(value ?? "—")}</span>;
}

export default function OverviewPage({ type }) {
  const [selected, setSelected] = useState(0);
  const options = views[type];
  const { data, loading, error, reload } = useApi(options[selected][1]);
  return <div className="page-stack">
    <div className="page-heading">
      <div><div className="eyebrow">ADMINISTRATION</div><h1>{type === "reports" ? "Reports" : "Settings"}</h1>
        <p className="muted">Review {type === "reports" ? "financial reports" : "workspace configuration"}.</p></div>
      <button className="secondary-button" onClick={reload}><RefreshCw size={16} /> Refresh</button>
    </div>
    <section className="panel">
      <div className="tabs">{options.map(([label], index) => <button className={selected === index ? "selected" : ""} key={label}
        onClick={() => setSelected(index)}>{label}</button>)}</div>
      {loading && <div className="state-message">Loading…</div>}
      {error && <div className="notice error">{error} <button onClick={reload}>Retry</button></div>}
      {!loading && !error && data !== null && <DataBlock value={data} />}
    </section>
  </div>;
}
