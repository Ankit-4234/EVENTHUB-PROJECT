import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { t } from "../utils/i18n";

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    try {
      await register(form.name, form.email, form.password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || t("Registration failed"));
    }
  };
  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <h2>{t("Join EventHub")}</h2>
        {error && <p className="error-text">{error}</p>}
        <div className="field">
          <label htmlFor="name">{t("Full name")}</label>
          <input
            id="name"
            autoComplete="name"
            placeholder={t("e.g. Ankit Wosti")}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </div>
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
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            placeholder={t("At least 8 characters")}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
        </div>
        <button className="btn-accent" type="submit">
          {t("Sign up")}
        </button>
        <p className="muted">
          {t("Already have an account?")} <Link to="/login">{t("Log in")}</Link>
        </p>
      </form>
    </div>
  );
};
export default Register;
