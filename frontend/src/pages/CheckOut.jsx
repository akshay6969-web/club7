import React, {
  useState,
  useRef,
  useEffect,
} from "react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import { useCart } from "../Context/CartContext.jsx";
import { useAuth } from "../Context/AuthContext.jsx";

import { getToken } from "../auth/session.js";
import { apiRequest } from "../auth/api.js";

import "../style/CheckOut.css";

const API = "http://localhost:5000";

// ========================================
// HELPER FUNCTIONS
// ========================================

function money(value) {
  return Number(value).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
}

function imageUrl(image) {
  if (!image) return "";

  if (/^https?:\/\//i.test(image)) {
    return image;
  }

  return `${API}/${image.replace(/^\/+/, "")}`;
}

function addressToForm(address) {
  return {
    name: address.name || "",
    phone: address.phone || "",
    address: address.address || "",
    landmark: address.landmark || "",
    city: address.city || "",
    state: address.state || "",
    pincode: address.pincode || "",
    country: "India",
  };
}

// ========================================
// CHECKOUT COMPONENT
// ========================================

export default function Checkout() {
  const { user, isAuthenticated } = useAuth();

  return (
    <CheckoutContent
      key={user?.id || "guest"}
      user={user}
      isAuthenticated={isAuthenticated}
    />
  );
}

function CheckoutContent({
  user,
  isAuthenticated,
}) {
  const navigate = useNavigate();

  const {
    cartItems,
    cartCount,
    cartTotal,
    clearCart,
  } = useCart();

  // ========================================
  // ORDER STATES
  // ========================================

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [placedOrder, setPlacedOrder] = useState(null);

  const [uncertainOrder, setUncertainOrder] =
    useState(false);

  const submitting = useRef(false);

  // ========================================
  // SAVED ADDRESS STATES
  // ========================================

  const [savedAddresses, setSavedAddresses] =
    useState([]);

  const [selectedAddressId, setSelectedAddressId] =
    useState("");

  const [addressLoading, setAddressLoading] =
    useState(true);

  const [addressError, setAddressError] =
    useState("");

  const [addressRefresh, setAddressRefresh] =
    useState(0);

  const manuallyEdited = useRef(false);

  const userId = user?.id;
  const sessionToken = getToken();

  // ========================================
  // SHIPPING FORM
  // ========================================

  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: "",
    address: "",
    landmark: "",
    city: "",
    state: "",
    pincode: "",
    country: "India",
    paymentMethod: "cod",
  });

  // ========================================
  // FETCH SAVED ADDRESSES
  // ========================================

  useEffect(() => {
    let active = true;

    const controller = new AbortController();

    setSavedAddresses([]);
    setSelectedAddressId("");
    setAddressError("");

    if (
      !isAuthenticated ||
      !userId ||
      !sessionToken
    ) {
      setAddressLoading(false);

      return () => {
        active = false;
        controller.abort();
      };
    }

    async function loadAddresses() {
      setAddressLoading(true);

      try {
        const data = await apiRequest("/profile", {
          method: "GET",

          headers: {
            Authorization: `Bearer ${sessionToken}`,
          },

          signal: controller.signal,
          cache: "no-store",
        });

        if (
          !active ||
          getToken() !== sessionToken
        ) {
          return;
        }

        if (
          !data.profile ||
          String(data.profile.id) !== String(userId) ||
          !Array.isArray(data.profile.addresses)
        ) {
          throw new Error(
            "Invalid saved address response."
          );
        }

        const addresses = data.profile.addresses.filter(
          (address) =>
            address &&
            typeof address._id === "string"
        );

        setSavedAddresses(addresses);

        const defaultAddress = addresses.find(
          (address) => address.isDefault
        );

        // Do not overwrite information that the
        // customer has already entered manually.

        if (!manuallyEdited.current) {
          if (defaultAddress) {
            setSelectedAddressId(defaultAddress._id);

            setForm((previous) => ({
              ...previous,
              ...addressToForm(defaultAddress),
              email:
                data.profile.email ||
                previous.email,
            }));
          } else {
            setForm((previous) => ({
              ...previous,
              name:
                data.profile.name ||
                previous.name,
              email:
                data.profile.email ||
                previous.email,
              phone:
                data.profile.phone ||
                previous.phone,
            }));
          }
        }
      } catch (err) {
        if (
          !active ||
          err.name === "AbortError" ||
          getToken() !== sessionToken
        ) {
          return;
        }

        setAddressError(
          err.message ||
          "Unable to load your saved addresses."
        );
      } finally {
        if (
          active &&
          getToken() === sessionToken
        ) {
          setAddressLoading(false);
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
    sessionToken,
    addressRefresh,
  ]);

  // ========================================
  // SELECT SAVED ADDRESS
  // ========================================

  function handleSelectAddress(address) {
    if (loading || submitting.current) return;

    manuallyEdited.current = true;

    setSelectedAddressId(address._id);

    setForm((previous) => ({
      ...previous,
      ...addressToForm(address),
    }));

    setError("");
  }

  // ========================================
  // USE MANUAL DELIVERY ADDRESS
  // ========================================

  function handleManualAddress() {
    if (loading || submitting.current) return;

    manuallyEdited.current = true;

    setSelectedAddressId("");

    setForm((previous) => ({
      ...previous,
      name: user?.name || previous.name,
      phone: "",
      address: "",
      landmark: "",
      city: "",
      state: "",
      pincode: "",
      country: "India",
    }));

    setError("");
  }

  // ========================================
  // FORM CHANGE
  // ========================================

  function handleChange(event) {
    const { name, value } = event.target;

    if (name !== "paymentMethod") {
      manuallyEdited.current = true;
    }

    const addressFields = [
      "name",
      "phone",
      "address",
      "landmark",
      "city",
      "state",
      "pincode",
    ];

    // If a saved address is edited manually,
    // treat the revised details as a custom address.

    if (addressFields.includes(name)) {
      setSelectedAddressId("");
    }

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  }

  // ========================================
  // SHIPPING CALCULATION
  // ========================================

  const shipping =
    cartTotal > 7999 || cartCount === 0
      ? 0
      : 99;

  const grandTotal = cartTotal + shipping;

  // ========================================
  // PLACE ORDER
  // ========================================

  async function handlePlaceOrder(event) {
    event.preventDefault();

    if (
      submitting.current ||
      uncertainOrder
    ) {
      return;
    }

    setError("");

    const token = getToken();

    // AUTHENTICATION CHECK

    if (!isAuthenticated || !token) {
      navigate("/login", {
        replace: true,
      });

      return;
    }

    // EMPTY CART CHECK

    if (cartItems.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    // CUSTOMER DETAILS VALIDATION

    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.address.trim() ||
      !form.city.trim() ||
      !form.state.trim()
    ) {
      setError(
        "Please complete all required contact and delivery details."
      );

      return;
    }

    // PHONE VALIDATION

    if (
      !/^[6-9][0-9]{9}$/.test(
        form.phone.trim()
      )
    ) {
      setError(
        "Please enter a valid 10-digit Indian mobile number."
      );

      return;
    }

    // PIN CODE VALIDATION

    if (
      !/^[1-9][0-9]{5}$/.test(
        form.pincode.trim()
      )
    ) {
      setError(
        "Please enter a valid 6-digit PIN code."
      );

      return;
    }

    submitting.current = true;
    setLoading(true);

    try {
      const orderData = {
        items: cartItems.map((item) => ({
          productId: item.productId,
          size: item.size,
          quantity: item.quantity,
        })),

        shippingAddress: {
          name: form.name.trim(),

          email: form.email
            .trim()
            .toLowerCase(),

          phone: form.phone.trim(),
          address: form.address.trim(),
          landmark: form.landmark.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.pincode.trim(),
          country: "India",
        },

        paymentMethod: form.paymentMethod,
      };

      const data = await apiRequest(
        "/orders",
        {
          method: "POST",

          headers: {
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify(orderData),
        }
      );

      // Ignore a response belonging to an old session.

      if (getToken() !== token) {
        return;
      }

      if (
        !data.order ||
        !data.order.orderNumber
      ) {
        const confirmationError = new Error(
          "Unable to confirm your order."
        );

        confirmationError.status = 0;

        throw confirmationError;
      }

      setPlacedOrder(data.order);

      // Clear the cart only after confirmed success.

      clearCart();
    } catch (err) {
      if (getToken() !== token) {
        return;
      }

      if (
        err.status === 0 ||
        !err.status ||
        err.status >= 500
      ) {
        setUncertainOrder(true);

        setError(
          "Your order could not be confirmed. Please check My Orders before attempting to place another order."
        );
      } else {
        setError(
          err.message ||
          "Unable to place order. Please try again."
        );
      }
    } finally {
      setLoading(false);
      submitting.current = false;
    }
  }

  // ========================================
  // ORDER CONFIRMATION SCREEN
  // ========================================

  if (placedOrder) {
    return (
      <div className="checkout-page">
        <div className="checkout-empty">

          <span
            style={{
              fontSize: "60px",
              color: "#d4af37",
            }}
            aria-hidden="true"
          >
            ✓
          </span>

          <span className="checkout-eyebrow">
            CLUB 7 / ORDER CONFIRMED
          </span>

          <h1>
            ORDER PLACED SUCCESSFULLY.
          </h1>

          <p>
            Thank you for shopping with Club 7.
          </p>

          <p>Order Number</p>

          <h3 style={{ color: "#d4af37" }}>
            {placedOrder.orderNumber}
          </h3>

          <p>Total Amount</p>

          <h2 style={{ color: "#d4af37" }}>
            {money(placedOrder.totalAmount)}
          </h2>

          <p>
            Payment Method: Cash on Delivery
          </p>

          <p>
            Order Status:{" "}
            {placedOrder.orderStatus}
          </p>

          <div className="checkout-success-actions">

            {placedOrder._id && (
              <button
                type="button"
                className="checkout-gold-button"
                onClick={() =>
                  navigate(
                    `/orders/${encodeURIComponent(
                      placedOrder._id
                    )}#tracking`,
                    {
                      replace: true,
                    }
                  )
                }
              >
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  local_shipping
                </span>

                TRACK YOUR ORDER
              </button>
            )}

            <button
              type="button"
              className="checkout-outline-button"
              onClick={() =>
                navigate("/my-orders", {
                  replace: true,
                })
              }
            >
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                receipt_long
              </span>

              VIEW MY ORDERS
            </button>

            <button
              type="button"
              className="checkout-continue-button"
              onClick={() =>
                navigate("/collections", {
                  replace: true,
                })
              }
            >
              CONTINUE SHOPPING →
            </button>

          </div>
        </div>
      </div>
    );
  }

  // ========================================
  // EMPTY CART SCREEN
  // ========================================

  if (cartItems.length === 0) {
    return (
      <div className="checkout-page">
        <div className="checkout-empty">

          <span className="checkout-eyebrow">
            CLUB 7 / CHECKOUT
          </span>

          <h1>YOUR VAULT IS EMPTY.</h1>

          <p>
            Add your favourite jerseys before checkout.
          </p>

          <button
            type="button"
            className="checkout-gold-button"
            onClick={() => navigate("/home")}
          >
            EXPLORE JERSEYS →
          </button>

        </div>
      </div>
    );
  }

  // ========================================
  // MAIN CHECKOUT PAGE
  // ========================================

  return (
    <div className="checkout-page">

      {/* PAGE HEADING */}

      <section className="checkout-header">

        <div>
          <span className="checkout-eyebrow">
            CLUB 7 / SECURE CHECKOUT
          </span>

          <h1>
            COMPLETE YOUR <em>ORDER.</em>
          </h1>

          <p>
            One step closer to wearing your passion.
          </p>
        </div>

        <button
          type="button"
          className="checkout-back"
          onClick={() => navigate("/cart")}
          disabled={loading}
        >
          ← BACK TO VAULT
        </button>

      </section>

      {/* CHECKOUT PROGRESS */}

      <div className="checkout-progress">

        <span className="completed">
          01 / SHOPPING CART
        </span>

        <span
          className="active"
          aria-current="step"
        >
          02 / CHECKOUT
        </span>

        <span>
          03 / ORDER CONFIRMATION
        </span>

      </div>

      {/* CHECKOUT FORM */}

      <form
        className="checkout-layout"
        onSubmit={handlePlaceOrder}
        aria-busy={loading}
      >

        <div className="checkout-details">

          {/* ========================================
              SAVED DELIVERY ADDRESSES
          ======================================== */}

          <section className="checkout-panel checkout-saved-addresses">

            <span className="checkout-eyebrow">
              YOUR SAVED LOCATIONS
            </span>

            <div className="checkout-address-heading">
              <div>

                <h2>CHOOSE DELIVERY ADDRESS</h2>

                <p>
                  Select a saved address or enter a new one.
                </p>

              </div>

              {!loading && (
                <Link
                  to="/account#saved-addresses"
                  className="checkout-manage-addresses"
                >
                  MANAGE ADDRESSES ↗
                </Link>
              )}
            </div>

            {/* ADDRESS LOADING */}

            {addressLoading && (
              <p
                className="checkout-address-notice"
                role="status"
              >
                Loading your saved addresses...
              </p>
            )}

            {/* ADDRESS ERROR */}

            {addressError && (
              <div
                className="checkout-address-error"
                role="alert"
              >
                <p>{addressError}</p>

                <p>
                  You can still enter your delivery address
                  manually.
                </p>

                <button
                  type="button"
                  className="checkout-address-retry"
                  disabled={loading}
                  onClick={() =>
                    setAddressRefresh(
                      (previous) => previous + 1
                    )
                  }
                >
                  TRY AGAIN
                </button>
              </div>
            )}

            {/* SAVED ADDRESS CARDS */}

            {!addressLoading &&
              savedAddresses.length > 0 && (

                <div className="checkout-address-grid">

                  {savedAddresses.map((address) => (

                    <label
                      key={address._id}
                      className={`checkout-address-card ${
                        selectedAddressId === address._id
                          ? "checkout-address-selected"
                          : ""
                      }`}
                    >

                      <input
                        type="radio"
                        name="savedDeliveryAddress"
                        value={address._id}
                        checked={
                          selectedAddressId === address._id
                        }
                        onChange={() =>
                          handleSelectAddress(address)
                        }
                        disabled={loading}
                      />

                      <div className="checkout-address-content">

                        <div className="checkout-address-top">

                          <strong>
                            {address.label || "ADDRESS"}
                          </strong>

                          {address.isDefault && (
                            <span className="checkout-default-address">
                              DEFAULT
                            </span>
                          )}

                        </div>

                        <h3>{address.name}</h3>

                        <p>{address.address}</p>

                        {address.landmark && (
                          <p>{address.landmark}</p>
                        )}

                        <p>
                          {address.city}, {address.state}
                        </p>

                        <p>
                          {address.pincode}, India
                        </p>

                        <p>{address.phone}</p>

                      </div>

                    </label>

                  ))}

                </div>

              )}

            {/* NO SAVED ADDRESSES */}

            {!addressLoading &&
              !addressError &&
              savedAddresses.length === 0 && (

                <div className="checkout-no-address">

                  <span
                    className="material-symbols-outlined"
                    aria-hidden="true"
                  >
                    location_on
                  </span>

                  <h3>NO SAVED ADDRESSES</h3>

                  <p>
                    Enter your delivery information below
                    to continue.
                  </p>

                </div>

              )}

            {/* MANUAL ADDRESS OPTION */}

            <button
              type="button"
              className="checkout-new-address"
              onClick={handleManualAddress}
              disabled={loading}
            >
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                add_location_alt
              </span>

              USE A DIFFERENT ADDRESS
            </button>

            {selectedAddressId && (
              <p
                className="checkout-address-success"
                role="status"
              >
                ✓ Saved address applied to your delivery details.
              </p>
            )}

          </section>

          {/* ========================================
              CONTACT INFORMATION
          ======================================== */}

          <section className="checkout-panel">

            <span className="checkout-eyebrow">
              01 / YOUR DETAILS
            </span>

            <h2>CONTACT INFORMATION</h2>

            <div className="checkout-fields">

              <label>
                FULL NAME

                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  disabled={loading}
                  required
                />
              </label>

              <label>
                EMAIL ADDRESS

                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Enter your email"
                  autoComplete="email"
                  disabled={loading}
                  required
                />
              </label>

              <label>
                MOBILE NUMBER

                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="10-digit mobile number"
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  autoComplete="tel"
                  disabled={loading}
                  required
                />
              </label>

            </div>

          </section>

          {/* ========================================
              SHIPPING ADDRESS
          ======================================== */}

          <section className="checkout-panel">

            <span className="checkout-eyebrow">
              02 / DELIVERY DETAILS
            </span>

            <h2>SHIPPING ADDRESS</h2>

            <div className="checkout-fields">

              <label>
                HOUSE / FLAT / STREET ADDRESS

                <textarea
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="Enter your complete delivery address"
                  rows={3}
                  autoComplete="street-address"
                  disabled={loading}
                  required
                />
              </label>

              <label>
                LANDMARK (OPTIONAL)

                <input
                  type="text"
                  name="landmark"
                  value={form.landmark}
                  onChange={handleChange}
                  placeholder="Nearby landmark"
                  disabled={loading}
                />
              </label>

              <div className="checkout-two-fields">

                <label>
                  CITY

                  <input
                    type="text"
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="Enter city"
                    autoComplete="address-level2"
                    disabled={loading}
                    required
                  />
                </label>

                <label>
                  STATE

                  <input
                    type="text"
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    placeholder="Enter state"
                    autoComplete="address-level1"
                    disabled={loading}
                    required
                  />
                </label>

              </div>

              <div className="checkout-two-fields">

                <label>
                  PIN CODE

                  <input
                    type="text"
                    name="pincode"
                    value={form.pincode}
                    onChange={handleChange}
                    placeholder="6-digit PIN code"
                    inputMode="numeric"
                    pattern="[1-9][0-9]{5}"
                    maxLength={6}
                    autoComplete="postal-code"
                    disabled={loading}
                    required
                  />
                </label>

                <label>
                  COUNTRY

                  <input
                    type="text"
                    name="country"
                    value={form.country}
                    readOnly
                  />
                </label>

              </div>

            </div>

          </section>

          {/* ========================================
              PAYMENT METHOD
          ======================================== */}

          <section className="checkout-panel">

            <span className="checkout-eyebrow">
              03 / PAYMENT DETAILS
            </span>

            <h2>PAYMENT METHOD</h2>

            {/* CASH ON DELIVERY */}

            <label className="checkout-payment selected">

              <input
                type="radio"
                name="paymentMethod"
                value="cod"
                checked={form.paymentMethod === "cod"}
                onChange={handleChange}
                disabled={loading}
              />

              <div>
                <strong>Cash on Delivery</strong>

                <p>
                  Pay when your jersey arrives.
                </p>
              </div>

              <span>COD</span>

            </label>

            {/* ONLINE PAYMENT - COMING SOON */}

            <label className="checkout-payment unavailable">

              <input
                type="radio"
                name="paymentMethod"
                value="online"
                disabled
              />

              <div>
                <strong>Online Payment</strong>

                <p>
                  UPI, credit cards and debit cards.
                </p>
              </div>

              <span>COMING SOON</span>

            </label>

          </section>

        </div>

        {/* ========================================
            ORDER SUMMARY
        ======================================== */}

        <aside className="checkout-summary">

          <span className="checkout-eyebrow">
            YOUR PURCHASE
          </span>

          <h2>ORDER SUMMARY</h2>

          <p className="checkout-item-count">
            {cartCount}{" "}
            {cartCount === 1 ? "item" : "items"}{" "}
            in your order
          </p>

          {/* CART PRODUCTS */}

          <div className="checkout-products">

            {cartItems.map((item) => (

              <div
                className="checkout-product"
                key={`${item.productId}-${item.size}`}
              >

                <img
                  src={imageUrl(item.image)}
                  alt={item.name}
                />

                <div className="checkout-product-info">

                  <small>{item.team}</small>

                  <h3>{item.name}</h3>

                  <p>
                    Size: {item.size} · Qty: {item.quantity}
                  </p>

                  <strong>
                    {money(item.price * item.quantity)}
                  </strong>

                </div>

              </div>

            ))}

          </div>

          {/* PRICE DETAILS */}

          <div className="checkout-price-details">

            <div className="checkout-price-row">
              <span>Subtotal</span>

              <strong>
                {money(cartTotal)}
              </strong>
            </div>

            <div className="checkout-price-row">
              <span>Shipping</span>

              <strong>
                {shipping === 0
                  ? "FREE"
                  : money(shipping)}
              </strong>
            </div>

            <div className="checkout-price-row">
              <span>Total items</span>

              <strong>{cartCount}</strong>
            </div>

          </div>

          {/* GRAND TOTAL */}

          <div className="checkout-grand-total">

            <span>TOTAL AMOUNT</span>

            <strong>
              {money(grandTotal)}
            </strong>

          </div>

          {shipping > 0 && (
            <p className="checkout-shipping-note">
              Free shipping on orders above ₹7,999.
            </p>
          )}

          {/* ERROR MESSAGE */}

          {error && (
            <p
              role="alert"
              className="checkout-order-error"
            >
              {error}
            </p>
          )}

          {/* PLACE ORDER */}

          <button
            className="checkout-gold-button"
            type="submit"
            disabled={
              loading ||
              uncertainOrder
            }
          >
            {loading
              ? "PLACING ORDER..."
              : "PLACE ORDER →"}
          </button>

          {uncertainOrder && (
            <Link
              to="/my-orders"
              className="checkout-check-orders"
            >
              CHECK MY ORDERS →
            </Link>
          )}

          <p className="checkout-secure-note">
            🔒 Secure order processing
          </p>

        </aside>

      </form>

      {/* Global Header and Footer are
          rendered by CustomerLayout.jsx. */}

    </div>
  );
}