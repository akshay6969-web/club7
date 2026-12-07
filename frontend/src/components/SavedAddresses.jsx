
import React, {
  useEffect,
  useState,
  useRef,
} from "react";

import { useAuth } from "../Context/AuthContext.jsx";

import { apiRequest } from "../auth/api.js";

import { getToken } from "../auth/session.js";

// CSS will be connected in Step 69.6.3.

// ========================================
// ADDRESS CONFIGURATION
// ========================================

const MAX_ADDRESSES = 5;

const PHONE_REGEX = /^[6-9][0-9]{9}$/;

const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

const ADDRESS_LABELS = [
  {
    value: "Home",
    icon: "home",
  },
  {
    value: "Work",
    icon: "work",
  },
  {
    value: "Other",
    icon: "location_on",
  },
];

// ========================================
// ADDRESS ICON
// ========================================

function AddressIcon({ name }) {
  return (
    <span
      className="material-symbols-outlined saved-address-icon"
      aria-hidden="true"
    >
      {name}
    </span>
  );
}

// ========================================
// EMPTY ADDRESS FORM
// ========================================

function createEmptyForm(profile, firstAddress) {
  return {
    label: "Home",
    name: profile?.name || "",
    phone: profile?.phone || "",
    address: "",
    landmark: "",
    city: "",
    state: "",
    pincode: "",
    country: "India",
    isDefault: firstAddress,
  };
}

// ========================================
// VALIDATE ADDRESS RESPONSE
// ========================================

function isValidAddressList(addresses) {
  if (
    !Array.isArray(addresses) ||
    addresses.length > MAX_ADDRESSES
  ) {
    return false;
  }

  const ids = new Set();

  let defaultCount = 0;

  for (const address of addresses) {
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
      return false;
    }

    ids.add(address._id);

    if (address.isDefault) {
      defaultCount += 1;
    }
  }

  return addresses.length === 0
    ? defaultCount === 0
    : defaultCount === 1;
}

// ========================================
// VALIDATE ADDRESS FORM
// ========================================

function validateAddressForm(form) {
  if (
    !["Home", "Work", "Other"].includes(form.label)
  ) {
    return "Please select a valid address type.";
  }

  if (
    form.name.length < 2 ||
    form.name.length > 80
  ) {
    return "Full name must contain between 2 and 80 characters.";
  }

  if (!/\p{L}/u.test(form.name)) {
    return "Please enter a valid full name.";
  }

  if (!PHONE_REGEX.test(form.phone)) {
    return "Enter a valid 10-digit Indian mobile number.";
  }

  if (
    form.address.length < 5 ||
    form.address.length > 300
  ) {
    return "Delivery address must contain between 5 and 300 characters.";
  }

  if (form.landmark.length > 150) {
    return "Landmark cannot exceed 150 characters.";
  }

  if (
    !form.city ||
    form.city.length > 80
  ) {
    return "Enter a valid city name.";
  }

  if (
    !form.state ||
    form.state.length > 80
  ) {
    return "Enter a valid state name.";
  }

  if (!PINCODE_REGEX.test(form.pincode)) {
    return "Enter a valid 6-digit PIN code.";
  }

  if (form.country !== "India") {
    return "Delivery is currently available only in India.";
  }

  return "";
}

// ========================================
// ADDRESS FORM FIELD
// ========================================

function AddressField({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
  maxLength,
  minLength,
  autoComplete,
  inputMode,
  required = false,
  readOnly = false,
  disabled = false,
  multiline = false,
  fullWidth = false,
}) {
  const id = `saved-address-${name}`;

  return (
    <div
      className={
        `saved-address-field ${
          fullWidth
            ? "saved-address-field-full"
            : ""
        }`
      }
    >
      <label htmlFor={id}>
        {label}

        {required && (
          <span className="saved-address-required">
            {" "}*
          </span>
        )}
      </label>

      {multiline ? (
        <textarea
          id={id}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          maxLength={maxLength}
          minLength={minLength}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          rows={3}
        />
      ) : (
        <input
          id={id}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          maxLength={maxLength}
          minLength={minLength}
          autoComplete={autoComplete}
          inputMode={inputMode}
          required={required}
          readOnly={readOnly}
          disabled={disabled}
        />
      )}
    </div>
  );
}

// ========================================
// MAIN SAVED ADDRESSES COMPONENT
// ========================================

export default function SavedAddresses({
  profile,
  onAddressesUpdated,
}) {
  const {
    user,
    isAuthenticated,
  } = useAuth();

  const userId = user?.id;

  const token = getToken();

  // ========================================
  // ADDRESS STATES
  // ========================================

  const [addresses, setAddresses] =
    useState([]);

  const [ownerToken, setOwnerToken] =
    useState(null);

  const [ownerId, setOwnerId] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [loadError, setLoadError] =
    useState("");

  const [actionError, setActionError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [formMode, setFormMode] =
    useState(null);

  const [editingId, setEditingId] =
    useState(null);

  const [form, setForm] =
    useState(() => createEmptyForm(null, false));

  const [busyAction, setBusyAction] =
    useState("");

  const [deleteTarget, setDeleteTarget] =
    useState(null);

  const [needsRefresh, setNeedsRefresh] =
    useState(false);

  // ========================================
  // REFERENCES
  // ========================================

  const mountedRef = useRef(false);

  const mutationLock = useRef(false);

  const requestVersion = useRef(0);

  const formRef = useRef(null);

  // ========================================
  // COMPONENT LIFECYCLE
  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      requestVersion.current += 1;
    };
  }, []);

  // ========================================
  // CURRENT SESSION CHECK
  // ========================================

  function isCurrentSession(requestToken) {
    return (
      mountedRef.current &&
      Boolean(requestToken) &&
      getToken() === requestToken
    );
  }

  // ========================================
  // LOAD SAVED ADDRESSES
  // ========================================

  useEffect(() => {
    const version = ++requestVersion.current;

    setAddresses([]);
    setOwnerToken(null);
    setOwnerId(null);
    setLoadError("");
    setActionError("");
    setSuccess("");
    setFormMode(null);
    setEditingId(null);
    setDeleteTarget(null);
    setNeedsRefresh(false);
    setBusyAction("");

    if (
      !isAuthenticated ||
      !userId ||
      !token
    ) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    let active = true;

    function isCurrent() {
      return (
        active &&
        mountedRef.current &&
        requestVersion.current === version &&
        getToken() === token
      );
    }

    async function loadAddresses() {
      setLoading(true);

      try {
        const data = await apiRequest(
          "/profile/addresses",
          {
            method: "GET",

            headers: {
              Authorization: `Bearer ${token}`,
            },

            signal: controller.signal,

            cache: "no-store",
          }
        );

        if (!isValidAddressList(data.addresses)) {
          throw new Error(
            "Invalid saved address response."
          );
        }

        if (!isCurrent()) return;

        setAddresses(data.addresses);

        setOwnerToken(token);

        setOwnerId(userId);

      } catch (error) {
        if (
          error.name !== "AbortError" &&
          isCurrent()
        ) {
          setLoadError(
            error.message ||
              "Unable to load saved addresses."
          );
        }
      } finally {
        if (isCurrent()) {
          setLoading(false);
        }
      }
    }

    loadAddresses();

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
  // CURRENT CUSTOMER ADDRESSES
  // ========================================

  const ownsAddresses =
    isAuthenticated &&
    Boolean(token) &&
    ownerToken === token &&
    ownerId === userId;

  const currentAddresses = ownsAddresses
    ? addresses
    : [];

  const busy = Boolean(busyAction);

  const canManage =
    ownsAddresses &&
    !loading &&
    !loadError &&
    !busy &&
    !needsRefresh;

  const currentProfile =
    profile?.id === userId
      ? profile
      : null;

  // ========================================
  // FOCUS ADDRESS FORM
  // ========================================

  useEffect(() => {
    if (formMode && formRef.current) {
      formRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });

      formRef.current
        .querySelector('input[name="name"]')
        ?.focus({ preventScroll: true });
    }
  }, [formMode, editingId]);

  // ========================================
  // CLEAR MESSAGES
  // ========================================

  function clearMessages() {
    setActionError("");
    setSuccess("");
  }

  // ========================================
  // REFRESH SAVED ADDRESSES
  // ========================================

  function handleRefresh() {
    if (mutationLock.current) return;

    setRefreshKey((previous) => previous + 1);
  }

  // ========================================
  // OPEN ADD ADDRESS FORM
  // ========================================

  function handleAddAddress() {
    if (
      !canManage ||
      mutationLock.current ||
      formMode ||
      deleteTarget
    ) {
      return;
    }

    if (currentAddresses.length >= MAX_ADDRESSES) {
      setActionError(
        "You can save a maximum of 5 addresses."
      );

      return;
    }

    clearMessages();

    setEditingId(null);

    setDeleteTarget(null);

    setForm(
      createEmptyForm(
        currentProfile || user,
        currentAddresses.length === 0
      )
    );

    setFormMode("add");
  }

  // ========================================
  // OPEN EDIT ADDRESS FORM
  // ========================================

  function handleEditAddress(address) {
    if (
      !canManage ||
      mutationLock.current ||
      formMode ||
      deleteTarget
    ) {
      return;
    }

    clearMessages();

    setDeleteTarget(null);

    setEditingId(address._id);

    setForm({
      label: address.label,
      name: address.name,
      phone: address.phone,
      address: address.address,
      landmark: address.landmark || "",
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      country: "India",
      isDefault: address.isDefault,
    });

    setFormMode("edit");
  }

  // ========================================
  // CLOSE ADDRESS FORM
  // ========================================

  function closeForm() {
    setFormMode(null);

    setEditingId(null);

    setForm(createEmptyForm(null, false));
  }

  // ========================================
  // CANCEL ADDRESS FORM
  // ========================================

  function handleCancel() {
    if (mutationLock.current) return;

    closeForm();

    clearMessages();
  }

  // ========================================
  // HANDLE FORM INPUT
  // ========================================

  function handleChange(event) {
    if (mutationLock.current) return;

    const {
      name,
      value,
      checked,
      type,
    } = event.target;

    if (
      ![
        "label",
        "name",
        "phone",
        "address",
        "landmark",
        "city",
        "state",
        "pincode",
        "isDefault",
      ].includes(name)
    ) {
      return;
    }

    setForm((previous) => ({
      ...previous,

      [name]:
        type === "checkbox"
          ? checked
          : value,
    }));

    clearMessages();
  }

  // ========================================
  // ADDRESS API MUTATION HELPER
  // ========================================

  async function runAddressMutation({
    path,
    method,
    payload,
    action,
    successMessage,
  }) {
    if (
      !canManage ||
      mutationLock.current
    ) {
      return false;
    }

    const requestToken = token;

    const version = requestVersion.current;

    if (!isCurrentSession(requestToken)) {
      setActionError(
        "Your session has changed. Please sign in again."
      );

      return false;
    }

    function isCurrent() {
      return (
        isCurrentSession(requestToken) &&
        requestVersion.current === version
      );
    }

    mutationLock.current = true;

    setBusyAction(action);

    clearMessages();

    try {
      const options = {
        method,

        headers: {
          Authorization: `Bearer ${requestToken}`,
        },
      };

      if (payload !== undefined) {
        options.body = JSON.stringify(payload);
      }

      const data = await apiRequest(
        path,
        options
      );

      if (!isCurrent()) return false;

      if (!isValidAddressList(data.addresses)) {
        setNeedsRefresh(true);

        throw new Error(
          "The address update response could not be verified. Refresh your addresses before retrying."
        );
      }

      // UPDATE ADDRESS LIST

      setAddresses(data.addresses);

      setOwnerToken(requestToken);

      setOwnerId(userId);

      // SYNCHRONIZE PARENT ACCOUNT PAGE

      if (
        typeof onAddressesUpdated === "function"
      ) {
        try {
          onAddressesUpdated(
            data.addresses,
            requestToken
          );
        } catch {
          setSuccess(
            "Address saved. Refresh your account to synchronize all profile information."
          );

          return true;
        }
      }

      setSuccess(
        data.message || successMessage
      );

      return true;

    } catch (error) {
      if (!isCurrent()) return false;

      // NETWORK OR SERVER ERROR
      // The mutation may already have completed.

      if (
        error.status === 0 ||
        error.status >= 500
      ) {
        setNeedsRefresh(true);

        setActionError(
          "The request could not be confirmed. Your changes may have been saved. Refresh your addresses before retrying."
        );
      }

      // ADDRESS NO LONGER EXISTS

      else if (error.status === 404) {
        setNeedsRefresh(true);

        setActionError(
          "This address is no longer available. Refresh your addresses."
        );
      }

      // ADDRESS LIMIT OR CONFLICT

      else if (error.status === 409) {
        setNeedsRefresh(true);

        setActionError(
          error.message ||
            "Your address list has changed. Refresh your addresses."
        );
      }

      // RATE LIMIT ERROR

      else if (error.status === 429) {
        setActionError(
          error.message ||
            "Too many requests. Please wait before trying again."
        );
      }

      // OTHER VALIDATION ERRORS

      else {
        setActionError(
          error.message ||
            "Unable to update saved addresses."
        );
      }

      return false;

    } finally {
      mutationLock.current = false;

      if (isCurrent()) {
        setBusyAction("");
      }
    }
  }

  // ========================================
  // SAVE NEW OR UPDATED ADDRESS
  // ========================================

  async function handleSaveAddress(event) {
    event.preventDefault();

    if (
      !canManage ||
      mutationLock.current ||
      !formMode
    ) {
      return;
    }

    clearMessages();

    const payload = {
      label: form.label,
      name: form.name.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      landmark: form.landmark.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      pincode: form.pincode.trim(),
      country: "India",
      isDefault: Boolean(form.isDefault),
    };

    const validationError =
      validateAddressForm(payload);

    if (validationError) {
      setActionError(validationError);

      return;
    }

    const requestToken = token;

    const version = requestVersion.current;

    const isEditing = formMode === "edit";

    if (
      !isEditing &&
      currentAddresses.length >= MAX_ADDRESSES
    ) {
      setActionError(
        "You can save a maximum of 5 addresses."
      );

      return;
    }

    if (
      isEditing &&
      !currentAddresses.some(
        (address) => address._id === editingId
      )
    ) {
      setActionError(
        "Delivery address not found. Refresh your addresses."
      );

      setNeedsRefresh(true);

      return;
    }

    const path = isEditing
      ? `/profile/addresses/${encodeURIComponent(editingId)}`
      : "/profile/addresses";

    const saved = await runAddressMutation({
      path,

      method: isEditing ? "PUT" : "POST",

      payload,

      action: "save",

      successMessage: isEditing
        ? "Delivery address updated successfully."
        : "Delivery address added successfully.",
    });

    if (
      saved &&
      isCurrentSession(requestToken) &&
      requestVersion.current === version
    ) {
      closeForm();
    }
  }

  // ========================================
  // OPEN DELETE CONFIRMATION
  // ========================================

  function handleDeleteRequest(address) {
    if (
      !canManage ||
      mutationLock.current ||
      formMode ||
      deleteTarget
    ) {
      return;
    }

    clearMessages();

    setDeleteTarget(address);
  }

  // ========================================
  // CANCEL DELETE
  // ========================================

  function handleCancelDelete() {
    if (mutationLock.current) return;

    setDeleteTarget(null);

    clearMessages();
  }

  // ========================================
  // CONFIRM DELETE ADDRESS
  // ========================================

  async function handleConfirmDelete() {
    if (
      !deleteTarget ||
      !canManage ||
      mutationLock.current
    ) {
      return;
    }

    const addressId = deleteTarget._id;

    const requestToken = token;

    const version = requestVersion.current;

    const deleted = await runAddressMutation({
      path:
        `/profile/addresses/${encodeURIComponent(addressId)}`,

      method: "DELETE",

      action: `delete-${addressId}`,

      successMessage:
        "Delivery address deleted successfully.",
    });

    if (
      deleted &&
      isCurrentSession(requestToken) &&
      requestVersion.current === version
    ) {
      setDeleteTarget(null);
    }
  }

  // ========================================
  // SET DEFAULT ADDRESS
  // ========================================

  async function handleSetDefault(address) {
    if (
      !canManage ||
      mutationLock.current ||
      formMode ||
      deleteTarget ||
      address.isDefault
    ) {
      return;
    }

    await runAddressMutation({
      path:
        `/profile/addresses/${encodeURIComponent(address._id)}/default`,

      method: "PATCH",

      action: `default-${address._id}`,

      successMessage:
        "Default delivery address updated.",
    });
  }

  // ========================================
  // DEFAULT ADDRESS INFORMATION
  // ========================================

  const defaultAddress =
    currentAddresses.find(
      (address) => address.isDefault
    );

  const defaultLocked =
    (
      formMode === "add" &&
      currentAddresses.length === 0
    ) ||
    (
      formMode === "edit" &&
      currentAddresses.some(
        (address) =>
          address._id === editingId &&
          address.isDefault
      )
    );

  // ========================================
  // ADDRESS MANAGEMENT UI
  // ========================================

  return (
    <section
      id="saved-addresses"
      className="account-panel saved-addresses"
      aria-busy={loading || busy}
    >

      {/* SECTION HEADER */}

      <div className="saved-address-heading">

        <div className="saved-address-heading-icon">
          <AddressIcon name="location_on" />
        </div>

        <div className="saved-address-heading-text">

          <h2>Saved Addresses</h2>

          <p>
            {ownsAddresses
              ? `${currentAddresses.length} of ${MAX_ADDRESSES} delivery addresses saved.`
              : "Manage your delivery locations."}
          </p>

        </div>

        {!formMode && !deleteTarget && (
          <button
            type="button"
            className="saved-address-add-button"
            onClick={handleAddAddress}
            disabled={
              !canManage ||
              currentAddresses.length >= MAX_ADDRESSES
            }
          >
            <AddressIcon name="add" />

            ADD ADDRESS
          </button>
        )}

      </div>

      {/* LOADING STATE */}

      {loading && (
        <div
          className="saved-address-loading"
          role="status"
        >
          <span
            className="saved-address-spinner"
            aria-hidden="true"
          />

          <p>Loading your saved addresses...</p>
        </div>
      )}

      {/* LOAD ERROR */}

      {!loading && loadError && (
        <div
          className="saved-address-error"
          role="alert"
        >
          <AddressIcon name="error" />

          <div>
            <p>{loadError}</p>

            <button
              type="button"
              className="saved-address-retry-button"
              onClick={handleRefresh}
            >
              TRY AGAIN
            </button>
          </div>
        </div>
      )}

      {/* SUCCESS MESSAGE */}

      {ownsAddresses && success && (
        <div
          className="saved-address-success"
          role="status"
        >
          <AddressIcon name="check_circle" />

          <span>{success}</span>
        </div>
      )}

      {/* ACTION ERROR */}

      {ownsAddresses && actionError && (
        <div
          className="saved-address-error"
          role="alert"
        >
          <AddressIcon name="error" />

          <div>

            <p>{actionError}</p>

            {needsRefresh && (
              <button
                type="button"
                className="saved-address-retry-button"
                onClick={handleRefresh}
                disabled={busy}
              >
                REFRESH ADDRESSES
              </button>
            )}

          </div>
        </div>
      )}

      {/* ADDRESS LIMIT */}

      {ownsAddresses &&
        currentAddresses.length >= MAX_ADDRESSES && (
          <div className="saved-address-limit">
            <AddressIcon name="info" />

            <p>
              You have reached the maximum of 5
              saved addresses. Delete an existing
              address to add another.
            </p>
          </div>
        )}

      {/* ADD OR EDIT ADDRESS FORM */}

      {ownsAddresses && formMode && (
        <form
          ref={formRef}
          className="saved-address-form"
          onSubmit={handleSaveAddress}
          aria-busy={busy}
          noValidate
        >

          <div className="saved-address-form-heading">

            <AddressIcon
              name={
                formMode === "edit"
                  ? "edit_location"
                  : "add_location"
              }
            />

            <div>

              <h3>
                {formMode === "edit"
                  ? "EDIT DELIVERY ADDRESS"
                  : "ADD DELIVERY ADDRESS"}
              </h3>

              <p>
                Enter your delivery information below.
              </p>

            </div>

          </div>

          {/* ADDRESS TYPE */}

          <fieldset
            className="saved-address-type-fieldset"
            disabled={busy || needsRefresh}
          >

            <legend>ADDRESS TYPE</legend>

            <div className="saved-address-type-grid">

              {ADDRESS_LABELS.map((item) => (
                <label
                  key={item.value}
                  className={
                    `saved-address-type ${
                      form.label === item.value
                        ? "saved-address-type-active"
                        : ""
                    }`
                  }
                >

                  <input
                    type="radio"
                    name="label"
                    value={item.value}
                    checked={
                      form.label === item.value
                    }
                    onChange={handleChange}
                  />

                  <AddressIcon name={item.icon} />

                  <span>{item.value}</span>

                </label>
              ))}

            </div>

          </fieldset>

          {/* ADDRESS INPUT FIELDS */}

          <div className="saved-address-form-grid">

            <AddressField
              label="FULL NAME"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter recipient name"
              minLength={2}
              maxLength={80}
              autoComplete="name"
              required
              disabled={busy || needsRefresh}
            />

            <AddressField
              label="MOBILE NUMBER"
              name="phone"
              type="tel"
              value={form.phone}
              onChange={handleChange}
              placeholder="Enter 10-digit mobile number"
              maxLength={10}
              inputMode="numeric"
              autoComplete="tel-national"
              required
              disabled={busy || needsRefresh}
            />

            <AddressField
              label="DELIVERY ADDRESS"
              name="address"
              value={form.address}
              onChange={handleChange}
              placeholder="House number, building, street and area"
              minLength={5}
              maxLength={300}
              autoComplete="street-address"
              required
              multiline
              fullWidth
              disabled={busy || needsRefresh}
            />

            <AddressField
              label="LANDMARK (OPTIONAL)"
              name="landmark"
              value={form.landmark}
              onChange={handleChange}
              placeholder="Nearby landmark"
              maxLength={150}
              fullWidth
              disabled={busy || needsRefresh}
            />

            <AddressField
              label="CITY"
              name="city"
              value={form.city}
              onChange={handleChange}
              placeholder="Enter city"
              maxLength={80}
              autoComplete="address-level2"
              required
              disabled={busy || needsRefresh}
            />

            <AddressField
              label="STATE"
              name="state"
              value={form.state}
              onChange={handleChange}
              placeholder="Enter state"
              maxLength={80}
              autoComplete="address-level1"
              required
              disabled={busy || needsRefresh}
            />

            <AddressField
              label="PIN CODE"
              name="pincode"
              value={form.pincode}
              onChange={handleChange}
              placeholder="Enter 6-digit PIN code"
              maxLength={6}
              inputMode="numeric"
              autoComplete="postal-code"
              required
              disabled={busy || needsRefresh}
            />

            <AddressField
              label="COUNTRY"
              name="country"
              value="India"
              autoComplete="country-name"
              readOnly
              required
            />

          </div>

          {/* DEFAULT ADDRESS CHECKBOX */}

          <label className="saved-address-default-option">

            <input
              type="checkbox"
              name="isDefault"
              checked={
                defaultLocked || form.isDefault
              }
              onChange={handleChange}
              disabled={
                busy ||
                needsRefresh ||
                defaultLocked
              }
            />

            <div>

              <span>
                Set as default delivery address
              </span>

              <small>
                {defaultLocked
                  ? "This address is your default delivery location."
                  : "Use this address automatically during checkout."}
              </small>

            </div>

          </label>

          {/* FORM ACTIONS */}

          <div className="saved-address-form-actions">

            <button
              type="button"
              className="saved-address-cancel-button"
              onClick={handleCancel}
              disabled={busy}
            >
              CANCEL
            </button>

            <button
              type="submit"
              className="saved-address-save-button"
              disabled={busy || needsRefresh}
            >
              {busyAction === "save" ? (
                <>
                  <span
                    className="saved-address-spinner"
                    aria-hidden="true"
                  />

                  SAVING ADDRESS...
                </>
              ) : (
                <>
                  <AddressIcon name="save" />

                  {formMode === "edit"
                    ? "UPDATE ADDRESS"
                    : "SAVE ADDRESS"}
                </>
              )}
            </button>

          </div>

        </form>
      )}

      {/* DELETE CONFIRMATION */}

      {ownsAddresses && deleteTarget && (
        <div
          className="saved-address-delete-confirmation"
          role="group"
          aria-label="Confirm address deletion"
        >

          <AddressIcon name="warning" />

          <div className="saved-address-delete-content">

            <h3>Delete delivery address?</h3>

            <p>
              Are you sure you want to remove your{" "}
              {deleteTarget.label.toLowerCase()} address?
            </p>

            <p>
              {deleteTarget.address}
            </p>

            {deleteTarget.isDefault &&
              currentAddresses.length > 1 && (
                <small>
                  Another saved address will automatically
                  become your default delivery address.
                </small>
              )}

            <div className="saved-address-delete-actions">

              <button
                type="button"
                className="saved-address-cancel-button"
                onClick={handleCancelDelete}
                disabled={busy}
              >
                CANCEL
              </button>

              <button
                type="button"
                className="saved-address-confirm-delete"
                onClick={handleConfirmDelete}
                disabled={busy || needsRefresh}
              >
                {busyAction ===
                  `delete-${deleteTarget._id}`
                  ? "DELETING..."
                  : "DELETE ADDRESS"}
              </button>

            </div>

          </div>

        </div>
      )}

      {/* EMPTY ADDRESS STATE */}

      {!loading &&
        !loadError &&
        ownsAddresses &&
        currentAddresses.length === 0 &&
        !formMode && (
          <div className="saved-address-empty">

            <div className="saved-address-empty-icon">
              <AddressIcon name="location_off" />
            </div>

            <h3>No saved addresses</h3>

            <p>
              Add your first delivery address for a
              faster and easier checkout experience.
            </p>

            <button
              type="button"
              className="saved-address-add-button"
              onClick={handleAddAddress}
              disabled={!canManage}
            >
              <AddressIcon name="add_location" />

              ADD YOUR FIRST ADDRESS
            </button>

          </div>
        )}

      {/* SAVED ADDRESS CARDS */}

      {!loading &&
        !loadError &&
        ownsAddresses &&
        currentAddresses.length > 0 && (
          <div className="saved-address-grid">

            {currentAddresses.map((address) => {
              const labelIcon =
                ADDRESS_LABELS.find(
                  (item) =>
                    item.value === address.label
                )?.icon || "location_on";

              return (
                <article
                  key={address._id}
                  className={
                    `saved-address-card ${
                      address.isDefault
                        ? "saved-address-card-default"
                        : ""
                    }`
                  }
                >

                  {/* ADDRESS CARD HEADER */}

                  <div className="saved-address-card-top">

                    <div className="saved-address-label">

                      <AddressIcon name={labelIcon} />

                      <span>
                        {address.label.toUpperCase()}
                      </span>

                    </div>

                    {address.isDefault && (
                      <span className="saved-address-default-badge">

                        <AddressIcon name="check_circle" />

                        DEFAULT

                      </span>
                    )}

                  </div>

                  {/* ADDRESS INFORMATION */}

                  <div className="saved-address-card-details">

                    <h3>{address.name}</h3>

                    <p>{address.address}</p>

                    {address.landmark && (
                      <p>{address.landmark}</p>
                    )}

                    <p>
                      {address.city}, {address.state}
                      {" - "}
                      {address.pincode}
                    </p>

                    <p>{address.country}</p>

                    <div className="saved-address-phone">

                      <AddressIcon name="call" />

                      <span>{address.phone}</span>

                    </div>

                  </div>

                  {/* ADDRESS CARD ACTIONS */}

                  <div className="saved-address-card-actions">

                    <button
                      type="button"
                      className="saved-address-edit-button"
                      onClick={() =>
                        handleEditAddress(address)
                      }
                      disabled={
                        !canManage ||
                        Boolean(formMode) ||
                        Boolean(deleteTarget)
                      }
                    >
                      <AddressIcon name="edit" />

                      EDIT
                    </button>

                    <button
                      type="button"
                      className="saved-address-delete-button"
                      onClick={() =>
                        handleDeleteRequest(address)
                      }
                      disabled={
                        !canManage ||
                        Boolean(formMode) ||
                        Boolean(deleteTarget)
                      }
                    >
                      <AddressIcon name="delete" />

                      DELETE
                    </button>

                    {!address.isDefault && (
                      <button
                        type="button"
                        className="saved-address-set-default"
                        onClick={() =>
                          handleSetDefault(address)
                        }
                        disabled={
                          !canManage ||
                          Boolean(formMode) ||
                          Boolean(deleteTarget)
                        }
                      >
                        <AddressIcon name="star" />

                        {busyAction ===
                          `default-${address._id}`
                          ? "UPDATING..."
                          : "SET AS DEFAULT"}
                      </button>
                    )}

                  </div>

                </article>
              );
            })}

          </div>
        )}

      {/* DEFAULT ADDRESS NOTE */}

      {ownsAddresses && defaultAddress && (
        <div className="saved-address-default-note">

          <AddressIcon name="local_shipping" />

          <p>
            Default delivery location:{" "}
            <strong>{defaultAddress.label}</strong>
          </p>

        </div>
      )}

      {/* SECURITY NOTE */}

      <div className="saved-address-security-note">

        <AddressIcon name="shield" />

        <p>
          Your saved delivery addresses are securely
          linked to your Club 7 account.
        </p>

      </div>

    </section>
  );
}
