
import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiRequest } from "./api.js";
import "../style/login.css";

export default function VerifyOtp() {
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState(
    location.state?.email || ""
  );
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function verify(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!email || !/^\d{6}$/.test(otp)) {
      setError("Enter a valid six-digit OTP.");
      return;
    }

    setLoading(true);

    try {
      const data = await apiRequest("/auth/verify-email", {
        method: "POST",
        body: JSON.stringify({ email, otp })
      });

      setMessage(data.message || "Email verified successfully!");

      navigate("/login", {
        state: { registered: true }
      });

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function resendOtp() {
    setError("");
    setMessage("");

    try {
      const data = await apiRequest("/auth/resend-otp", {
        method: "POST",
        body: JSON.stringify({ email })
      });

      setMessage(data.message || "A new OTP has been sent.");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="club-page">
      <div className="club-announcement">
        ✦ FOR THE LOVE OF FOOTBALL. CLUB 7 MEMBER VERIFICATION.
      </div>

      <header className="club-header">
        <Link className="club-logo" to="/login">
          <span className="club-logo-mark">7</span> CLUB 7
        </Link>
      </header>

      <main className="club-main">
        <section className="auth-grid">
          <div className="welcome-panel">
            <div className="welcome-inner">
              <span className="eyebrow">SECURE MEMBER ENROLLMENT</span>
              <h1>VERIFY YOUR<br /><em>IDENTITY.</em></h1>
              <p>
                One final step before entering the Club 7
                exclusive member experience.
              </p>
            </div>
          </div>

          <div className="auth-card">
            <div className="card-meta">
              <span>EMAIL VERIFICATION</span>
              <small>SECURE OTP</small>
            </div>

            <h2>VERIFY YOUR EMAIL</h2>

            <p className="card-description">
              Enter the six-digit verification code sent to your Gmail.
            </p>

            <form className="auth-form" onSubmit={verify}>
              <label>EMAIL ADDRESS</label>

              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="Enter your registered email"
                required
              />

              <label>6-DIGIT OTP</label>

              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={e =>
                  setOtp(e.target.value.replace(/\D/g, ""))
                }
                placeholder="Enter OTP"
                required
              />

              {error && (
                <p className="form-message error-message">
                  {error}
                </p>
              )}

              {message && (
                <p className="form-message success-message">
                  {message}
                </p>
              )}

              <button
                className="gold-button"
                type="submit"
                disabled={loading}
              >
                {loading ? "VERIFYING..." : "VERIFY ACCOUNT →"}
              </button>

              <button
                type="button"
                className="text-action"
                onClick={resendOtp}
              >
                RESEND OTP
              </button>
            </form>

            <div className="register-block">
              <Link to="/signup">BACK TO SIGNUP</Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
