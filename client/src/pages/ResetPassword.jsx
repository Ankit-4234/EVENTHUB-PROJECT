import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../utils/api";

const ResetPassword = () => {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    try {
      await api.post("/auth/reset-password", { token, password });
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Try again.");
    }
    setBusy(false);
  };

  if (!token) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h2>Reset link missing</h2>
          <p className="muted">
            This page needs the link from your email.{" "}
            <Link to="/forgot-password">Ask for a new one</Link>.
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <h2>Choose a new password</h2>
        {done ? (
          <>
            <p className="success-text">Password changed. You can log in now.</p>
            <Link className="btn-accent" to="/login">
              Go to log in
            </Link>
          </>
        ) : (
          <>
            {error && <p className="error-text">{error}</p>}
            <div className="field">
              <label htmlFor="password">New password</label>
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="confirm">Confirm new password</label>
              <input
                id="confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
              />
            </div>
            <button className="btn-accent" type="submit" disabled={busy}>
              {busy ? "Saving..." : "Change password"}
            </button>
            <p className="muted">
              Link expired? <Link to="/forgot-password">Get a new one</Link>
            </p>
          </>
        )}
      </form>
    </div>
  );
};
export default ResetPassword;
