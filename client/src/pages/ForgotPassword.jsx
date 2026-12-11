import { useEffect, useState } from "react";
import { Link } from "react-router";
import api, { getErrorMessage } from "../api.js";

export default function ForgotPassword() {
  const [step, setStep] = useState("email"); // email | reset | done
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Count down the "resend" wait time
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  // Ask the server to send a code
  const sendCode = async () => {
    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      const res = await api.post("/auth/forgot-password", { email });
      setMessage(res.data.message);
      setCooldown(res.data.retryAfter || 60);
      setStep("reset");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = (e) => {
    e.preventDefault();
    sendCode();
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 6) {
      return setError("Password must be at least 6 characters");
    }
    if (password !== confirm) {
      return setError("Passwords do not match");
    }

    setSubmitting(true);
    try {
      const res = await api.post("/auth/reset-password", { email, otp, password });
      setMessage(res.data.message);
      setStep("done");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="card auth-card">
        {step === "email" && (
          <>
            <h1>Forgot password?</h1>
            <p className="muted auth-sub">
              Enter your email and we will send you a 6-digit code.
            </p>

            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={handleEmailSubmit}>
              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <button className="btn btn-block" disabled={submitting}>
                {submitting ? "Sending..." : "Send code"}
              </button>
            </form>
          </>
        )}

        {step === "reset" && (
          <>
            <h1>Reset password</h1>
            <p className="muted auth-sub">
              Enter the 6-digit code sent to <strong>{email}</strong> and choose a new
              password.
            </p>

            {error && <div className="alert alert-error">{error}</div>}
            {message && <div className="alert alert-success">{message}</div>}

            <form onSubmit={handleReset}>
              <div className="form-group">
                <label htmlFor="otp">Code</label>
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

              <div className="form-group">
                <label htmlFor="password">New password</label>
                <input
                  id="password"
                  type="password"
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="confirm">Confirm new password</label>
                <input
                  id="confirm"
                  type="password"
                  className="input"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                />
              </div>

              <button className="btn btn-block" disabled={submitting || otp.length !== 6}>
                {submitting ? "Saving..." : "Reset password"}
              </button>
            </form>

            <div className="resend-row">
              <span className="muted">Did not get a code?</span>
              <button
                className="link-button resend-button"
                onClick={sendCode}
                disabled={submitting || cooldown > 0}
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Send a new code"}
              </button>
            </div>
          </>
        )}

        {step === "done" && (
          <>
            <h1>Password updated</h1>
            <div className="alert alert-success">{message}</div>
            <Link to="/login" className="btn btn-block">
              Go to login
            </Link>
          </>
        )}

        {step !== "done" && (
          <div className="auth-links">
            <Link to="/login">Back to login</Link>
          </div>
        )}
      </div>
    </div>
  );
}