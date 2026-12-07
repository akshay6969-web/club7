
import React, {
  useState,
  useEffect,
  useRef
} from "react";

import {
  Link,
  useNavigate,
  useLocation
} from "react-router-dom";

import { apiRequest } from "./api.js";
import { useAuth } from "../Context/AuthContext.jsx";

import "../style/login.css";

// ========================================
// LOGIN COMPONENT
// ========================================

export default function Login() {

  const navigate = useNavigate();

  const location = useLocation();

const { login } = useAuth();

const [rememberMe, setRememberMe] = useState(false);

  // ========================================
  // FORM STATES
  // ========================================

  const [form, setForm] = useState({
    email: "",
    password: ""
  });

  const [error, setError] = useState("");

  const [notice, setNotice] = useState(() => {

    if (location.state?.passwordReset) {
      return "Password reset successfully! You can now sign in using your new password.";
    }

    if (location.state?.registered) {
      return "Email verified successfully! Welcome to Club 7.";
    }

    return "";

  });

  const [loading, setLoading] = useState(false);

  const [showPassword, setShowPassword] =
    useState(false);

  const submitting = useRef(false);

  // ========================================
  // CLEAR NAVIGATION NOTIFICATION STATE
  // ========================================

  useEffect(() => {

    if (location.state?.passwordReset) {

      setNotice(
        "Password reset successfully! You can now sign in using your new password."
      );

      navigate("/login", {
        replace: true,
        state: null
      });

    } else if (location.state?.registered) {

      setNotice(
        "Email verified successfully! Welcome to Club 7."
      );

      navigate("/login", {
        replace: true,
        state: null
      });

    }

  }, [location.state, navigate]);

  // ========================================
  // HANDLE INPUT CHANGES
  // ========================================

  function change(e) {

    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));

    setError("");

  }

  // ========================================
  // LOGIN SUBMISSION
  // ========================================

  async function submit(e) {

    e.preventDefault();

    if (submitting.current) return;

    setError("");

    const email = form.email
      .trim()
      .toLowerCase();

    const password = form.password;

    // Email validation

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {

      setError(
        "Please enter a valid email address."
      );

      return;

    }

    // Password validation

    if (!password.trim()) {

      setError("Please enter your password.");

      return;

    }

    submitting.current = true;

    setLoading(true);

    setNotice("");

    try {

      const data = await apiRequest(
        "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({
            email,
            password
          })
        }
      );

      if (!data.token || !data.user) {

        throw new Error(
          "Invalid login response. Please try again."
        );

      }

      // Save authentication details
      // Save authentication session

login(
  data.token,
  data.user,
  rememberMe
);

      // Clear password from form state

      setForm({
        email: "",
        password: ""
      });

      // Prevent returning to Login after signing in

      navigate("/home", {
        replace: true
      });

    } catch (err) {

      setError(
        err.message ||
        "Unable to sign in. Please try again."
      );

    } finally {

      submitting.current = false;

      setLoading(false);

    }

  }

  // ========================================
  // LOGIN PAGE DESIGN
  // ========================================

  return (

    <div className="club-page">

      {/* ANNOUNCEMENT */}

      <div className="club-announcement">

        ✦ FOR THE LOVE OF FOOTBALL.
        FREE SHIPPING ON ORDERS ABOVE ₹7,999.

      </div>

      {/* HEADER */}

      <header className="club-header">

        <Link
          className="club-logo"
          to="/login"
        >

          <span className="club-logo-mark">
            7
          </span>

          CLUB 7

        </Link>

        <div className="club-header-actions">

          <span>⌕</span>

          <span className="vip-label">
            ♛ VIP BENEFITS
          </span>

          <span>♙</span>

        </div>

      </header>

      {/* AUTHENTICATION LABEL */}

      <div className="club-kicker">

        <span>
          THE SANCTUARY / MEMBER AUTHENTICATION
        </span>

        <span>
          ✦ SECURE MEMBER ENVIRONMENT
        </span>

      </div>

      {/* MAIN CONTENT */}

      <main className="club-main">

        <section className="auth-grid">

          {/* WELCOME PANEL */}

          <div className="welcome-panel">

            <div className="welcome-inner">

              <div className="panel-meta">

                <span className="outline-tag">
                  ✦ EXCLUSIVE ACCESS
                </span>

                <span>EST. 2025</span>

              </div>

              <div className="welcome-copy">

                <span className="eyebrow">
                  YOUR JOURNEY STARTS HERE
                </span>

                <h1>

                  WELCOME BACK TO

                  <br />

                  <em>THE SANCTUARY.</em>

                </h1>

                <h3>YOUR VAULT AWAITS.</h3>

                <p>

                  Access your private drops,
                  reserved match-worn editions,
                  rare archives, and authenticated
                  club culture crafted exclusively
                  for certified kit purists.

                </p>

              </div>

              {/* BENEFITS */}

              <div className="benefit-grid">

                <div>

                  <b>♙ RESERVED ALLOCATIONS</b>

                  <p>
                    Early access to limited kits
                    and rare collector releases.
                  </p>

                </div>

                <div>

                  <b>✦ PRIORITY DISPATCH</b>

                  <p>
                    Protected packaging with
                    white-glove delivery.
                  </p>

                </div>

                <div>

                  <b>◈ VAULT PRICING</b>

                  <p>
                    Exclusive member pricing
                    on selected pieces.
                  </p>

                </div>

                <div>

                  <b>♜ COLLECTION STATUS</b>

                  <p>
                    Track your authenticated
                    collection and verified serials.
                  </p>

                </div>

              </div>

            </div>

            <div className="panel-quote">

              <span>
                “More than a jersey. A way of life.”
              </span>

              <b>CLUB 7 ATHLETIC</b>

            </div>

          </div>

          {/* LOGIN CARD */}

          <div className="auth-card">

            <div className="card-meta">

              <span>MEMBER AUTHENTICATION</span>

              <small>◉ SECURE SIGN IN</small>

            </div>

            <h2>ACCESS YOUR ACCOUNT</h2>

            <p className="card-description">

              Enter your registered credentials
              to unlock your personal dashboard,
              exclusive drops, and verified purchases.

            </p>

            {/* SUCCESS NOTIFICATION */}

            {notice && (

              <div
                className="login-success-notice"
                role="status"
              >

                <span className="login-success-icon">
                  ✓
                </span>

                <div className="login-success-content">

                  {notice}

                </div>

                <button
                  type="button"
                  className="login-notice-close"
                  onClick={() => setNotice("")}
                  aria-label="Dismiss notification"
                >

                  ×

                </button>

              </div>

            )}

            {/* SOCIAL LOGIN */}

            <div className="social-row">

              <button
                type="button"
                disabled
              >

                ✥ &nbsp; GOOGLE

              </button>

              <button
                type="button"
                disabled
              >

                 &nbsp; APPLE

              </button>

            </div>

            <div className="form-divider">

              <span>OR SIGN IN WITH EMAIL</span>

            </div>

            {/* LOGIN FORM */}

            <form
              className="auth-form"
              onSubmit={submit}
            >

              {/* EMAIL */}

              <label htmlFor="login-email">
                EMAIL ADDRESS
              </label>

              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="clubmember@example.com"
                value={form.email}
                onChange={change}
                disabled={loading}
                required
              />

              {/* PASSWORD HEADING */}

              <div className="password-heading">

                <label htmlFor="login-password">

                  LOCKER KEYCODE / PASSWORD

                </label>

                <Link
                  to="/forgot-password"
                  className="text-action"
                >

                  FORGOT KEYCODE?

                </Link>

              </div>

              {/* PASSWORD INPUT */}

              <div className="login-password-wrapper">

                <input
                  id="login-password"
                  name="password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={change}
                  disabled={loading}
                  required
                />

                <button
                  type="button"
                  className="login-password-toggle"
                  onClick={() =>
                    setShowPassword(
                      (previous) => !previous
                    )
                  }
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  aria-pressed={showPassword}
                  disabled={loading}
                >

                  {showPassword ? "HIDE" : "SHOW"}

                </button>

              </div>

              {/* REMEMBER ME */}
                              

<label className="check-row">

  <input
    type="checkbox"
    name="rememberMe"
    checked={rememberMe}
    onChange={(e) =>
      setRememberMe(e.target.checked)
    }
    disabled={loading}
  />

  <span>
    Remember my locker on this device
  </span>

</label>

              {/* ERROR MESSAGE */}

              {error && (

                <p
                  className="form-message error-message"
                  role="alert"
                >

                  {error}

                </p>

              )}

              {/* LOGIN BUTTON */}

              <button
                className="gold-button"
                type="submit"
                disabled={loading}
                aria-busy={loading}
              >

                {loading
                  ? "PLEASE WAIT..."
                  : "ENTER CLUB 7 LOCKER →"}

              </button>

            </form>

            {/* SIGNUP LINK */}

            <div className="register-block">

              <Link
                to="/signup"
                className="create-account-link"
              >

                Create an Account →

              </Link>

            </div>

            {/* SECURITY INFORMATION */}

            <div className="security-line">

              <span>
                ◎ MEMBER AUTHENTICATION
              </span>

              <span>
                EMAIL OTP VERIFICATION
              </span>

            </div>

          </div>

        </section>

        {/* SERVICE STRIP */}

        <ServiceStrip />

        {/* NEWSLETTER */}

        <section className="newsletter">

          <div>

            <span>
              THE CLUB YOU WANT TO BE IN.
            </span>

            <h2>
              FIRST TO KNOW. FIRST TO WEAR.
            </h2>

            <p>

              New kits, archived retro drops,
              and exclusive squad offers straight
              to your inbox.

            </p>

          </div>

          <form
            onSubmit={(e) => e.preventDefault()}
          >

            <input
              type="email"
              placeholder="Enter your email address"
              aria-label="Email address"
            />

            <button type="submit">
              JOIN US +
            </button>

          </form>

        </section>

      </main>

      <Footer />

    </div>

  );

}

// ========================================
// SERVICE STRIP
// ========================================

function ServiceStrip() {

  const items = [

    [
      "♧",
      "ALL INDIA DELIVERY",
      "Complimentary insured dispatch on qualifying orders."
    ],

    [
      "▣",
      "FIND YOUR PERFECT FIT",
      "Dedicated fit support for confident sizing."
    ],

    [
      "↻",
      "EASY 7-DAY EXCHANGES",
      "Hassle-free size and fit swaps."
    ],

    [
      "◎",
      "100% AUTHENTIC BADGES",
      "Official authentication for every product."
    ]

  ];

  return (

    <section className="service-strip">

      {items.map(([icon, title, description]) => (

        <div
          className="service-item"
          key={title}
        >

          <span>{icon}</span>

          <div>

            <b>{title}</b>

            <p>{description}</p>

          </div>

        </div>

      ))}

    </section>

  );

}

// ========================================
// FOOTER
// ========================================

function Footer() {

  return (

    <footer className="club-footer">

      <div className="footer-columns">

        <div>

          <Link
            className="club-logo"
            to="/login"
          >

            <span className="club-logo-mark">
              7
            </span>

            CLUB 7 STORE

          </Link>

          <p>

            For the badge. For the moments.
            For the game. Curating the world's
            most revered club kits and authentic
            football heritage.

          </p>

          <b>CONCIERGE DESK</b>

          <a href="mailto:hello@club7.example">
            hello@club7.example
          </a>

        </div>

        <div>

          <b>SHOP</b>

          <a href="#shop">Shop All Kits</a>

          <a href="#jerseys">Club Jerseys</a>

          <a href="#national">National Teams</a>

          <a href="#retro">Retro &amp; Archive</a>

        </div>

        <div>

          <b>CUSTOMER CARE</b>

          <a href="#contact">Contact Us</a>

          <a href="#size">Size Guide &amp; Fit</a>

          <a href="#shipping">
            Shipping &amp; Delivery
          </a>

          <a href="#returns">
            Returns &amp; Exchanges
          </a>

        </div>

        <div>

          <b>THE CLUB</b>

          <a href="#auth">
            Authentication Guarantee
          </a>

          <a href="#about">About Club</a>

          <a href="#culture">Club Culture</a>

          <a href="#privacy">Privacy Policy</a>

        </div>

      </div>

      <div className="footer-watermark">
        CLUB 7 STORE
      </div>

      <div className="footer-bottom">

        <span>

          © 2025 CLUB 7 STORE.
          ALL RIGHTS RESERVED.

        </span>

        <span>
          PAYMENT METHOD &nbsp; CASH ON DELIVERY
        </span>

      </div>

    </footer>

  );

}
