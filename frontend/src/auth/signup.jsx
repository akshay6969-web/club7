
import React, { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "./api.js";
import "../style/login.css";
import "../style/signup.css";

export default function Signup() {
  const navigate = useNavigate();

  // ========================================
  // FORM STATES
  // ========================================

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    membership: "standard",
    acceptedTerms: false,
    updates: false
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [showPassword, setShowPassword] = useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const submitting = useRef(false);

  // ========================================
  // HANDLE INPUT CHANGES
  // ========================================

  function change(e) {
    const { name, value, type, checked } = e.target;

    setForm(previous => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value
    }));

    setError("");
  }

  // ========================================
  // HANDLE REGISTRATION
  // ========================================

  async function submit(e) {
    e.preventDefault();

    if (submitting.current) return;

    setError("");

    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();

    // Full name validation
    if (name.length < 2 || name.length > 80) {
      return setError(
        "Please enter a valid name between 2 and 80 characters."
      );
    }

    // Email validation
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      return setError(
        "Please enter a valid email address."
      );
    }

    // Password length validation
    if (form.password.length < 8) {
      return setError(
        "Password must contain at least 8 characters."
      );
    }

    // Prevent passwords containing only spaces
    if (!form.password.trim()) {
      return setError(
        "Password cannot contain only spaces."
      );
    }

    // Confirm password validation
    if (form.password !== form.confirmPassword) {
      return setError(
        "Your passwords do not match."
      );
    }

    // Membership validation
    if (
      !["standard", "gold", "elite"].includes(form.membership)
    ) {
      return setError(
        "Please select a valid membership level."
      );
    }

    // Terms and conditions validation
    if (!form.acceptedTerms) {
      return setError(
        "Please accept the terms and conditions."
      );
    }

    submitting.current = true;
    setLoading(true);

    try {
      const data = await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          password: form.password,
          membership: form.membership,
          acceptedTerms: form.acceptedTerms
        })
      });

      // Navigate to OTP verification page
      navigate("/verify-email", {
        replace: true,
        state: {
          email: data.email || email
        }
      });

    } catch (err) {
      setError(
        err.message || "Registration failed. Please try again."
      );
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  // ========================================
  // SIGNUP PAGE
  // ========================================

  return (
    <div className="club-page">

      {/* Announcement Bar */}

      <div className="club-announcement">
        ✦ FOR THE LOVE OF FOOTBALL. FREE SHIPPING ON ORDERS
        ABOVE ₹7,999.
      </div>

      {/* Header */}

      <header className="club-header">

        <Link className="club-logo" to="/login">
          <span className="club-logo-mark">7</span>
          CLUB 7
        </Link>

        <div className="club-header-actions">
          <span>⌕</span>
          <span className="vip-label">♛ VIP BENEFITS</span>
          <span>♙</span>
        </div>

      </header>

      {/* Page Kicker */}

      <div className="club-kicker">
        <span>THE SANCTUARY / MEMBER REGISTRATION</span>
        <span>✦ SECURE MEMBER ENROLLMENT</span>
      </div>

      {/* Main Content */}

      <main className="club-main">

        <section className="auth-grid signup-grid">

          {/* ========================================
              LEFT WELCOME PANEL
          ======================================== */}

          <div className="welcome-panel">

            <div className="welcome-inner">

              <div className="panel-meta">
                <span className="outline-tag">
                  ✦ EXCLUSIVE MEMBERSHIP
                </span>

                <span>EST. 2025</span>
              </div>

              <div className="welcome-copy">

                <span className="eyebrow">
                  YOUR JOURNEY STARTS HERE
                </span>

                <h1>
                  JOIN THE INNER CIRCLE.
                  <br />
                  <em>OWN THE LEGACY.</em>
                </h1>

                <p>
                  Step beyond ordinary fandom. Register to
                  access authenticated match-worn garments,
                  limited-edition drops, and your personalized
                  club experience.
                </p>

              </div>

              {/* Membership Benefits */}

              <div className="benefit-grid">

                <div>
                  <b>♙ INSTANT EARLY ACCESS</b>
                  <p>
                    Get first access to exclusive drops and
                    limited releases.
                  </p>
                </div>

                <div>
                  <b>♧ MEMBER COLLECTIVE</b>
                  <p>
                    Join exclusive club discussions and
                    community events.
                  </p>
                </div>

                <div>
                  <b>✦ COMPLIMENTARY EXCHANGES</b>
                  <p>
                    Enjoy hassle-free exchanges and
                    personalized support.
                  </p>
                </div>

                <div>
                  <b>◇ COLLECTOR EXPERIENCES</b>
                  <p>
                    Exclusive invitations to special
                    collector events.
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

          {/* ========================================
              RIGHT SIGNUP CARD
          ======================================== */}

          <div className="auth-card signup-card">

            <div className="card-meta">
              <span>MEMBER ENROLLMENT</span>
              <small>◉ SECURE REGISTRATION</small>
            </div>

            <h2>CREATE YOUR ACCOUNT</h2>

            <p className="card-description">
              Sign up to unlock exclusive access to our
              curated football culture, rare drops, and
              member-only experiences.
            </p>

            {/* Social Registration */}

            <div className="social-row">

              <button type="button" disabled>
                ✥ &nbsp; GOOGLE
              </button>

              <button type="button" disabled>
                 &nbsp; APPLE
              </button>

            </div>

            <div className="form-divider">
              <span>OR REGISTER WITH EMAIL</span>
            </div>

            {/* ========================================
                REGISTRATION FORM
            ======================================== */}

            <form
              className="auth-form signup-form"
              onSubmit={submit}
            >

              {/* Full Name */}

              <label htmlFor="signup-name">
                FULL LEGAL NAME
              </label>

              <input
                id="signup-name"
                name="name"
                type="text"
                value={form.name}
                onChange={change}
                placeholder="Enter your full name"
                autoComplete="name"
                minLength="2"
                maxLength="80"
                required
              />

              {/* Email Address */}

              <label htmlFor="signup-email">
                EMAIL ADDRESS
              </label>

              <input
                id="signup-email"
                name="email"
                type="email"
                value={form.email}
                onChange={change}
                placeholder="clubmember@example.com"
                autoComplete="email"
                required
              />

              {/* ========================================
                  PASSWORD AND CONFIRM PASSWORD
              ======================================== */}

              <div className="signup-password-row">

                {/* Password */}

                <div>

                  <label htmlFor="signup-password">
                    PASSWORD
                  </label>

                  <div className="signup-password-wrapper">

                    <input
                      id="signup-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={change}
                      placeholder="Create password"
                      autoComplete="new-password"
                      minLength="8"
                      required
                    />

                    <button
                      type="button"
                      className="signup-password-toggle"
                      onClick={() =>
                        setShowPassword(previous => !previous)
                      }
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                      aria-pressed={showPassword}
                    >
                      {showPassword ? "HIDE" : "SHOW"}
                    </button>

                  </div>

                </div>

                {/* Confirm Password */}

                <div>

                  <label htmlFor="signup-confirm">
                    CONFIRM PASSWORD
                  </label>

                  <div className="signup-password-wrapper">

                    <input
                      id="signup-confirm"
                      name="confirmPassword"
                      type={
                        showConfirmPassword
                          ? "text"
                          : "password"
                      }
                      value={form.confirmPassword}
                      onChange={change}
                      placeholder="Confirm password"
                      autoComplete="new-password"
                      minLength="8"
                      required
                    />

                    <button
                      type="button"
                      className="signup-password-toggle"
                      onClick={() =>
                        setShowConfirmPassword(
                          previous => !previous
                        )
                      }
                      aria-label={
                        showConfirmPassword
                          ? "Hide confirmation password"
                          : "Show confirmation password"
                      }
                      aria-pressed={showConfirmPassword}
                    >
                      {showConfirmPassword ? "HIDE" : "SHOW"}
                    </button>

                  </div>

                </div>

              </div>

              {/* Password Requirements */}

              <div className="password-hint">
                <span>PASSWORD REQUIREMENTS</span>
                <small>Minimum 8 characters</small>
              </div>

              {/* ========================================
                  MEMBERSHIP SELECTION
              ======================================== */}

              <label>SELECT YOUR MEMBERSHIP LEVEL</label>

              <div className="membership-options">

                {["standard", "gold", "elite"].map(level => (

                  <label
                    className="membership-option"
                    key={level}
                  >

                    <input
                      type="radio"
                      name="membership"
                      value={level}
                      checked={form.membership === level}
                      onChange={change}
                    />

                    <span>{level.toUpperCase()}</span>

                  </label>

                ))}

              </div>

              {/* Terms and Conditions */}

              <label className="check-row">

                <input
                  type="checkbox"
                  name="acceptedTerms"
                  checked={form.acceptedTerms}
                  onChange={change}
                  required
                />

                <span>
                  I agree to the Terms of Service, Privacy
                  Policy, and Membership Guidelines.
                </span>

              </label>

              {/* Marketing Preferences */}

              <label className="check-row">

                <input
                  type="checkbox"
                  name="updates"
                  checked={form.updates}
                  onChange={change}
                />

                <span>
                  Send me exclusive offers, updates, and
                  member notifications.
                </span>

              </label>

              {/* Error Message */}

              {error && (
                <p
                  className="form-message error-message"
                  role="alert"
                >
                  {error}
                </p>
              )}

              {/* Registration Button */}

              <button
                className="gold-button"
                type="submit"
                disabled={loading}
                aria-busy={loading}
              >
                {loading
                  ? "CREATING ACCOUNT..."
                  : "JOIN CLUB 7 STORE →"}
              </button>

            </form>

            {/* Existing Account Navigation */}

            <div className="register-block signup-register">

              <p>Already have an account?</p>

              <Link to="/login">
                SIGN IN →
              </Link>

            </div>

            {/* Security Information */}

            <div className="security-line">

              <span>
                ◎ SECURE MEMBER REGISTRATION
              </span>

              <span>EMAIL OTP VERIFICATION</span>

            </div>

          </div>

        </section>

        {/* ========================================
            SERVICE STRIP
        ======================================== */}

        <section className="service-strip">

          <div className="service-item">
            <span>♧</span>

            <div>
              <b>ALL INDIA DELIVERY</b>
              <p>
                Insured dispatch on qualifying orders.
              </p>
            </div>
          </div>

          <div className="service-item">
            <span>▣</span>

            <div>
              <b>FIND YOUR PERFECT FIT</b>
              <p>
                Dedicated fit and sizing support.
              </p>
            </div>
          </div>

          <div className="service-item">
            <span>↻</span>

            <div>
              <b>EASY 7-DAY EXCHANGES</b>
              <p>
                Hassle-free size and fit swaps.
              </p>
            </div>
          </div>

          <div className="service-item">
            <span>◎</span>

            <div>
              <b>100% AUTHENTIC BADGES</b>
              <p>
                Authentication for every product.
              </p>
            </div>
          </div>

        </section>

        {/* ========================================
            NEWSLETTER SECTION
        ======================================== */}

        <section className="newsletter">

          <div>

            <span>THE CLUB YOU WANT TO BE IN.</span>

            <h2>FIRST TO KNOW. FIRST TO WEAR.</h2>

            <p>
              New kits, archived retro drops, and exclusive
              squad offers straight to your inbox.
            </p>

          </div>

          <form onSubmit={e => e.preventDefault()}>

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

      {/* ========================================
          FOOTER
      ======================================== */}

      <footer className="club-footer">

        <div className="footer-columns">

          {/* Brand Information */}

          <div>

            <Link className="club-logo" to="/login">

              <span className="club-logo-mark">7</span>

              CLUB 7 STORE

            </Link>

            <p>
              For the badge. For the moments. For the game.
              Curating the world's most revered club kits
              and authentic football heritage.
            </p>

            <b>CONCIERGE DESK</b>

            <a href="mailto:hello@club7.example">
              hello@club7.example
            </a>

          </div>

          {/* Shop Links */}

          <div>

            <b>SHOP</b>

            <a href="#shop">Shop All Kits</a>
            <a href="#clubs">Club Jerseys</a>
            <a href="#national">National Teams</a>
            <a href="#retro">Retro &amp; Archive</a>

          </div>

          {/* Customer Care */}

          <div>

            <b>CUSTOMER CARE</b>

            <a href="#contact">Contact Us</a>
            <a href="#size">Size Guide &amp; Fit</a>
            <a href="#shipping">Shipping &amp; Delivery</a>
            <a href="#returns">Returns &amp; Exchanges</a>

          </div>

          {/* Club Information */}

          <div>

            <b>THE CLUB</b>

            <a href="#auth">Authentication Guarantee</a>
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
            © 2025 CLUB 7 STORE. ALL RIGHTS RESERVED.
          </span>

          <span>
            PAYMENT METHOD &nbsp; CASH ON DELIVERY
          </span>

        </div>

      </footer>

    </div>
  );
}
