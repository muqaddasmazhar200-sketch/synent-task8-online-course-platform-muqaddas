import { Navigate, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";

// Wrap a page with this to allow only logged in users.
// Use adminOnly to allow only admins.
export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p className="center-text">Loading...</p>;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (adminOnly && user.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return children;
}