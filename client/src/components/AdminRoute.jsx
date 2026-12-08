import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Only admins get in. (The server checks the role again on every request.)
const AdminRoute = ({ children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  return user.role === "admin" ? children : <Navigate to="/" />;
};
export default AdminRoute;
