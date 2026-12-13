import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import * as api from "../api.js";

// Opened from the reset link: /reset-password/<token>. The token in the URL proves who is asking.
export default function ResetPassword() {
  const { token } = useParams();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (password !== confirm) return setError("Passwords do not match");
    try {
      await api.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(err.message);
    }
  }

  if (done) {
    return (
      <div className="card narrow auth">
        <h2>Password updated</h2>
        <p className="muted">You can now log in with your new password.</p>
        <Link className="btn btn-primary full" to="/login">Go to log in</Link>
      </div>
    );
  }

  return (
    <form className="card narrow auth" onSubmit={handleSubmit}>
      <h2>Choose a new password</h2>
      {error && <p className="error">{error}</p>}
      <input type="password" placeholder="New password (min 6 characters)" value={password} onChange={(e) => setPassword(e.target.value)} required />
      <input type="password" placeholder="Repeat new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
      <button className="btn btn-primary full">Save password</button>
    </form>
  );
}
