import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../utils/api";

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

  const badge = (n) => (n > 0 ? <span className="badge">{n > 9 ? "9+" : n}</span> : null);

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        EVENT<span>HUB</span>
      </Link>
      <div className="nav-links">
        {user ? (
          <>
            <NavLink to="/create">Host an event</NavLink>
            <NavLink to="/dashboard">Dashboard</NavLink>
            <NavLink to="/messages" className="nav-icon">
              💬 Messages{badge(counts.messages)}
            </NavLink>
            <NavLink to="/notifications" className="nav-icon" aria-label="Notifications">
              🔔{badge(counts.notifications)}
            </NavLink>
            {user.role === "admin" && <NavLink to="/admin">Admin</NavLink>}
            <span className="nav-user">Hi, {user.name.split(" ")[0]}</span>
            <button
              className="btn-ghost"
              onClick={() => {
                logout();
                navigate("/");
              }}
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login">Log in</NavLink>
            <Link to="/register" className="btn-accent">
              Sign up
            </Link>
          </>
        )}
      </div>
    </nav>
  );
};
export default Navbar;
