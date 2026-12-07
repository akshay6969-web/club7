import React, {
  useEffect,
  useState,
  useRef,
} from "react";

import {
  Link,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";

import { useAuth } from "../Context/AuthContext.jsx";
import { apiRequest } from "./api.js";
import { getToken } from "./session.js";
import SavedAddresses from "../components/SavedAddresses.jsx";

import "../style/Account.css";
import "../style/SavedAddresses.css";

// ========================================
// ACCOUNT ICON
// ========================================

function AccountIcon({ name }) {
  return (
    <span
      className="material-symbols-outlined account-icon"
      aria-hidden="true"
    >
      {name}
    </span>
  );
}

// ========================================
// MEMBERSHIP LABELS
// ========================================

const MEMBERSHIP_LABELS = {
  standard: "Standard",
  gold: "Gold",
  elite: "Elite",
};

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// ========================================
// ACCOUNT CARD
// ========================================

function AccountCard({
  icon,
  title,
  description,
  action,
  to,
  href,
}) {
  return (
    <Link
      to={to || `/account${href || ""}`}
      className="account-card"
    >
      <div className="account-card-icon">
        <AccountIcon name={icon} />
      </div>

      <h3>{title}</h3>
      <p>{description}</p>

      <div className="account-card-action">
        <span>{action}</span>
        <AccountIcon name="arrow_forward" />
      </div>
    </Link>
  );
}

// ========================================
// PROFILE RESPONSE VALIDATION
// ========================================

function isValidProfile(profile, userId) {
  return (
    profile &&
    profile.id === userId &&
    typeof profile.name === "string" &&
    typeof profile.email === "string" &&
    typeof profile.phone === "string" &&
    Array.isArray(profile.addresses)
  );
}

// ========================================
// PERSONAL INFORMATION
// ========================================

function PersonalInformation({
  profile,
  onProfileUpdated,
  sessionToken,
}) {
  const [editing, setEditing] = useState(false);

  const [form, setForm] = useState({
    name: profile.name || "",
    phone: profile.phone || "",
  });

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");

  const submittingRef = useRef(false);
  const mountedRef = useRef(false);
  const nameInputRef = useRef(null);
  const phoneInputRef = useRef(null);
  const editButtonRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (editing) {
      nameInputRef.current?.focus();
    }
  }, [editing]);

  function handleEdit() {
    if (submittingRef.current) return;

    setForm({
      name: profile.name || "",
      phone: profile.phone || "",
    });

    setFormError("");
    setSuccess("");
    setEditing(true);
  }

  function handleCancel() {
    if (submittingRef.current) return;

    setForm({
      name: profile.name || "",
      phone: profile.phone || "",
    });

    setFormError("");
    setSuccess("");
    setEditing(false);
  }

  function handleChange(event) {
    if (submittingRef.current) return;

    const { name, value } = event.target;

    if (name !== "name" && name !== "phone") {
      return;
    }

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFormError("");
    setSuccess("");
  }

  async function handleSave(event) {
    event.preventDefault();

    if (submittingRef.current) return;

    setFormError("");
    setSuccess("");

    const name = form.name.trim();
    const phone = form.phone.trim();

    if (name.length < 2 || name.length > 80) {
      setFormError(
        "Full name must contain between 2 and 80 characters."
      );

      nameInputRef.current?.focus();
      return;
    }

    if (!/\p{L}/u.test(name)) {
      setFormError("Please enter a valid full name.");

      nameInputRef.current?.focus();
      return;
    }

    if (
      phone !== "" &&
      !/^[6-9][0-9]{9}$/.test(phone)
    ) {
      setFormError(
        "Enter a valid 10-digit Indian mobile number."
      );

      phoneInputRef.current?.focus();
      return;
    }

    if (
      !sessionToken ||
      getToken() !== sessionToken
    ) {
      setFormError(
        "Your session has changed. Please sign in again."
      );
      return;
    }

    if (
      name === profile.name &&
      phone === (profile.phone || "")
    ) {
      setEditing(false);
      setSuccess("No changes were required.");
      return;
    }

    submittingRef.current = true;
    setSaving(true);

    try {
      const data = await apiRequest("/profile", {
        method: "PATCH",

        headers: {
          Authorization: `Bearer ${sessionToken}`,
        },

        body: JSON.stringify({
          name,
          phone,
        }),
      });

      if (
        !mountedRef.current ||
        getToken() !== sessionToken
      ) {
        return;
      }

      if (!isValidProfile(data.profile, profile.id)) {
        throw new Error(
          "The update response could not be verified. Refresh your profile before trying again."
        );
      }

      const result = onProfileUpdated(
        data.profile,
        sessionToken
      );

      if (
        !result?.applied ||
        !mountedRef.current ||
        getToken() !== sessionToken
      ) {
        return;
      }

      setForm({
        name: data.profile.name,
        phone: data.profile.phone || "",
      });

      setEditing(false);

      setSuccess(
        result.synchronized
          ? "Profile updated successfully."
          : "Profile saved successfully. Refresh the page to synchronize your account information."
      );
    } catch (err) {
      if (
        !mountedRef.current ||
        getToken() !== sessionToken
      ) {
        return;
      }

      if (
        err.status === 0 ||
        err.status >= 500
      ) {
        setFormError(
          "The request could not be confirmed. Your changes may have been saved. Refresh your profile before retrying."
        );
      } else {
        setFormError(
          err.message ||
          "Unable to update your profile."
        );
      }
    } finally {
      submittingRef.current = false;

      if (
        mountedRef.current &&
        getToken() === sessionToken
      ) {
        setSaving(false);
      }
    }
  }

  return (
    <section
      id="personal-information"
      className="account-panel"
    >
      <div className="account-panel-heading">
        <AccountIcon name="person" />

        <div className="account-edit-heading-text">
          <h2>Personal Information</h2>
          <p>Your registered account details.</p>
        </div>

        {!editing && (
          <button
            ref={editButtonRef}
            type="button"
            className="account-edit-button"
            onClick={handleEdit}
          >
            <AccountIcon name="edit" />
            EDIT PROFILE
          </button>
        )}
      </div>

      {success && (
        <div
          className="account-form-success"
          role="status"
        >
          <AccountIcon name="check_circle" />
          <span>{success}</span>
        </div>
      )}

      {editing ? (
        <form
          className="account-edit-form"
          onSubmit={handleSave}
          aria-busy={saving}
          noValidate
        >
          <div className="account-form-grid">

            <div className="account-form-field">
              <label htmlFor="account-full-name">
                FULL NAME
              </label>

              <input
                ref={nameInputRef}
                id="account-full-name"
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                autoComplete="name"
                minLength={2}
                maxLength={80}
                required
                disabled={saving}
              />

              <small>
                Enter between 2 and 80 characters.
              </small>
            </div>

            <div className="account-form-field">
              <label htmlFor="account-email">
                EMAIL ADDRESS
              </label>

              <div className="account-readonly-input">
                <input
                  id="account-email"
                  type="email"
                  value={profile.email}
                  readOnly
                  autoComplete="email"
                />

                <AccountIcon name="lock" />
              </div>

              <small>
                Your verified email cannot be edited here.
              </small>
            </div>

            <div className="account-form-field">
              <label htmlFor="account-phone">
                MOBILE NUMBER
              </label>

              <input
                ref={phoneInputRef}
                id="account-phone"
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="Enter 10-digit mobile number"
                autoComplete="tel-national"
                inputMode="numeric"
                maxLength={10}
                pattern="[6-9][0-9]{9}"
                disabled={saving}
              />

              <small>
                Optional. Enter a valid Indian mobile number.
              </small>
            </div>

            <div className="account-form-field">
              <label htmlFor="account-member-since">
                MEMBER SINCE
              </label>

              <div className="account-readonly-input">
                <input
                  id="account-member-since"
                  type="text"
                  value={formatDate(profile.createdAt)}
                  readOnly
                />

                <AccountIcon name="lock" />
              </div>

              <small>
                Your original account joining date.
              </small>
            </div>
          </div>

          {formError && (
            <div
              className="account-form-error"
              role="alert"
            >
              <AccountIcon name="error" />
              <span>{formError}</span>
            </div>
          )}

          <div className="account-form-actions">
            <button
              type="button"
              className="account-cancel-button"
              onClick={handleCancel}
              disabled={saving}
            >
              CANCEL
            </button>

            <button
              type="submit"
              className="account-save-button"
              disabled={saving}
            >
              {saving ? (
                <>
                  <span
                    className="account-button-spinner"
                    aria-hidden="true"
                  />

                  SAVING CHANGES...
                </>
              ) : (
                <>
                  <AccountIcon name="save" />
                  SAVE CHANGES
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <dl className="account-details-grid">
          <div className="account-detail">
            <dt>FULL NAME</dt>
            <dd>{profile.name}</dd>
          </div>

          <div className="account-detail">
            <dt>EMAIL ADDRESS</dt>
            <dd>{profile.email}</dd>
          </div>

          <div className="account-detail">
            <dt>MOBILE NUMBER</dt>
            <dd>{profile.phone || "Not added yet"}</dd>
          </div>

          <div className="account-detail">
            <dt>MEMBER SINCE</dt>
            <dd>{formatDate(profile.createdAt)}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}

// ========================================
// MEMBERSHIP OVERVIEW
// ========================================

function MembershipOverview({ profile }) {
  const tier = profile.membership;

  const membership =
    MEMBERSHIP_LABELS[tier] || "Unknown";

  const tiers = [
    {
      id: "standard",
      icon: "person",
      description: "Standard membership tier.",
    },
    {
      id: "gold",
      icon: "workspace_premium",
      description: "Gold membership tier.",
    },
    {
      id: "elite",
      icon: "diamond",
      description: "Elite membership tier.",
    },
  ];

  return (
    <>
      <div className="account-membership-display">
        <AccountIcon name="workspace_premium" />

        <h3>
          {membership.toUpperCase()} MEMBERSHIP
        </h3>

        <p>
          Member since {formatDate(profile.createdAt)}
        </p>

        <span className="account-tier-current-label">
          {MEMBERSHIP_LABELS[tier]
            ? "YOUR CURRENT TIER"
            : "TIER NOT AVAILABLE"}
        </span>
      </div>

      <h3 className="account-tier-heading">
        EXPLORE MEMBERSHIP TIERS
      </h3>

      <div className="account-tier-grid">
        {tiers.map((item) => (
          <article
            key={item.id}
            className={`account-tier-card ${
              tier === item.id
                ? "account-tier-current"
                : ""
            }`}
          >
            <AccountIcon name={item.icon} />

            <h4>
              {MEMBERSHIP_LABELS[item.id].toUpperCase()}
            </h4>

            <p>{item.description}</p>

            <span className="account-tier-label">
              {tier === item.id
                ? "CURRENT MEMBERSHIP"
                : "TIER PREVIEW"}
            </span>
          </article>
        ))}
      </div>

      <p className="account-membership-note">
        Membership benefits, pricing and upgrades will
        be announced later. Your current membership is unchanged.
      </p>
    </>
  );
}

// ========================================
// PASSWORD MANAGEMENT
// ========================================

const EMPTY_PASSWORD_FORM = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

function ChangePassword({
  sessionToken,
  onPasswordChanged,
}) {
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState(
    EMPTY_PASSWORD_FORM
  );

  const [show, setShow] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [uncertain, setUncertain] = useState(false);

  const submitting = useRef(false);
  const mounted = useRef(false);
  const currentInput = useRef(null);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (open) {
      currentInput.current?.focus();
    }
  }, [open]);

  function clearFields() {
    setForm(EMPTY_PASSWORD_FORM);
    setShow({});
  }

  function handleCancel() {
    if (submitting.current) return;

    clearFields();
    setError("");
    setOpen(false);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting.current || uncertain) return;

    setError("");

    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = form;

    const bytes = (value) =>
      new TextEncoder().encode(value).length;

    if (
      !sessionToken ||
      getToken() !== sessionToken
    ) {
      setError(
        "Your session has changed. Please sign in again."
      );
      return;
    }

    if (
      !currentPassword.trim() ||
      bytes(currentPassword) > 72
    ) {
      setError(
        "Enter your current password (maximum 72 bytes)."
      );

      currentInput.current?.focus();
      return;
    }

    if (
      newPassword.length < 8 ||
      !newPassword.trim() ||
      bytes(newPassword) > 72
    ) {
      setError(
        "Choose at least 8 characters, not only spaces, and no more than 72 bytes."
      );
      return;
    }

    if (currentPassword === newPassword) {
      setError(
        "Your new password must be different from your current password."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Your new passwords do not match.");
      return;
    }

    submitting.current = true;
    setSaving(true);

    try {
      const data = await apiRequest(
        "/auth/change-password",
        {
          method: "POST",

          headers: {
            Authorization: `Bearer ${sessionToken}`,
          },

          body: JSON.stringify({
            currentPassword,
            newPassword,
          }),
        }
      );

      if (getToken() !== sessionToken) return;

      if (data?.passwordChanged !== true) {
        const error = new Error(
          "Unable to confirm password change."
        );

        error.status = 0;
        throw error;
      }

      if (mounted.current) {
        clearFields();
      }

      onPasswordChanged(sessionToken);
    } catch (err) {
      if (
        !mounted.current ||
        getToken() !== sessionToken
      ) {
        return;
      }

      if (!err.status || err.status >= 500) {
        clearFields();
        setUncertain(true);

        setError(
          "The password change could not be confirmed. Sign out and try signing in with your new password before attempting another change."
        );
      } else {
        setError(
          err.message || "Unable to change your password."
        );
      }
    } finally {
      submitting.current = false;

      if (mounted.current) {
        setSaving(false);
      }
    }
  }

  const fields = [
    {
      name: "currentPassword",
      label: "CURRENT PASSWORD",
      autoComplete: "current-password",
    },
    {
      name: "newPassword",
      label: "NEW PASSWORD",
      autoComplete: "new-password",
    },
    {
      name: "confirmPassword",
      label: "CONFIRM NEW PASSWORD",
      autoComplete: "new-password",
    },
  ];

  return (
    <>
      <div className="account-security-row account-password-row">
        <div>
          <h3>Password</h3>

          <p>
            Update your password to keep your account secure.
          </p>
        </div>

        <button
          type="button"
          className="account-edit-button"
          aria-expanded={open}
          aria-controls={
            open ? "account-password-form" : undefined
          }
          disabled={saving || uncertain}
          onClick={() =>
            open ? handleCancel() : setOpen(true)
          }
        >
          <AccountIcon name="lock" />

          {open
            ? "CLOSE FORM"
            : "CHANGE PASSWORD"}
        </button>
      </div>

      {open && (
        <form
          id="account-password-form"
          className="account-password-form"
          onSubmit={handleSubmit}
          aria-busy={saving}
          noValidate
        >
          <p className="account-password-note">
            You will need to sign in again on all devices
            after changing your password.
          </p>

          {fields.map((field) => (
            <div
              className="account-form-field"
              key={field.name}
            >
              <label htmlFor={`account-${field.name}`}>
                {field.label}
              </label>

              <div className="account-password-input">
                <input
                  ref={
                    field.name === "currentPassword"
                      ? currentInput
                      : undefined
                  }
                  id={`account-${field.name}`}
                  name={field.name}
                  type={
                    show[field.name]
                      ? "text"
                      : "password"
                  }
                  autoComplete={field.autoComplete}
                  value={form[field.name]}
                  onChange={handleChange}
                  maxLength={72}
                  required
                  disabled={saving || uncertain}
                />

                <button
                  type="button"
                  className="account-password-toggle"
                  aria-label={`${
                    show[field.name] ? "Hide" : "Show"
                  } ${field.label.toLowerCase()}`}
                  disabled={saving || uncertain}
                  onClick={() =>
                    setShow((previous) => ({
                      ...previous,
                      [field.name]: !previous[field.name],
                    }))
                  }
                >
                  <AccountIcon
                    name={
                      show[field.name]
                        ? "visibility_off"
                        : "visibility"
                    }
                  />
                </button>
              </div>

              {field.name === "newPassword" && (
                <small>
                  At least 8 characters; maximum 72 UTF-8 bytes.
                </small>
              )}
            </div>
          ))}

          {error && (
            <div
              className="account-form-error"
              role="alert"
            >
              <AccountIcon name="error" />
              <span>{error}</span>
            </div>
          )}

          <div className="account-form-actions">
            {uncertain ? (
              <button
                type="button"
                className="account-save-button"
                onClick={() =>
                  onPasswordChanged(sessionToken, false)
                }
              >
                SIGN OUT
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="account-cancel-button"
                  onClick={handleCancel}
                  disabled={saving}
                >
                  CANCEL
                </button>

                <button
                  type="submit"
                  className="account-save-button"
                  disabled={saving}
                >
                  {saving
                    ? "CHANGING PASSWORD..."
                    : "UPDATE PASSWORD"}
                </button>
              </>
            )}
          </div>

          <Link
            to="/forgot-password"
            className="account-password-recovery"
          >
            Forgot your current password?
          </Link>
        </form>
      )}
    </>
  );
}

// ========================================
// MAIN CUSTOMER ACCOUNT PAGE
// ========================================

export default function Account() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    user,
    loading: authLoading,
    isAuthenticated,
    sessionError,
    validateSession,
    logout,
    updateUserProfile,
  } = useAuth();

  const [profile, setProfile] = useState(null);
  const [profileToken, setProfileToken] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const userId = user?.id;
  const token = getToken();

  // ========================================
  // LOAD CUSTOMER PROFILE
  // ========================================

  useEffect(() => {
    if (!isAuthenticated || !userId || !token) {
      setProfile(null);
      setProfileToken(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    let active = true;

    async function loadProfile() {
      setLoading(true);
      setError("");
      setProfile(null);
      setProfileToken(null);

      try {
        const data = await apiRequest("/profile", {
          method: "GET",

          headers: {
            Authorization: `Bearer ${token}`,
          },

          signal: controller.signal,
          cache: "no-store",
        });

        if (!isValidProfile(data.profile, userId)) {
          throw new Error(
            "Invalid customer profile response."
          );
        }

        if (
          active &&
          getToken() === token
        ) {
          setProfile(data.profile);
          setProfileToken(token);
        }
      } catch (err) {
        if (
          err.name !== "AbortError" &&
          active &&
          getToken() === token
        ) {
          setError(
            err.message || "Unable to load profile."
          );
        }
      } finally {
        if (
          active &&
          getToken() === token
        ) {
          setLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    isAuthenticated,
    userId,
    token,
    refreshKey,
  ]);

  // ========================================
  // CURRENT USER VALIDATION
  // ========================================

  const currentProfile =
    isAuthenticated &&
    profile?.id === userId &&
    token &&
    profileToken === token
      ? profile
      : null;

  const membership =
    MEMBERSHIP_LABELS[currentProfile?.membership] ||
    "Unknown";

  const profileReady = Boolean(
    currentProfile &&
    !authLoading &&
    !loading &&
    !sessionError &&
    !error
  );

  // ========================================
  // ACCOUNT SECTION NAVIGATION
  // ========================================

  useEffect(() => {
    if (!profileReady || !location.hash) {
      return;
    }

    const allowedSections = [
      "#personal-information",
      "#saved-addresses",
      "#membership",
      "#account-security",
    ];

    if (!allowedSections.includes(location.hash)) {
      return;
    }

    const sectionId = location.hash.slice(1);

    const frame = window.requestAnimationFrame(() => {
      const section =
        document.getElementById(sectionId);

      if (!section) return;

      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      section.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [
    profileReady,
    location.hash,
    location.key,
  ]);

  // ========================================
  // UPDATE PROFILE
  // ========================================

  function handleProfileUpdated(
    updatedProfile,
    requestToken
  ) {
    if (
      !isAuthenticated ||
      !requestToken ||
      requestToken !== token ||
      getToken() !== requestToken ||
      !isValidProfile(updatedProfile, userId)
    ) {
      return {
        applied: false,
        synchronized: false,
      };
    }

    let synchronized = false;

    try {
      synchronized = updateUserProfile(
        updatedProfile,
        requestToken
      );
    } catch {
      synchronized = false;
    }

    setProfile((previous) => {
      if (
        !previous ||
        previous.id !== userId ||
        getToken() !== requestToken
      ) {
        return previous;
      }

      return {
        ...previous,
        name: updatedProfile.name,
        phone: updatedProfile.phone,
        updatedAt: updatedProfile.updatedAt,
      };
    });

    setProfileToken(requestToken);

    return {
      applied: true,
      synchronized,
    };
  }

  // ========================================
  // UPDATE SAVED ADDRESSES
  // ========================================

  function handleAddressesUpdated(
    updatedAddresses,
    requestToken
  ) {
    if (
      !isAuthenticated ||
      !requestToken ||
      requestToken !== token ||
      profileToken !== requestToken ||
      getToken() !== requestToken
    ) {
      return;
    }

    if (
      !Array.isArray(updatedAddresses) ||
      updatedAddresses.length > 5
    ) {
      throw new Error(
        "Invalid saved address response."
      );
    }

    const ids = new Set();

    let defaultCount = 0;

    for (const address of updatedAddresses) {
      if (
        !address ||
        typeof address._id !== "string" ||
        !/^[a-fA-F0-9]{24}$/.test(address._id) ||
        ids.has(address._id) ||
        !["Home", "Work", "Other"].includes(address.label) ||
        typeof address.name !== "string" ||
        typeof address.phone !== "string" ||
        typeof address.address !== "string" ||
        typeof address.landmark !== "string" ||
        typeof address.city !== "string" ||
        typeof address.state !== "string" ||
        typeof address.pincode !== "string" ||
        address.country !== "India" ||
        typeof address.isDefault !== "boolean"
      ) {
        throw new Error(
          "Invalid delivery address information."
        );
      }

      ids.add(address._id);

      if (address.isDefault) {
        defaultCount += 1;
      }
    }

    if (
      updatedAddresses.length > 0 &&
      defaultCount !== 1
    ) {
      throw new Error(
        "Invalid default address information."
      );
    }

    setProfile((previous) => {
      if (
        !previous ||
        previous.id !== userId ||
        getToken() !== requestToken
      ) {
        return previous;
      }

      return {
        ...previous,
        addresses: updatedAddresses,
      };
    });
  }

  // ========================================
  // LOGOUT
  // ========================================

  function handleLogout() {
    logout();

    navigate("/login", {
      replace: true,
    });
  }

  // ========================================
  // AUTHENTICATION PROTECTION
  // ========================================

  if (
    !authLoading &&
    !sessionError &&
    !isAuthenticated
  ) {
    return <Navigate to="/login" replace />;
  }

  // ========================================
  // PAGE UI
  // ========================================

  return (
    <div className="account-page">
      <main className="account-main">

        {/* BREADCRUMB */}

        <div className="account-breadcrumb">
          <Link to="/home">Home</Link>

          <AccountIcon name="chevron_right" />

          <span>My Account</span>
        </div>

        {/* PAGE HEADING */}

        <section className="account-hero">
          <span className="account-eyebrow">
            CLUB 7 / EXCLUSIVE MEMBER LOCKER
          </span>

          <h1>
            MY <span>ACCOUNT.</span>
          </h1>

          <p>
            Your club. Your collection.
            Your experience.
          </p>
        </section>

        {/* LOADING STATE */}

        {(authLoading || loading) &&
          !sessionError && (
            <section
              className="account-state"
              role="status"
            >
              <div className="account-spinner" />

              <h2>
                Loading your member locker...
              </h2>

              <p>
                Please wait while we retrieve your profile.
              </p>
            </section>
          )}

        {/* ERROR STATE */}

        {(sessionError || error) && (
          <section
            className="account-state account-error"
            role="alert"
          >
            <AccountIcon name="error" />

            <h2>Unable to load your account</h2>

            <p>{sessionError || error}</p>

            <button
              type="button"
              className="account-primary-button"
              onClick={() => {
                if (sessionError) {
                  validateSession();
                } else {
                  setRefreshKey((key) => key + 1);
                }
              }}
            >
              TRY AGAIN
            </button>
          </section>
        )}

        {profileReady && (
          <>
            {/* MEMBERSHIP BANNER */}

            <section
              className={
                `account-member-banner ` +
                `account-tier-${currentProfile.membership}`
              }
            >
              <div className="account-avatar">
                {currentProfile.name
                  ?.trim()
                  .charAt(0)
                  .toUpperCase() || "C"}
              </div>

              <div className="account-member-info">
                <span className="account-eyebrow">
                  WELCOME TO THE CLUB
                </span>

                <h2>{currentProfile.name}</h2>

                <p>{currentProfile.email}</p>

                {currentProfile.isVerified && (
                  <div className="account-verified">
                    <AccountIcon name="verified" />

                    <span>Verified account</span>
                  </div>
                )}
              </div>

              <div className="account-membership-badge">
                <AccountIcon name="workspace_premium" />

                <span>
                  {membership.toUpperCase()} MEMBER
                </span>

                <small>
                  Since{" "}
                  {formatDate(currentProfile.createdAt)}
                </small>
              </div>
            </section>

            {/* ACCOUNT NAVIGATION */}

            <section className="account-dashboard">
              <div className="account-section-heading">
                <span className="account-eyebrow">
                  YOUR MEMBER LOCKER
                </span>

                <h2>MANAGE YOUR ACCOUNT</h2>
              </div>

              <div className="account-grid">
                <AccountCard
                  icon="person"
                  title="Personal Information"
                  description="View and update your name and mobile number."
                  action="MANAGE PROFILE"
                  href="#personal-information"
                />

                <AccountCard
                  icon="package_2"
                  title="My Orders"
                  description="View your order history and track your deliveries."
                  action="VIEW ORDERS"
                  to="/my-orders"
                />

                <AccountCard
                  icon="location_on"
                  title="Saved Addresses"
                  description="Add, edit and manage your saved delivery locations."
                  action="MANAGE ADDRESSES"
                  href="#saved-addresses"
                />

                <AccountCard
                  icon="favorite"
                  title="My Wishlist"
                  description="Explore your favourite jerseys and collectibles."
                  action="VIEW WISHLIST"
                  to="/wishlist"
                />

                <AccountCard
                  icon="workspace_premium"
                  title="Membership"
                  description="View your current tier and explore membership levels."
                  action="VIEW MEMBERSHIP"
                  href="#membership"
                />

                <AccountCard
                  icon="shield"
                  title="Account Security"
                  description="Review email verification and change your password."
                  action="VIEW SECURITY"
                  href="#account-security"
                />
              </div>
            </section>

            {/* PERSONAL INFORMATION */}

            <PersonalInformation
              key={`personal-${currentProfile.id}`}
              profile={currentProfile}
              sessionToken={token}
              onProfileUpdated={handleProfileUpdated}
            />

            {/* SAVED ADDRESSES */}

            <SavedAddresses
              key={`addresses-${currentProfile.id}`}
              profile={currentProfile}
              onAddressesUpdated={handleAddressesUpdated}
            />

            {/* MEMBERSHIP */}

            <section
              id="membership"
              className="account-panel"
            >
              <div className="account-panel-heading">
                <AccountIcon name="workspace_premium" />

                <div>
                  <h2>Membership</h2>

                  <p>
                    Your Club 7 membership details.
                  </p>
                </div>
              </div>

              <MembershipOverview
                profile={currentProfile}
              />
            </section>

            {/* ACCOUNT SECURITY */}

            <section
              id="account-security"
              className="account-panel"
            >
              <div className="account-panel-heading">
                <AccountIcon name="shield" />

                <div>
                  <h2>Account Security</h2>

                  <p>
                    Manage the security of your account.
                  </p>
                </div>
              </div>

              <div className="account-security-row">
                <div>
                  <h3>Email Verification</h3>

                  <p>{currentProfile.email}</p>
                </div>

                <span
                  className={
                    currentProfile.isVerified
                      ? "account-verified"
                      : "account-unverified"
                  }
                >
                  <AccountIcon
                    name={
                      currentProfile.isVerified
                        ? "verified"
                        : "error"
                    }
                  />

                  {currentProfile.isVerified
                    ? "VERIFIED"
                    : "NOT VERIFIED"}
                </span>
              </div>

              <ChangePassword
                key={`password-${currentProfile.id}`}
                sessionToken={token}
                onPasswordChanged={(
                  changedToken,
                  confirmed = true
                ) => {
                  if (getToken() !== changedToken) {
                    return;
                  }

                  logout();

                  navigate("/login", {
                    replace: true,

                    state: confirmed
                      ? {
                          message:
                            "Password changed successfully. Please sign in again.",
                        }
                      : undefined,
                  });
                }}
              />
            </section>

            {/* BOTTOM ACTIONS */}

            <div className="account-bottom-actions">
              <Link
                to="/home"
                className="account-outline-button"
              >
                <AccountIcon name="arrow_back" />
                BACK TO STORE
              </Link>

              <button
                type="button"
                className="account-logout-button"
                onClick={handleLogout}
              >
                <AccountIcon name="logout" />
                SIGN OUT
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}