
import React, {
  useState,
  useEffect,
  useRef
} from "react";

import {
  Link,
  useNavigate
} from "react-router-dom";

import { apiRequest } from "./api.js";

import "../style/login.css";
import "../style/ForgotPassword.css";

// ========================================
// CONFIGURATION
// ========================================

const RESEND_SECONDS = 60;

const COOLDOWN_KEY = "club7_reset_otp_until";

// ========================================
// FORGOT PASSWORD COMPONENT
// ========================================

export default function ForgotPassword() {

  const navigate = useNavigate();

  // ========================================
  // FORM STATES
  // ========================================

  const [step, setStep] = useState(1);

  const [email, setEmail] = useState("");

  const [otp, setOtp] = useState("");

  const [resetToken, setResetToken] = useState("");

  const [password, setPassword] = useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [error, setError] = useState("");

  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(false);

  const [resending, setResending] = useState(false);

  const [completed, setCompleted] = useState(false);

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

  const busy = loading || resending;

  // ========================================
  // COUNTDOWN TIMER
  // ========================================

  useEffect(() => {

    function updateCountdown() {

      setCountdown(
        Math.max(
          0,
          Math.ceil(
            (resendUntil - Date.now()) / 1000
          )
        )
      );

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
  // SUCCESSFUL PASSWORD RESET REDIRECT
  // ========================================

  useEffect(() => {

    if (!completed) return;

    const timer = setTimeout(() => {

      navigate("/login", {
        replace: true,
        state: {
          passwordReset: true
        }
      });

    }, 1500);

    return () => clearTimeout(timer);

  }, [completed, navigate]);

  // ========================================
  // HELPER FUNCTIONS
  // ========================================

  function isValidEmail(value) {

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      value
    );

  }

  function clearMessages() {

    setError("");
    setMessage("");

  }

  function startCountdown() {

    const nextTime =
      Date.now() + RESEND_SECONDS * 1000;

    sessionStorage.setItem(
      COOLDOWN_KEY,
      String(nextTime)
    );

    setResendUntil(nextTime);

    setCountdown(RESEND_SECONDS);

  }

  // ========================================
  // STEP 1: REQUEST PASSWORD RESET OTP
  // ========================================

  async function requestOtp(e) {

    e.preventDefault();

    if (requestInProgress.current || completed) return;

    clearMessages();

    const normalizedEmail =
      email.trim().toLowerCase();

    if (!isValidEmail(normalizedEmail)) {

      setError("Please enter a valid email address.");

      return;

    }

    if (Date.now() < resendUntil) {

      setError(
        "Please wait before requesting another OTP."
      );

      return;

    }

    requestInProgress.current = true;

    setLoading(true);

    try {

      const data = await apiRequest(
        "/auth/forgot-password",
        {
          method: "POST",
          body: JSON.stringify({
            email: normalizedEmail
          })
        }
      );

      setEmail(normalizedEmail);

      setOtp("");

      setResetToken("");

      setMessage(
        data.message ||
        "If your account is eligible, a reset OTP has been sent."
      );

      startCountdown();

      setStep(2);

    } catch (err) {

      setError(
        err.message ||
        "Unable to request OTP. Please try again."
      );

    } finally {

      requestInProgress.current = false;

      setLoading(false);

    }

  }

  // ========================================
  // RESEND PASSWORD RESET OTP
  // ========================================

  async function resendOtp() {

    if (
      requestInProgress.current ||
      completed ||
      step !== 2 ||
      Date.now() < resendUntil
    ) return;

    clearMessages();

    const normalizedEmail =
      email.trim().toLowerCase();

    if (!isValidEmail(normalizedEmail)) {

      setError("Please enter a valid email address.");

      return;

    }

    requestInProgress.current = true;

    setResending(true);

    try {

      const data = await apiRequest(
        "/auth/forgot-password",
        {
          method: "POST",
          body: JSON.stringify({
            email: normalizedEmail
          })
        }
      );

      setOtp("");

      setResetToken("");

      setMessage(
        data.message ||
        "If your account is eligible, a new reset OTP has been sent."
      );

      startCountdown();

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
  // STEP 2: VERIFY RESET OTP
  // ========================================

  async function verifyOtp(e) {

    e.preventDefault();

    if (requestInProgress.current || completed) return;

    clearMessages();

    if (!/^\d{6}$/.test(otp)) {

      setError(
        "Please enter a valid six-digit OTP."
      );

      return;

    }

    requestInProgress.current = true;

    setLoading(true);

    try {

      const data = await apiRequest(
        "/auth/verify-reset-otp",
        {
          method: "POST",
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            otp
          })
        }
      );

      if (!data.resetToken) {

        throw new Error(
          "Reset token was not received."
        );

      }

      setResetToken(data.resetToken);

      setOtp("");

      setMessage("OTP verified successfully.");

      setStep(3);

    } catch (err) {

      setError(
        err.message ||
        "OTP verification failed."
      );

    } finally {

      requestInProgress.current = false;

      setLoading(false);

    }

  }

  // ========================================
  // STEP 3: RESET PASSWORD
  // ========================================

  async function resetPassword(e) {

    e.preventDefault();

    if (requestInProgress.current || completed) return;

    clearMessages();

    if (!resetToken) {

      setError(
        "Your reset session is invalid. Please start again."
      );

      return;

    }

    if (
      password.length < 8 ||
      !password.trim()
    ) {

      setError(
        "Password must contain at least 8 characters and cannot contain only spaces."
      );

      return;

    }

    if (password !== confirmPassword) {

      setError("Passwords do not match.");

      return;

    }

    requestInProgress.current = true;

    setLoading(true);

    try {

      const data = await apiRequest(
        "/auth/reset-password",
        {
          method: "POST",
          body: JSON.stringify({
            resetToken,
            newPassword: password
          })
        }
      );

      setResetToken("");

      setPassword("");

      setConfirmPassword("");

      setOtp("");

      sessionStorage.removeItem(COOLDOWN_KEY);

      setResendUntil(0);

      setMessage(
        data.message ||
        "Password reset successfully."
      );

      setCompleted(true);

      setStep(4);

    } catch (err) {

      setError(
        err.message ||
        "Unable to reset password. Please try again."
      );

    } finally {

      requestInProgress.current = false;

      setLoading(false);

    }

  }

  // ========================================
  // OTP INPUT HANDLING
  // ========================================

  function handleOtpChange(e) {

    setOtp(
      e.target.value
        .replace(/\D/g, "")
        .slice(0, 6)
    );

    setError("");

  }

  function handleOtpPaste(e) {

    e.preventDefault();

    setOtp(
      e.clipboardData
        .getData("text")
        .replace(/\D/g, "")
        .slice(0, 6)
    );

    setError("");

  }

  // ========================================
  // RESTART PASSWORD RECOVERY
  // ========================================

  function restartRecovery() {

    if (busy || completed) return;

    setStep(1);

    setOtp("");

    setResetToken("");

    setPassword("");

    setConfirmPassword("");

    setShowPassword(false);

    setShowConfirmPassword(false);

    clearMessages();

  }

  // ========================================
  // PAGE DESIGN
  // ========================================

  return (

    <div className="club-page forgot-password-page">

      <div className="club-announcement">
        ✦ CLUB 7 / SECURE ACCOUNT RECOVERY
      </div>

      {/* HEADER */}

      <header className="club-header">

        <Link
          className="club-logo"
          to="/login"
          replace
        >
          <span className="club-logo-mark">
            7
          </span>

          CLUB 7
        </Link>

      </header>

      {/* MAIN CONTENT */}

      <main className="club-main">

        <section className="auth-grid">

          {/* WELCOME PANEL */}

          <div className="welcome-panel">

            <div className="welcome-inner">

              <span className="eyebrow">
                ACCOUNT RECOVERY
              </span>

              <h1>
                RECLAIM YOUR
                <br />
                <em>LOCKER.</em>
              </h1>

              <p>
                Securely recover access to your
                Club 7 member account.
              </p>

            </div>

          </div>

          {/* PASSWORD RECOVERY CARD */}

          <div className="auth-card">

            <div className="card-meta">

              <span>PASSWORD RECOVERY</span>

              <small>SECURE RESET</small>

            </div>

            {/* STEP INDICATOR */}

            <div className="fp-progress">

              {["EMAIL", "VERIFY", "RESET"].map(
                (label, index) => (

                  <div
                    key={label}
                    className={`fp-progress-step ${
                      step === index + 1
                        ? "fp-active"
                        : ""
                    } ${
                      step > index + 1
                        ? "fp-complete"
                        : ""
                    }`}
                    aria-current={
                      step === index + 1
                        ? "step"
                        : undefined
                    }
                  >

                    <span className="fp-step-number">

                      {step > index + 1
                        ? "✓"
                        : index + 1}

                    </span>

                    <span>{label}</span>

                  </div>

                )
              )}

            </div>

            {/* ========================================
                STEP 1: EMAIL ADDRESS
            ======================================== */}

            {step === 1 && (

              <>

                <h2>FORGOT PASSWORD?</h2>

                <p className="card-description">

                  Enter your registered email address
                  to receive a password reset OTP.

                </p>

                <form
                  className="auth-form"
                  onSubmit={requestOtp}
                >

                  <label htmlFor="fp-email">
                    EMAIL ADDRESS
                  </label>

                  <input
                    id="fp-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearMessages();
                    }}
                    placeholder="clubmember@example.com"
                    autoComplete="email"
                    disabled={busy}
                    required
                  />

                  <button
                    type="submit"
                    className="gold-button"
                    disabled={busy || countdown > 0}
                    aria-busy={loading}
                  >

                    {loading
                      ? "SENDING OTP..."
                      : countdown > 0
                        ? `PLEASE WAIT ${countdown}s`
                        : "SEND RESET OTP →"}

                  </button>

                </form>

              </>

            )}

            {/* ========================================
                STEP 2: VERIFY RESET OTP
            ======================================== */}

            {step === 2 && (

              <>

                <h2>VERIFY RESET OTP</h2>

                <p className="card-description">

                  Enter the six-digit reset code
                  requested for:

                </p>

                <p className="fp-email-display">
                  {email}
                </p>

                <form
                  className="auth-form"
                  onSubmit={verifyOtp}
                >

                  <label htmlFor="fp-otp">
                    6-DIGIT VERIFICATION CODE
                  </label>

                  <input
                    id="fp-otp"
                    className="fp-otp-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={otp}
                    onChange={handleOtpChange}
                    onPaste={handleOtpPaste}
                    placeholder="000000"
                    disabled={busy}
                    required
                  />

                  <button
                    type="submit"
                    className="gold-button"
                    disabled={busy}
                    aria-busy={loading}
                  >

                    {loading
                      ? "VERIFYING..."
                      : "VERIFY OTP →"}

                  </button>

                </form>

                {/* RESEND OTP */}

                <button
                  type="button"
                  className="fp-text-button"
                  onClick={resendOtp}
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

                  <p className="fp-countdown">

                    You can request a new code in{" "}

                    <strong>
                      {countdown} seconds.
                    </strong>

                  </p>

                )}

                <p className="fp-help-text">

                  Check your inbox and spam folder
                  for the password reset email.

                </p>

                <button
                  type="button"
                  className="fp-text-button"
                  onClick={restartRecovery}
                  disabled={busy}
                >

                  ← CHANGE EMAIL ADDRESS

                </button>

              </>

            )}

            {/* ========================================
                STEP 3: CREATE NEW PASSWORD
            ======================================== */}

            {step === 3 && (

              <>

                <h2>CREATE NEW PASSWORD</h2>

                <p className="card-description">

                  Choose a new password for your
                  Club 7 account.

                </p>

                <form
                  className="auth-form"
                  onSubmit={resetPassword}
                >

                  <label htmlFor="fp-password">
                    NEW PASSWORD
                  </label>

                  <div className="fp-password-wrapper">

                    <input
                      id="fp-password"
                      type={
                        showPassword
                          ? "text"
                          : "password"
                      }
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError("");
                      }}
                      placeholder="Enter new password"
                      disabled={busy}
                      required
                    />

                    <button
                      type="button"
                      className="fp-password-toggle"
                      onClick={() =>
                        setShowPassword(
                          (previous) => !previous
                        )
                      }
                      aria-label={
                        showPassword
                          ? "Hide new password"
                          : "Show new password"
                      }
                      aria-pressed={showPassword}
                      disabled={busy}
                    >

                      {showPassword ? "HIDE" : "SHOW"}

                    </button>

                  </div>

                  <label htmlFor="fp-confirm-password">
                    CONFIRM NEW PASSWORD
                  </label>

                  <div className="fp-password-wrapper">

                    <input
                      id="fp-confirm-password"
                      type={
                        showConfirmPassword
                          ? "text"
                          : "password"
                      }
                      minLength={8}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(
                          e.target.value
                        );
                        setError("");
                      }}
                      placeholder="Confirm new password"
                      disabled={busy}
                      required
                    />

                    <button
                      type="button"
                      className="fp-password-toggle"
                      onClick={() =>
                        setShowConfirmPassword(
                          (previous) => !previous
                        )
                      }
                      aria-label={
                        showConfirmPassword
                          ? "Hide confirmation password"
                          : "Show confirmation password"
                      }
                      aria-pressed={showConfirmPassword}
                      disabled={busy}
                    >

                      {showConfirmPassword
                        ? "HIDE"
                        : "SHOW"}

                    </button>

                  </div>

                  <p className="fp-help-text">

                    Your password must contain at
                    least 8 characters.

                  </p>

                  <button
                    type="submit"
                    className="gold-button"
                    disabled={busy}
                    aria-busy={loading}
                  >

                    {loading
                      ? "RESETTING..."
                      : "RESET PASSWORD →"}

                  </button>

                </form>

                <button
                  type="button"
                  className="fp-text-button"
                  onClick={restartRecovery}
                  disabled={busy}
                >

                  ← START RECOVERY AGAIN

                </button>

              </>

            )}

            {/* ========================================
                STEP 4: PASSWORD RESET SUCCESS
            ======================================== */}

            {step === 4 && (

              <div className="fp-success-panel">

                <div className="fp-success-icon">
                  ✓
                </div>

                <h2>PASSWORD RESET SUCCESSFUL</h2>

                <p>

                  Your Club 7 password has been
                  updated successfully.

                </p>

                <p>

                  You can now sign in using your
                  new password.

                </p>

                <p className="fp-redirect-message">

                  Redirecting you to Login...

                </p>

              </div>

            )}

            {/* ERROR MESSAGE */}

            {error && (

              <p
                className="form-message error-message"
                role="alert"
              >

                {error}

              </p>

            )}

            {/* SUCCESS MESSAGE */}

            {message && (

              <p
                className="form-message success-message"
                role="status"
              >

                {message}

              </p>

            )}

            {/* BACK TO LOGIN */}

            <div className="register-block">

              <Link
                to="/login"
                replace
                state={
                  completed
                    ? { passwordReset: true }
                    : undefined
                }
              >

                BACK TO LOGIN →

              </Link>

            </div>

          </div>

        </section>

      </main>

    </div>

  );

}
