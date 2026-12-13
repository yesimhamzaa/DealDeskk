import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import * as api from "../api.js";
import { DEMO } from "../api.js";

export default function AuthPage() {
  const [mode, setMode] = useState("login"); // "login", "register" or "forgot"
  const [notice, setNotice] = useState(null); // answer to the forgot-password request
  const [form, setForm] = useState({ name: "", email: "", password: "", agency: "" });
  const [error, setError] = useState("");
  const { saveSession } = useAuth();
  const navigate = useNavigate();

  // One handler for every input: the input's name matches the key in `form`.
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Switching screens clears old messages.
  function switchMode(next) {
    setMode(next);
    setError("");
    setNotice(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (mode === "forgot") {
        setNotice(await api.forgotPassword(form.email)); // { message, demoLink? }
        setError("");
        return;
      }
      const data = mode === "login" ? await api.login(form) : await api.register(form);
      saveSession(data);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="card narrow auth" onSubmit={handleSubmit}>
      <h2>{mode === "login" ? "Welcome back" : mode === "register" ? "Create your account" : "Reset your password"}</h2>
      <p className="muted">
        {mode === "forgot"
          ? "Enter your email and we will create a reset link."
          : "Match every buyer to the right property, and keep your whole agency in sync."}
      </p>
      {DEMO && mode !== "forgot" && (
        <div className="demo-box">
          <b>Demo mode.</b> Sample data lives in your browser. Pick a role to fill the form:
          <div className="demo-buttons">
            <button type="button" className="btn" onClick={() => { setMode("login"); setForm({ ...form, email: "manager@demo.com", password: "demo1234" }); }}>Manager</button>
            <button type="button" className="btn" onClick={() => { setMode("login"); setForm({ ...form, email: "agent@demo.com", password: "demo1234" }); }}>Agent</button>
          </div>
        </div>
      )}
      {error && <p className="error">{error}</p>}

      {mode === "register" && (
        <>
          <input name="name" placeholder="Full name" value={form.name} onChange={handleChange} required />
          <input name="agency" placeholder="Agency name (first person creates it)" value={form.agency} onChange={handleChange} required />
        </>
      )}
      <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} required />
      {mode !== "forgot" && (
        <input name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} required />
      )}

      {notice && (
        <div className="demo-box">
          {notice.message}
          {notice.demoLink && (
            <p>Demo only (no email is sent): <Link to={notice.demoLink}>open the reset link</Link></p>
          )}
        </div>
      )}

      <button className="btn btn-primary full">
        {mode === "login" ? "Log in" : mode === "register" ? "Register" : "Send reset link"}
      </button>
      {mode === "login" && <p className="link" onClick={() => switchMode("forgot")}>Forgot password?</p>}
      <p className="link" onClick={() => switchMode(mode === "login" ? "register" : "login")}>
        {mode === "login" ? "No account? Register" : mode === "register" ? "Have an account? Log in" : "Back to log in"}
      </p>
    </form>
  );
}
