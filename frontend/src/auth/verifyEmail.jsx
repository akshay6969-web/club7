
import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { apiRequest } from "./api.js";
import "../style/verifyEmail.css";

// ========================================
// OTP CONFIGURATION
// ========================================

const RESEND_SECONDS = 60;

const EMAIL_KEY = "club7_verification_email";

const COOLDOWN_KEY = "club7_otp_resend_until";

// ========================================
// VERIFY EMAIL PAGE
// ========================================

function VerifyEmail() {
  const location = useLocation();
  const navigate = useNavigate();

  // ========================================
  // FORM STATES
  // ========================================

  const [email, setEmail] = useState(
    () =>
      location.state?.email ||
      sessionStorage.getItem(EMAIL_KEY) ||
      ""
  );

  const [otp, setOtp] = useState("");

  const [loading, setLoading] = useState(false);

  const [resending, setResending] = useState(false);

  const [verified, setVerified] = useState(false);

  const [message, setMessage] = useState("");

  const [error, setError] = useState("");

  const [resendUntil, setResendUntil] = useState(() => {
    const saved = Number(
      sessionStorage.getItem(COOLDOWN_KEY)
    );

    return Number.isFinite(saved) ? saved : 0;
  });

  const [countdown, setCountdown] = useState(() =>
    Math.max(
      0,
      Math.ceil((resendUntil - Date.now()) / 1000)
    )
  );

  const requestInProgress = useRef(false);

  const otpInputRef = useRef(null);

  // ========================================
  // REMEMBER VERIFICATION EMAIL
  // ========================================

  useEffect(() => {
    if (!verified) {
      sessionStorage.setItem(EMAIL_KEY, email);
    }
  }, [email, verified]);

  // ========================================
  // RESEND COUNTDOWN
  // ========================================

  useEffect(() => {
    function updateCountdown() {
      const remaining = Math.max(
        0,
        Math.ceil((resendUntil - Date.now()) / 1000)
      );

      setCountdown(remaining);
    }

    updateCountdown();

    if (resendUntil <= Date.now()) return;

    const interval = setInterval(
      updateCountdown,
      1000
    );

    return () => clearInterval(interval);

  }, [resendUntil]);

  // ========================================
  // SUCCESSFUL VERIFICATION REDIRECT
  // ========================================

  useEffect(() => {
    if (!verified) return;

    const timer = setTimeout(() => {
      navigate("/login", { replace: true });
    }, 1500);

    return () => clearTimeout(timer);

  }, [verified, navigate]);

  // ========================================
  // EMAIL VALIDATION
  // ========================================

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  // ========================================
  // EMAIL INPUT CHANGE
  // ========================================

  function handleEmailChange(e) {
    setEmail(e.target.value);
    setOtp("");
    setError("");
    setMessage("");
  }

  // ========================================
  // OTP INPUT CHANGE
  // ========================================

  function handleOtpChange(e) {
    const value = e.target.value
      .replace(/\D/g, "")
      .slice(0, 6);

    setOtp(value);
    setError("");
  }

  // ========================================
  // OTP PASTE SUPPORT
  // ========================================

  function handleOtpPaste(e) {
    e.preventDefault();

    const value = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);

    setOtp(value);
    setError("");
  }

  // ========================================
  // VERIFY EMAIL OTP
  // ========================================

  async function handleVerify(e) {
    e.preventDefault();

    if (requestInProgress.current || verified) return;

    setError("");
    setMessage("");

    const normalizedEmail = email
      .trim()
      .toLowerCase();

    if (!isValidEmail(normalizedEmail)) {
      return setError(
        "Please enter a valid email address."
      );
    }

    if (!/^\d{6}$/.test(otp)) {
      return setError(
        "Please enter a valid 6-digit verification code."
      );
    }

    requestInProgress.current = true;

    setLoading(true);

    try {
      const data = await apiRequest(
        "/auth/verify-email",
        {
          method: "POST",
          body: JSON.stringify({
            email: normalizedEmail,
            otp
          })
        }
      );

      setVerified(true);

      setMessage(
        data.message ||
        "Email verified successfully! Welcome to Club 7."
      );

      setOtp("");

      sessionStorage.removeItem(EMAIL_KEY);

      sessionStorage.removeItem(COOLDOWN_KEY);

      setResendUntil(0);

    } catch (err) {
      setError(
        err.message ||
        "OTP verification failed. Please try again."
      );

    } finally {
      requestInProgress.current = false;
      setLoading(false);
    }
  }

  // ========================================
  // RESEND VERIFICATION OTP
  // ========================================

  async function handleResend() {
    if (
      requestInProgress.current ||
      verified ||
      Date.now() < resendUntil
    ) {
      return;
    }

    setError("");
    setMessage("");

    const normalizedEmail = email
      .trim()
      .toLowerCase();

    if (!isValidEmail(normalizedEmail)) {
      return setError(
        "Please enter a valid email address."
      );
    }

    requestInProgress.current = true;

    setResending(true);

    try {
      const data = await apiRequest(
        "/auth/resend-otp",
        {
          method: "POST",
          body: JSON.stringify({
            email: normalizedEmail
          })
        }
      );

      setEmail(normalizedEmail);

      setOtp("");

      setMessage(
        data.message ||
        "A new OTP has been sent to your email."
      );

      const nextResendTime =
        Date.now() + RESEND_SECONDS * 1000;

      sessionStorage.setItem(
        COOLDOWN_KEY,
        String(nextResendTime)
      );

      setResendUntil(nextResendTime);

      setCountdown(RESEND_SECONDS);

    } catch (err) {
      setError(
        err.message ||
        "Unable to resend OTP. Please try again."
      );

    } finally {
      requestInProgress.current = false;
      setResending(false);
    }
  }

  // ========================================
  // BACK TO LOGIN
  // ========================================

  function handleBackToLogin() {
    navigate("/login", { replace: true });
  }

  const busy = loading || resending;

  // ========================================
  // PAGE DESIGN
  // ========================================

  return (
    <div className="verify-page">

      <div className="verify-container">

        {/* Header */}

        <div className="verify-header">

          <span>
            CLUB 7 / MEMBER AUTHENTICATION
          </span>

          <span>
            ✦ SECURE MEMBER ENVIRONMENT
          </span>

        </div>

        {/* Verification Card */}

        <div className="verify-card">

          <div className="verify-icon">
            {verified ? "✓" : "✉"}
          </div>

          <p className="verify-subtitle">
            MEMBER VERIFICATION
          </p>

          <h1>
            {verified
              ? "EMAIL VERIFIED"
              : "VERIFY YOUR EMAIL"}
          </h1>

          <p className="verify-description">

            {verified
              ? "Your Club 7 account has been activated. Redirecting you to the Login page."
              : "Enter the 6-digit verification code sent to your registered email address to activate your Club 7 account."}

          </p>

          {/* Verification Form */}

          <form onSubmit={handleVerify}>

            {/* Email Address */}

            <label htmlFor="verify-email">
              EMAIL ADDRESS
            </label>

            <input
              id="verify-email"
              type="email"
              value={email}
              onChange={handleEmailChange}
              placeholder="Enter your email address"
              autoComplete="email"
              disabled={busy || verified}
              required
            />

            {/* OTP Input */}

            <label htmlFor="verify-otp">
              6-DIGIT VERIFICATION CODE
            </label>

            <input
              id="verify-otp"
              ref={otpInputRef}
              className="otp-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otp}
              onChange={handleOtpChange}
              onPaste={handleOtpPaste}
              placeholder="000000"
              disabled={busy || verified}
              required
            />

            {/* Error Message */}

            {error && (
              <p
                className="verify-error"
                role="alert"
              >
                {error}
              </p>
            )}

            {/* Success Message */}

            {message && (
              <p
                className="verify-success"
                role="status"
              >
                {message}
              </p>
            )}

            {/* Verify Button */}

            <button
              type="submit"
              className="verify-button"
              disabled={busy || verified}
              aria-busy={loading}
            >

              {verified
                ? "EMAIL VERIFIED ✓"
                : loading
                  ? "VERIFYING..."
                  : "VERIFY EMAIL →"}

            </button>

          </form>

          {/* Resend OTP Button */}

          {!verified && (
            <>
              <button
                type="button"
                className="resend-button"
                onClick={handleResend}
                disabled={busy || countdown > 0}
                aria-busy={resending}
              >

                {resending
                  ? "SENDING OTP..."
                  : countdown > 0
                    ? `RESEND OTP IN ${countdown}s`
                    : "RESEND OTP"}

              </button>

              {countdown > 0 && (
                <p className="otp-countdown">
                  You can request a new code in{" "}
                  <strong>{countdown} seconds.</strong>
                </p>
              )}
            </>
          )}

          {/* OTP Information */}

          {!verified && (
            <p className="verify-footer">

              Your verification code expires in 5 minutes.

              Please check your spam folder if you cannot
              find the email.

            </p>
          )}

          {/* Back to Login */}

          <button
            type="button"
            className="back-login"
            onClick={handleBackToLogin}
            disabled={busy}
          >
            ← BACK TO LOGIN
          </button>

        </div>

      </div>

    </div>
  );
}

export default VerifyEmail;
