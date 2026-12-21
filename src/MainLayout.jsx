import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { LogOut, Menu, Sun, X } from "lucide-react";
import { useAuth } from "./authorization/AuthContext";
import { navigation, roleLabel } from "./navigation";

export function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark"><Sun size={25} strokeWidth={2.4} /></span>
      <span className="brand-name">LAMPS<span>91</span><small>ENERGIES LTD</small></span>
    </div>
  );
}

export default function MainLayout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const visible = navigation.filter((item) => item.roles.includes(user?.role));
  const current = navigation.find((item) => item.path === location.pathname);
  const groups = [...new Set(visible.map((item) => item.group))];
  function signOut() {
    logout();
    navigate("/login", { replace: true });
  }
  return (
    <div className="app-shell">
      {menuOpen && <button className="scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <aside className={"sidebar" + (menuOpen ? " sidebar-open" : "")}>
        <div className="sidebar-brand">
          <Brand />
          <button className="mobile-close icon-button" onClick={() => setMenuOpen(false)} aria-label="Close navigation"><X size={20} /></button>
        </div>
        <nav className="side-nav" aria-label="Main navigation">
          {groups.map((group) => (
            <div className="nav-group" key={group}>
              <div className="nav-group-title">{group}</div>
              {visible.filter((item) => item.group === group).map(({ path, label, icon: Icon }) => (
                <NavLink key={path} to={path} end={path === "/"} onClick={() => setMenuOpen(false)}
                  className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}>
                  <Icon size={19} strokeWidth={1.8} /><span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <button className="signout" onClick={signOut}><LogOut size={18} /> Sign out</button>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="topbar-title">
            <button className="menu-toggle icon-button" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Menu size={22} /></button>
            <span>{current?.label || "Workspace"}</span>
          </div>
          <div className="user-chip">
            <span className="avatar">{(user?.name || "U").charAt(0).toUpperCase()}</span>
            <span><strong>{user?.name}</strong><small>{roleLabel(user?.role)}</small></span>
          </div>
        </header>
        <main className="main-content"><Outlet /></main>
      </div>
    </div>
  );
}
