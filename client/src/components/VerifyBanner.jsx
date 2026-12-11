import { Link, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";

// Shows a message to logged in users who have not verified their email yet
export default function VerifyBanner() {
  const { user } = useAuth();
  const location = useLocation();

  if (!user || user.isVerified || location.pathname === "/verify-email") {
    return null;
  }

  return (
    <div className="verify-banner">
      <div className="container verify-banner-inner">
        <span>Please verify your email. We sent a 6-digit code to your inbox.</span>
        <Link to="/verify-email" className="btn btn-small btn-outline">
          Enter code
        </Link>
      </div>
    </div>
  );
}