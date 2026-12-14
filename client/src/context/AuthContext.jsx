import { createContext, useContext, useEffect, useState } from "react";
import api from "../utils/api";

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
  });
  // Refresh the saved user on every page load, so a role change (like being
  // made an admin) shows up without logging out and in again.
  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    api
      .get("/auth/me")
      .then(({ data }) => {
        const fresh = {
          id: data._id,
          name: data.name,
          email: data.email,
          role: data.role || "user",
        };
        localStorage.setItem("user", JSON.stringify(fresh));
        setUser(fresh);
      })
      .catch(() => {});
  }, []);
  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
  };
  const register = async (name, email, password) => {
    const { data } = await api.post("/auth/register", {
      name,
      email,
      password,
    });
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
  };
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };
  // Used by Settings: save a new token (after a password change) and/or new details
  const updateSession = ({ token, user: changes } = {}) => {
    if (token) localStorage.setItem("token", token);
    if (changes) {
      setUser((previous) => {
        const next = { ...previous, ...changes };
        localStorage.setItem("user", JSON.stringify(next));
        return next;
      });
    }
  };
  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateSession }}>
      {children}
    </AuthContext.Provider>
  );
};
