import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../utils/api";
import Icon from "./Icon";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [counts, setCounts] = useState({ notifications: 0, messages: 0 });

  // Unread badges: check on every page change, every 30 seconds, and whenever
  // another page says something was read (window event "eventhub-counts").
  useEffect(() => {
    if (!user) {
      setCounts({ notifications: 0, messages: 0 });
      return;
    }
    let stopped = false;
    const load = () =>
      api
        .get("/notifications/summary")
        .then(({ data }) => !stopped && setCounts(data))
        .catch(() => {});
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, 30000);
    window.addEventListener("eventhub-counts", load);
    return () => {
      stopped = true;
      clearInterval(timer);
      window.removeEventListener("eventhub-counts", load);
    };
  }, [user, location.pathname]);

  const badge = (n) =>
    n > 0 ? <span className="badge">{n > 9 ? "9+" : n}</span> : null;

  return (
    <header className="site-header">
      <nav className="navbar" aria-label="Main">
        <Link to="/" className="brand">
          <svg className="brand-mark" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 4h18l-9 17Z" />
          </svg>
          eventhub
        </Link>
        <div className="nav-links">
          {user ? (
            <>
              <NavLink to="/dashboard">Dashboard</NavLink>
              <NavLink to="/messages" className="nav-icon">
                <Icon name="chat" size={17} />
                Messages
                {badge(counts.messages)}
              </NavLink>
              <NavLink
                to="/notifications"
                className="nav-icon"
                aria-label="Notifications"
              >
                <Icon name="bell" size={17} />
                {badge(counts.notifications)}
              </NavLink>
              {user.role === "admin" && (
                <NavLink to="/admin" className="nav-icon">
                  <Icon name="shield" size={17} />
                  Admin
                </NavLink>
              )}
              <Link to="/create" className="btn-accent small">
                Host an event
              </Link>
              <button
                className="btn-ghost small"
                onClick={() => {
                  logout();
                  navigate("/");
                }}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <Link to="/register" className="btn-accent small">
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
      <div className="bunting" aria-hidden="true" />
    </header>
  );
};
export default Navbar;
