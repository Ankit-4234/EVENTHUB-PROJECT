import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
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
