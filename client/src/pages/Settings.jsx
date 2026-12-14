import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { useSettings, useT } from "../context/SettingsContext";
import { CONTACT_EMAIL } from "../config";
import Icon from "../components/Icon";

const Choice = ({ label, value, options, onChange }) => (
  <div className="segmented" role="group" aria-label={label}>
    {options.map(([optionValue, text]) => (
      <button
        key={optionValue}
        type="button"
        className={value === optionValue ? "seg on" : "seg"}
        aria-pressed={value === optionValue}
        onClick={() => onChange(optionValue)}
      >
        {text}
      </button>
    ))}
  </div>
);
const Note = ({ note }) =>
  note ? (
    <p className={note.ok ? "success-text" : "error-text"} role="status">
      {note.text}
    </p>
  ) : null;

const Settings = () => {
  const { user, updateSession } = useAuth();
  const { theme, setTheme, textSize, setTextSize, language, setLanguage } =
    useSettings();
  const t = useT();

  const [emailOn, setEmailOn] = useState(null); // null while loading
  const [emailNote, setEmailNote] = useState(null);
  const [name, setName] = useState(user?.name || "");
  const [nameNote, setNameNote] = useState(null);
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [passwordNote, setPasswordNote] = useState(null);
  const [deviceNote, setDeviceNote] = useState(null);
  const [busy, setBusy] = useState("");

  useEffect(() => {
    if (!user) return;
    api
      .get("/auth/me")
      .then(({ data }) => setEmailOn(data.emailNotifications !== false))
      .catch(() => {});
  }, [user?.id]);

  const toggleEmail = async (e) => {
    const value = e.target.checked;
    setEmailOn(value); // update right away, undo if the server says no
    setEmailNote(null);
    try {
      await api.patch("/auth/preferences", { emailNotifications: value });
    } catch {
      setEmailOn(!value);
      setEmailNote({ ok: false, text: t("Could not save that setting.") });
    }
  };
  const saveName = async (e) => {
    e.preventDefault();
    setBusy("name");
    setNameNote(null);
    try {
      const { data } = await api.patch("/auth/profile", { name });
      updateSession({ user: { name: data.name } });
      setNameNote({ ok: true, text: t("Name saved.") });
    } catch (err) {
      setNameNote({ ok: false, text: err.response?.data?.message || t("Something went wrong. Try again.") });
    }
    setBusy("");
  };
  const changePassword = async (e) => {
    e.preventDefault();
    setPasswordNote(null);
    if (passwords.next !== passwords.confirm) {
      return setPasswordNote({ ok: false, text: t("The two new passwords don't match.") });
    }
    setBusy("password");
    try {
      const { data } = await api.post("/auth/change-password", {
        currentPassword: passwords.current,
        newPassword: passwords.next,
      });
      updateSession({ token: data.token });
      setPasswords({ current: "", next: "", confirm: "" });
      setPasswordNote({ ok: true, text: t("Password changed. Your other devices were logged out.") });
    } catch (err) {
      setPasswordNote({ ok: false, text: err.response?.data?.message || t("Something went wrong. Try again.") });
    }
    setBusy("");
  };
  const logoutEverywhere = async () => {
    if (!confirm(t("Log out of every other device? This device stays logged in."))) return;
    setBusy("devices");
    setDeviceNote(null);
    try {
      const { data } = await api.post("/auth/logout-all");
      updateSession({ token: data.token });
      setDeviceNote({ ok: true, text: t("Done. Your other devices were logged out.") });
    } catch (err) {
      setDeviceNote({ ok: false, text: err.response?.data?.message || t("Something went wrong. Try again.") });
    }
    setBusy("");
  };

  return (
    <div className="page form-page">
      <h1>{t("Settings")}</h1>
      <p className="page-sub">
        {t("Appearance and language are saved on this device.")}
      </p>

      <div className="settings">
        <section className="settings-card">
          <h2>{t("Appearance")}</h2>
          <div className="settings-row">
            <div>
              <strong>{t("Theme")}</strong>
              <span className="hint">{t("Dark is easier on the eyes at night.")}</span>
            </div>
            <Choice
              label={t("Theme")}
              value={theme}
              onChange={setTheme}
              options={[
                ["light", t("Light")],
                ["dark", t("Dark")],
                ["system", t("Match my device")],
              ]}
            />
          </div>
          <div className="settings-row">
            <div>
              <strong>{t("Text size")}</strong>
              <span className="hint">{t("Make everything a little bigger.")}</span>
            </div>
            <Choice
              label={t("Text size")}
              value={textSize}
              onChange={setTextSize}
              options={[
                ["normal", t("Normal")],
                ["large", t("Large")],
              ]}
            />
          </div>
        </section>

        <section className="settings-card">
          <h2>{t("Language")}</h2>
          <div className="settings-row">
            <div>
              <strong>{t("Show EventHub in")}</strong>
              <span className="hint">
                {t("Event names and descriptions stay in the language the host wrote.")}
              </span>
            </div>
            <Choice
              label={t("Language")}
              value={language}
              onChange={setLanguage}
              options={[
                ["en", "English"],
                ["ne", "नेपाली"],
              ]}
            />
          </div>
        </section>

        {user ? (
          <>
            <section className="settings-card">
              <h2>{t("Notifications")}</h2>
              {emailOn !== null && (
                <label className="settings-check">
                  <input type="checkbox" checked={emailOn} onChange={toggleEmail} />
                  <span>
                    <strong>{t("Email me about tickets, payments and messages")}</strong>
                    <span className="hint">
                      {t("Password emails are always sent.")}
                    </span>
                  </span>
                </label>
              )}
              <Note note={emailNote} />
            </section>

            <section className="settings-card">
              <h2>{t("Account")}</h2>
              <form className="settings-form" onSubmit={saveName}>
                <div className="field">
                  <label htmlFor="settings-name">{t("Your name")}</label>
                  <input
                    id="settings-name"
                    value={name}
                    maxLength={60}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                  <span className="hint">{user.email}</span>
                </div>
                <button className="btn-accent small" type="submit" disabled={busy === "name"}>
                  {t("Save name")}
                </button>
                <Note note={nameNote} />
              </form>

              <form className="settings-form" onSubmit={changePassword}>
                <h3>{t("Change password")}</h3>
                <div className="field">
                  <label htmlFor="pw-current">{t("Current password")}</label>
                  <input
                    id="pw-current"
                    type="password"
                    autoComplete="current-password"
                    value={passwords.current}
                    onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="pw-new">{t("New password")}</label>
                  <input
                    id="pw-new"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    value={passwords.next}
                    onChange={(e) => setPasswords({ ...passwords, next: e.target.value })}
                    required
                  />
                  <span className="hint">{t("At least 8 characters")}</span>
                </div>
                <div className="field">
                  <label htmlFor="pw-confirm">{t("Confirm new password")}</label>
                  <input
                    id="pw-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={passwords.confirm}
                    onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                    required
                  />
                </div>
                <button className="btn-accent small" type="submit" disabled={busy === "password"}>
                  {t("Change password")}
                </button>
                <Note note={passwordNote} />
              </form>

              <div className="settings-form">
                <h3>{t("Devices")}</h3>
                <p className="hint">
                  {t("Lost a phone or used a shared computer? Log out everywhere else.")}
                </p>
                <button
                  className="btn-ghost small"
                  type="button"
                  onClick={logoutEverywhere}
                  disabled={busy === "devices"}
                >
                  <Icon name="logout" size={15} />
                  {t("Log out of all other devices")}
                </button>
                <Note note={deviceNote} />
              </div>
            </section>
          </>
        ) : (
          <section className="settings-card">
            <h2>{t("Account")}</h2>
            <p>
              <Link to="/login">{t("Log in")}</Link> {t("to change your name or password.")}
            </p>
          </section>
        )}

        <section className="settings-card">
          <h2>{t("Help and legal")}</h2>
          <div className="settings-links">
            <Link to="/faq">
              <Icon name="help" size={17} /> {t("Help and FAQ")}
            </Link>
            <Link to="/privacy">
              <Icon name="lock" size={17} /> {t("Privacy policy")}
            </Link>
            <Link to="/terms">
              <Icon name="file" size={17} /> {t("Terms of use")}
            </Link>
            <a href={`mailto:${CONTACT_EMAIL}`}>
              <Icon name="mail" size={17} /> {t("Email us")}
            </a>
          </div>
        </section>
      </div>
    </div>
  );
};
export default Settings;
