import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSettings, useT } from "../context/SettingsContext";
import Icon from "./Icon";

// The small person icon at the right of the navbar.
const AccountMenu = () => {
  const { user, logout } = useAuth();
  const { resolvedTheme, setTheme, language, setLanguage } = useSettings();
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const onPointer = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = (to, icon, label) => (
    <Link to={to} role="menuitem" className="menu-item">
      <Icon name={icon} size={17} />
      {label}
    </Link>
  );

  return (
    <div className="menu-wrap" ref={wrapRef}>
      <button
        type="button"
        className="menu-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("Account menu")}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="user" size={20} />
      </button>
      {open && (
        <div className="menu" role="menu">
          <div className="menu-head">
            {user ? (
              <>
                <strong>{user.name}</strong>
                <span>{user.email}</span>
              </>
            ) : (
              <strong>{t("Welcome to EventHub")}</strong>
            )}
          </div>

          {user ? (
            <>
              {item("/dashboard", "ticket", t("Dashboard"))}
              {item("/settings", "sliders", t("Settings"))}
            </>
          ) : (
            <>
              {item("/login", "user", t("Log in"))}
              {item("/register", "check", t("Sign up"))}
              {item("/settings", "sliders", t("Settings"))}
            </>
          )}
          {item("/faq", "help", t("Help and FAQ"))}
          {item("/privacy", "lock", t("Privacy policy"))}
          {item("/terms", "file", t("Terms of use"))}

          <div className="menu-row">
            <span>{t("Theme")}</span>
            <div className="segmented" role="group" aria-label={t("Theme")}>
              <button
                type="button"
                className={resolvedTheme === "light" ? "seg on" : "seg"}
                aria-pressed={resolvedTheme === "light"}
                onClick={() => setTheme("light")}
              >
                <Icon name="sun" size={15} /> {t("Light")}
              </button>
              <button
                type="button"
                className={resolvedTheme === "dark" ? "seg on" : "seg"}
                aria-pressed={resolvedTheme === "dark"}
                onClick={() => setTheme("dark")}
              >
                <Icon name="moon" size={15} /> {t("Dark")}
              </button>
            </div>
          </div>
          <div className="menu-row">
            <span>{t("Language")}</span>
            <div className="segmented" role="group" aria-label={t("Language")}>
              <button
                type="button"
                className={language === "en" ? "seg on" : "seg"}
                aria-pressed={language === "en"}
                onClick={() => setLanguage("en")}
              >
                English
              </button>
              <button
                type="button"
                className={language === "ne" ? "seg on" : "seg"}
                aria-pressed={language === "ne"}
                onClick={() => setLanguage("ne")}
              >
                नेपाली
              </button>
            </div>
          </div>

          {user && (
            <button
              type="button"
              role="menuitem"
              className="menu-item menu-logout"
              onClick={() => {
                logout();
                setOpen(false);
                navigate("/");
              }}
            >
              <Icon name="logout" size={17} />
              {t("Log out")}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
export default AccountMenu;
