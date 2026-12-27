import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Sun } from "lucide-react";
import { api } from "../api";
import { useAuth } from "./AuthContext";
import { Brand } from "../MainLayout";

function AuthFrame({ children }) {
  return (
    <main className="auth-shell">
      <section className="auth-visual">
        <Brand />
        <div className="auth-visual-copy">
          <div className="eyebrow light"><Sun size={16} /> ENERGY OPERATIONS</div>
          <h1>Powering every part of your business.</h1>
          <p>Manage sales, inventory, purchasing and finance from one workspace.</p>
        </div>
        <div className="solar-art" aria-hidden="true">
          <div className="solar-disc" /><div className="solar-grid" />
        </div>
        <small className="auth-visual-footer">LAMPS91 ENERGIES LTD · OPERATIONS PORTAL</small>
      </section>
      <section className="auth-panel"><div className="auth-card">{children}</div></section>
    </main>
  );
}

function PasswordField({ label, value, onChange, autoComplete }) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="field">
      <span>{label}</span>
      <span className="password-wrap">
        <input type={visible ? "text" : "password"} value={value} onChange={onChange}
          autoComplete={autoComplete} required />
        <button type="button" className="password-toggle" onClick={() => setVisible(!visible)}
          aria-label={visible ? "Hide password" : "Show password"}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
      </span>
    </label>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <AuthFrame>
      <div className="auth-icon"><LockKeyhole size={23} /></div>
      <div className="eyebrow">SECURE WORKSPACE</div>
      <h2>Sign in to LAMPS91</h2>
      <p className="muted">Enter your account details to continue.</p>
      <form className="auth-form" onSubmit={submit}>
        <label className="field"><span>Email address</span>
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <PasswordField label="Password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        <Link className="form-link" to="/forgot-password">Forgot password?</Link>
        {error && <div className="notice error" role="alert">{error}</div>}
        <button className="primary-button" disabled={loading}>{loading ? "Signing in…" : "Sign in"} <ArrowRight size={18} /></button>
        <p className="muted">Need an account? <Link to="/signup">Create an account</Link></p>
      </form>
    </AuthFrame>
  );
}

export function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);
  const [welcomeSent, setWelcomeSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (password !== confirm) { setError("Passwords do not match."); return; }
    setLoading(true);
    try {
      const data = await api("/register", {
        method: "POST",
        auth: false,
        body: { name: name.trim(), email: email.trim(), phone: phone.trim(), password },
      });
      setWelcomeSent(data.welcome_email_sent === true);
      setCreated(true);
      setPassword(""); setConfirm("");
    } catch (err) {
      setError(err.message || "Unable to create the account.");
    } finally { setLoading(false); }
  }

  return (
    <AuthFrame>
      <Link className="back-link" to="/login"><ArrowLeft size={16} /> Back to sign in</Link>
      <h2>Create an account</h2>
      <p className="muted">Register a LAMPS91 account with your email and phone number.</p>
      {created ? <div className="auth-form">
        <div className="notice success" role="status">Account created successfully.</div>
        {!welcomeSent && <div className="notice error">Your account was created, but the welcome email could not be confirmed.</div>}
        <Link className="primary-button" to="/login">Sign in <ArrowRight size={18} /></Link>
      </div> : <form className="auth-form" onSubmit={submit}>
        <label className="field"><span>Full name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
        </label>
        <label className="field"><span>Email address</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <label className="field"><span>Phone number</span>
          <input type="tel" placeholder="0712345678" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" required />
        </label>
        <PasswordField label="Password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        <PasswordField label="Confirm password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        {error && <div className="notice error" role="alert">{error}</div>}
        <button className="primary-button" disabled={loading}>{loading ? "Creating account…" : "Create account"} <ArrowRight size={18} /></button>
      </form>}
    </AuthFrame>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setError(""); setMessage(""); setLoading(true);
    try {
      const data = await api("/forgot-password", { method: "POST", body: { email: email.trim() }, auth: false });
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    } finally { setLoading(false); }
  }
  return (
    <AuthFrame>
      <Link className="back-link" to="/login"><ArrowLeft size={16} /> Back to sign in</Link>
      <h2>Forgot password?</h2>
      <p className="muted">Enter your account email to request a reset link.</p>
      <form className="auth-form" onSubmit={submit}>
        <label className="field"><span>Email address</span>
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        {message && <div className="notice success" role="status">{message}</div>}
        {error && <div className="notice error" role="alert">{error}</div>}
        <button className="primary-button" disabled={loading}>{loading ? "Sending…" : "Send reset link"} <ArrowRight size={18} /></button>
      </form>
    </AuthFrame>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setError(""); setMessage("");
    if (password !== confirm) { setError("Passwords do not match."); return; }
    setLoading(true);
    try {
      const data = await api("/reset-password", {
        method: "POST", auth: false, body: { token, password, confirm_password: confirm },
      });
      setMessage(data.message);
      setPassword(""); setConfirm("");
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  return (
    <AuthFrame>
      <Link className="back-link" to="/login"><ArrowLeft size={16} /> Back to sign in</Link>
      <h2>Reset password</h2>
      <p className="muted">Choose a new password for your account.</p>
      {!token ? <div className="notice error">This link is missing its token. <Link to="/forgot-password">Request a new link</Link>.</div> :
        <form className="auth-form" onSubmit={submit}>
          <PasswordField label="New password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          <PasswordField label="Confirm new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
          {message && <div className="notice success" role="status">{message} <Link to="/login">Sign in</Link></div>}
          {error && <div className="notice error" role="alert">{error}</div>}
          <button className="primary-button" disabled={loading || !!message}>{loading ? "Resetting…" : "Reset password"} <ArrowRight size={18} /></button>
        </form>}
    </AuthFrame>
  );
}
