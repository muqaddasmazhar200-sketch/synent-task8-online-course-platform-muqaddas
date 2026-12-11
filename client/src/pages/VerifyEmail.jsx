import { useEffect, useState } from "react";
import { Link } from "react-router";
import api, { getErrorMessage } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function VerifyEmail() {
  const { user, setUser } = useAuth();

  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Count down the "resend" wait time
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  // Already verified
  if (user.isVerified) {
    return (
      <div className="container">
        <div className="card auth-card">
          <h1>Email verified</h1>
          <div className="alert alert-success">
            {message || "Your email is verified."}
          </div>
          <Link to="/" className="btn btn-block">
            Browse courses
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      const res = await api.post("/auth/verify-email", { otp });
      setMessage(res.data.message);
      setUser((prev) => (prev ? { ...prev, isVerified: true } : prev));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const resend = async () => {
    setError("");
    setMessage("");
    setSending(true);

    try {
      const res = await api.post("/auth/resend-verification");
      setMessage(res.data.message);
      setCooldown(res.data.retryAfter || 60);
    } catch (err) {
      setError(getErrorMessage(err));
      if (err.response?.data?.retryAfter) {
        setCooldown(err.response.data.retryAfter);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="container">
      <div className="card auth-card">
        <h1>Verify your email</h1>
        <p className="muted auth-sub">
          We sent a 6-digit code to <strong>{user.email}</strong>. Enter it below.
          Check your spam folder if you do not see it.
        </p>

        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="otp">Verification code</label>
            <input
              id="otp"
              className="input otp-input"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              required
            />
          </div>

          <button className="btn btn-block" disabled={submitting || otp.length !== 6}>
            {submitting ? "Verifying..." : "Verify email"}
          </button>
        </form>

        <div className="resend-row">
          <span className="muted">Did not get a code?</span>
          <button
            className="link-button resend-button"
            onClick={resend}
            disabled={sending || cooldown > 0}
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : sending ? "Sending..." : "Send a new code"}
          </button>
        </div>
      </div>
    </div>
  );
}