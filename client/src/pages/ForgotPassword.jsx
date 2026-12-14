import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../utils/api";
import { t } from "../utils/i18n";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      setDone(data.message);
    } catch (err) {
      setError(err.response?.data?.message || t("Something went wrong. Try again."));
    }
    setBusy(false);
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <h2>{t("Forgot your password?")}</h2>
        {done ? (
          <>
            <p className="success-text">{done}</p>
            <p className="muted">
              {t("The link works for 1 hour. If you don't see the email, check your spam folder.")}
            </p>
          </>
        ) : (
          <>
            <p className="muted">
              {t("Enter your email and we'll send you a link to choose a new password.")}
            </p>
            {error && <p className="error-text">{error}</p>}
            <div className="field">
              <label htmlFor="email">{t("Email")}</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder={t("you@example.com")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <button className="btn-accent" type="submit" disabled={busy}>
              {busy ? t("Sending...") : t("Send reset link")}
            </button>
          </>
        )}
        <p className="muted">
          <Link to="/login">{t("Back to log in")}</Link>
        </p>
      </form>
    </div>
  );
};
export default ForgotPassword;
