import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { t } from "../utils/i18n";

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    try {
      await login(form.email, form.password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || t("Login failed"));
    }
  };
  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <h2>{t("Welcome back")}</h2>
        {error && <p className="error-text">{error}</p>}
        <div className="field">
          <label htmlFor="email">{t("Email")}</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder={t("you@example.com")}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="password">{t("Password")}</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder={t("Your password")}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
        </div>
        <button className="btn-accent" type="submit">
          {t("Log in")}
        </button>
        <p className="muted">
          <Link to="/forgot-password">{t("Forgot your password?")}</Link>
        </p>
        <p className="muted">
          {t("New here?")} <Link to="/register">{t("Create an account")}</Link>
        </p>
      </form>
    </div>
  );
};
export default Login;
