import { useEffect, useRef, useState } from "react";
import { Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../authorization/AuthContext";
import { roleLabel } from "../navigation";
import { useApi } from "../useApi";
import "./UsersPage.css";

const roles = ["admin", "sales_officer", "finance_officer", "store_manager", "engineer"];
const blank = { name: "", email: "", phone: "", role: "sales_officer", is_active: true, password: "", confirm: "" };

function UserDialog({ mode, user, currentUser, onClose, onSaved }) {
  const dialog = useRef(null);
  const [form, setForm] = useState(() => ({ ...blank, ...user, password: "", confirm: "" }));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const ownAccount = user?.id === currentUser?.id;
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => { if (element.open) element.close(); };
  }, []);

  function change(event) {
    const { name, value, type, checked } = event.target;
    setForm((previous) => ({ ...previous, [name]: type === "checkbox" ? checked : value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (mode === "create" && form.password !== form.confirm) {
      setError("Passwords do not match."); return;
    }
    setSaving(true);
    try {
      if (mode === "delete") {
        await api("/users/" + user.id, { method: "DELETE" });
        onSaved("User deleted.");
      } else {
        const details = {
          name: form.name.trim(), email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(), role: form.role,
        };
        if (mode === "create") {
          const response = await api("/users", { method: "POST", body: { ...details, password: form.password } });
          onSaved(response.welcome_email_sent ? "User created." : "User created. The welcome email could not be confirmed.", !response.welcome_email_sent);
        } else {
          const changes = Object.fromEntries(Object.entries({ ...details, is_active: form.is_active })
            .filter(([key, value]) => value !== user[key]));
          if (!Object.keys(changes).length) { onClose(); return; }
          await api("/users/" + user.id, { method: "PATCH", body: changes });
          onSaved("User updated.");
        }
      }
    } catch (err) { setError(err.message || "Unable to save the user."); }
    finally { setSaving(false); }
  }

  return <dialog ref={dialog} className="user-dialog" onCancel={(event) => { event.preventDefault(); if (!saving) onClose(); }}>
    <form onSubmit={submit}>
      <div className="user-dialog-heading">
        <h2>{mode === "create" ? "Add user" : mode === "edit" ? "Edit user" : "Delete user"}</h2>
        <button type="button" className="user-dialog-close" onClick={onClose} disabled={saving} aria-label="Close"><X size={20} /></button>
      </div>
      {mode === "delete" ? <p className="muted">Delete {user.name}'s account? The account will be removed from the active user list.</p> :
        <div className="user-form-grid">
          <label className="field"><span>Full name</span><input name="name" value={form.name} onChange={change} required /></label>
          <label className="field"><span>Email address</span><input name="email" type="email" value={form.email} onChange={change} required /></label>
          <label className="field"><span>Phone number</span><input name="phone" type="tel" placeholder="0712345678" value={form.phone} onChange={change} required /></label>
          <label className="field"><span>Role</span><select name="role" value={form.role} onChange={change} disabled={ownAccount}>
            {roles.map((role) => <option key={role} value={role}>{roleLabel(role)}</option>)}
          </select></label>
          {mode === "create" && <>
            <label className="field"><span>Initial password</span><input name="password" type="password" autoComplete="new-password" value={form.password} onChange={change} required minLength={8} /></label>
            <label className="field"><span>Confirm password</span><input name="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={change} required minLength={8} /></label>
            <p className="muted user-form-note">Use at least 8 characters with uppercase, lowercase, a number and a special character.</p>
          </>}
          {mode === "edit" && <label className="user-checkbox"><input type="checkbox" name="is_active" checked={!!form.is_active} onChange={change} disabled={ownAccount} /> Account active</label>}
        </div>}
      {error && <div className="notice error" role="alert">{error}</div>}
      <div className="user-dialog-actions">
        <button type="button" className="secondary-button" onClick={onClose} disabled={saving}>Cancel</button>
        <button className={mode === "delete" ? "user-danger-button" : "primary-button"} disabled={saving}>
          {saving ? "Saving…" : mode === "delete" ? "Delete user" : "Save user"}
        </button>
      </div>
    </form>
  </dialog>;
}

export default function UsersPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi("/users");
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState(null);
  const users = Array.isArray(data) ? data : [];
  const shown = users.filter((entry) => [entry.name, entry.email, entry.phone, entry.role]
    .some((value) => String(value || "").toLowerCase().includes(query.trim().toLowerCase())));
  function saved(message, warning = false) {
    setDialog(null); setNotice({ message, warning }); reload();
  }
  return <div className="page-stack">
    <div className="page-heading">
      <div><div className="eyebrow">ADMINISTRATION</div><h1>Users</h1><p className="muted">Manage employee accounts and roles.</p></div>
      <button className="primary-button" onClick={() => { setNotice(null); setDialog({ mode: "create" }); }}><Plus size={18} /> Add user</button>
    </div>
    {notice && <div className={"notice " + (notice.warning ? "error" : "success")} role="status">{notice.message}</div>}
    <section className="panel table-panel">
      <div className="table-toolbar">
        <label className="search-field"><Search size={18} /><input placeholder="Search users" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
        <button className="secondary-button" onClick={reload}><RefreshCw size={16} /> Refresh</button>
      </div>
      {loading && <div className="state-message">Loading users…</div>}
      {error && <div className="notice error" role="alert">{error} <button onClick={reload}>Retry</button></div>}
      {!loading && !error && (shown.length ? <div className="table-scroll"><table>
        <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{shown.map((entry) => <tr key={entry.id}>
          <td>{entry.name}</td><td>{entry.email}</td><td>{entry.phone}</td><td>{roleLabel(entry.role)}</td>
          <td>{entry.is_active ? "Active" : "Inactive"}</td>
          <td><div className="user-row-actions">
            <button className="secondary-button" onClick={() => { setNotice(null); setDialog({ mode: "edit", user: entry }); }}><Pencil size={15} /> Edit</button>
            {entry.id !== user?.id && <button className="secondary-button user-delete" onClick={() => { setNotice(null); setDialog({ mode: "delete", user: entry }); }}><Trash2 size={15} /> Delete</button>}
          </div></td>
        </tr>)}</tbody>
      </table></div> : <div className="state-message">No matching users.</div>)}
    </section>
    {dialog && <UserDialog key={dialog.mode + (dialog.user?.id || "")} {...dialog} currentUser={user}
      onClose={() => setDialog(null)} onSaved={saved} />}
  </div>;
}
