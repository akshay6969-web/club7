
import React, {
  useState,
  useEffect,
  useCallback,
} from "react";

import {
  Link,
  useParams,
  useLocation,
} from "react-router-dom";

import { useAuth } from "../Context/AuthContext.jsx";
import { apiRequest } from "../auth/api.js";

import "../style/OrderDetails.css";

// ========================================
// CONFIGURATION
// ========================================

const API = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const STATUS_LABELS = {
  pending: "Order Placed",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const STATUS_MESSAGES = {
  pending:
    "Your order has been placed successfully and is awaiting confirmation.",
  confirmed:
    "Your order has been confirmed.",
  processing:
    "Your order is being prepared for shipment.",
  shipped:
    "Your order has been shipped.",
  delivered:
    "Your order has been successfully delivered.",
  cancelled:
    "This order has been cancelled.",
};

const PAYMENT_LABELS = {
  pending: "Payment Pending",
  paid: "Payment Completed",
  failed: "Payment Failed",
  refunded: "Payment Refunded",
};

// ========================================
// HELPER FUNCTIONS
// ========================================

function money(value) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "Not available";
  }

  return Number(value).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
}

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function imageUrl(image) {
  if (!image) return "";

  if (/^https?:\/\//i.test(image)) {
    return image;
  }

  return `${API}${image.startsWith("/") ? "" : "/"}${image}`;
}

function statusLabel(status) {
  return STATUS_LABELS[status] || "Unknown Status";
}

function paymentMethodLabel(method) {
  if (method === "cod") {
    return "Cash on Delivery";
  }

  if (method === "online") {
    return "Online Payment";
  }

  return "Not available";
}

// ========================================
// ORDER STATUS COMPONENT
// ========================================

function OrderStatus({ status }) {
  return (
    <span
      className={`od-status od-status-${
        status || "unknown"
      }`}
    >
      <span className="od-status-dot" />
      {statusLabel(status)}
    </span>
  );
}

// ========================================
// PURCHASED JERSEY COMPONENT
// ========================================

function OrderItem({ item }) {
  const [imageFailed, setImageFailed] =
    useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [item.image]);

  return (
    <article className="od-order-item">

      <div className="od-item-image">

        {item.image && !imageFailed ? (
          <img
            src={imageUrl(item.image)}
            alt={item.name}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="material-symbols-outlined">
            checkroom
          </span>
        )}

      </div>

      <div className="od-item-information">

        <span className="od-item-team">
          {item.team}
        </span>

        <h3>{item.name}</h3>

        <div className="od-item-meta">

          <span>
            Size: <strong>{item.size}</strong>
          </span>

          <span>
            Quantity: <strong>{item.quantity}</strong>
          </span>

        </div>

        <div className="od-item-price">
          {money(item.price)}
          <small> / jersey</small>
        </div>

      </div>

      <div className="od-item-total">

        <small>ITEM TOTAL</small>

        <strong>
          {money(item.price * item.quantity)}
        </strong>

      </div>

    </article>
  );
}

// ========================================
// ORDER TRACKING TIMELINE CONFIGURATION
// ========================================

const TRACKING_STEPS = [
  {
    status: "pending",
    label: "Order Placed",
    icon: "receipt_long",
    description: "Order received",
  },
  {
    status: "confirmed",
    label: "Confirmed",
    icon: "verified",
    description: "Order accepted",
  },
  {
    status: "processing",
    label: "Processing",
    icon: "inventory_2",
    description: "Preparing your jerseys",
  },
  {
    status: "shipped",
    label: "Shipped",
    icon: "local_shipping",
    description: "Dispatched for delivery",
  },
  {
    status: "delivered",
    label: "Delivered",
    icon: "task_alt",
    description: "Delivery completed",
  },
];

// ========================================
// ORDER TRACKING TIMELINE
// ========================================

function OrderTimeline({ order }) {
  const status = order.orderStatus;

  const currentIndex = TRACKING_STEPS.findIndex(
    (step) => step.status === status
  );

  if (status === "cancelled") {
    return (
      <div className="od-timeline-cancelled">

        <span
          className="material-symbols-outlined"
          aria-hidden="true"
        >
          cancel
        </span>

        <div>

          <h3>ORDER CANCELLED</h3>

          <p>
            This order has been cancelled and
            will not progress towards delivery.
          </p>

          {order.cancelledAt && (
            <small>
              Cancelled on{" "}
              {formatDate(order.cancelledAt)}
            </small>
          )}

        </div>

      </div>
    );
  }

  if (currentIndex === -1) {
    return (
      <div className="od-timeline-unavailable">

        <span
          className="material-symbols-outlined"
          aria-hidden="true"
        >
          info
        </span>

        <p>
          Tracking progress is currently unavailable.
        </p>

      </div>
    );
  }

  const progress =
    (currentIndex / (TRACKING_STEPS.length - 1)) *
    100;

  const isDelivered = status === "delivered";

  return (
    <div className="od-timeline-wrapper">

      <div className="od-timeline-heading">

        <div>

          <span className="od-small-label">
            FROM OUR VAULT TO YOUR DOORSTEP
          </span>

          <h3>YOUR ORDER JOURNEY</h3>

        </div>

        <span className="od-timeline-stage-count">
          STAGE {currentIndex + 1} OF{" "}
          {TRACKING_STEPS.length}
        </span>

      </div>

      <ol
        className="od-timeline"
        aria-label="Order delivery progress"
        style={{
          "--od-timeline-progress": `${progress}%`,
        }}
      >

        {TRACKING_STEPS.map((step, index) => {
          const isCompleted =
            index < currentIndex || isDelivered;

          const isCurrent =
            index === currentIndex && !isDelivered;

          const stepState = isCompleted
            ? "completed"
            : isCurrent
            ? "current"
            : "upcoming";

          let stepDate = null;

          if (
            step.status === "pending" &&
            order.createdAt
          ) {
            stepDate = formatDate(order.createdAt);
          }

          if (
            step.status === "delivered" &&
            isDelivered &&
            order.deliveredAt
          ) {
            stepDate = formatDate(order.deliveredAt);
          }

          return (
            <li
              key={step.status}
              className={`od-timeline-step od-step-${stepState}`}
              aria-current={
                index === currentIndex
                  ? "step"
                  : undefined
              }
            >

              <div className="od-timeline-icon">

                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  {isCompleted ? "check" : step.icon}
                </span>

              </div>

              <div className="od-timeline-step-content">

                <h4>{step.label}</h4>

                <p>{step.description}</p>

                <span className="od-timeline-step-state">

                  {isCompleted
                    ? "Completed"
                    : isCurrent
                    ? "Current stage"
                    : "Upcoming"}

                </span>

                {stepDate && (
                  <small className="od-timeline-date">
                    {stepDate}
                  </small>
                )}

              </div>

            </li>
          );
        })}

      </ol>

      <div className="od-timeline-footer">

        <span
          className="material-symbols-outlined"
          aria-hidden="true"
        >
          {isDelivered ? "verified" : "schedule"}
        </span>

        <p>
          {isDelivered
            ? "Your order is marked as delivered. Thank you for shopping with Club 7."
            : "Your order journey is updated according to the latest recorded order status."}
        </p>

      </div>

    </div>
  );
}

// ========================================
// ORDER TRACKING SECTION
// ========================================

function OrderTracking({ order }) {
  const status = order.orderStatus;

  const isCancelled = status === "cancelled";

  const isDelivered = status === "delivered";

  return (
    <section
      id="tracking"
      className="od-panel od-tracking-panel"
    >

      <div className="od-panel-heading">

        <div className="od-panel-title">

          <span className="material-symbols-outlined">
            local_shipping
          </span>

          <div>

            <span className="od-small-label">
              DELIVERY INFORMATION
            </span>

            <h2>ORDER TRACKING</h2>

          </div>

        </div>

        <OrderStatus status={status} />

      </div>

      <div
        className={`od-tracking-message ${
          isCancelled
            ? "od-tracking-cancelled"
            : isDelivered
            ? "od-tracking-delivered"
            : ""
        }`}
      >

        <span className="material-symbols-outlined">
          {isCancelled
            ? "cancel"
            : isDelivered
            ? "task_alt"
            : "local_shipping"}
        </span>

        <div>

          <h3>{statusLabel(status)}</h3>

          <p>
            {STATUS_MESSAGES[status] ||
              "Order status information is unavailable."}
          </p>

        </div>

      </div>

      <OrderTimeline order={order} />

      <div className="od-tracking-information">

        <div className="od-tracking-field">

          <small>ORDER PLACED</small>

          <strong>
            {formatDate(order.createdAt)}
          </strong>

        </div>

        <div className="od-tracking-field">

          <small>TRACKING NUMBER</small>

          <strong>
            {order.trackingNumber ||
              (isCancelled
                ? "Not applicable"
                : "Not assigned yet")}
          </strong>

        </div>

        {isDelivered && (
          <div className="od-tracking-field">

            <small>DELIVERED ON</small>

            <strong>
              {formatDate(order.deliveredAt)}
            </strong>

          </div>
        )}

        {isCancelled && (
          <div className="od-tracking-field">

            <small>CANCELLED ON</small>

            <strong>
              {formatDate(order.cancelledAt)}
            </strong>

          </div>
        )}

      </div>

      <p className="od-tracking-note">

        <span className="material-symbols-outlined">
          info
        </span>

        Tracking information reflects the latest
        recorded order status. Refresh this page
        to check for updates.

      </p>

    </section>
  );
}

// ========================================
// SHIPPING ADDRESS COMPONENT
// ========================================

function ShippingAddress({ address }) {
  if (!address) {
    return (
      <section className="od-panel">

        <h2>SHIPPING ADDRESS</h2>

        <p>Shipping information is unavailable.</p>

      </section>
    );
  }

  return (
    <section className="od-panel od-address-panel">

      <div className="od-panel-heading">

        <div className="od-panel-title">

          <span className="material-symbols-outlined">
            location_on
          </span>

          <div>

            <span className="od-small-label">
              DELIVERY DESTINATION
            </span>

            <h2>SHIPPING ADDRESS</h2>

          </div>

        </div>

      </div>

      <div className="od-address-content">

        <div className="od-address-name">

          <span className="material-symbols-outlined">
            person
          </span>

          <strong>{address.name}</strong>

        </div>

        <div className="od-address-lines">

          <p>{address.address}</p>

          {address.landmark && (
            <p>Landmark: {address.landmark}</p>
          )}

          <p>
            {[address.city, address.state]
              .filter(Boolean)
              .join(", ")}
          </p>

          <p>
            {address.pincode}
            {address.country
              ? `, ${address.country}`
              : ""}
          </p>

        </div>

        <div className="od-contact-information">

          <div>

            <span className="material-symbols-outlined">
              call
            </span>

            <span>{address.phone}</span>

          </div>

          <div>

            <span className="material-symbols-outlined">
              mail
            </span>

            <span>{address.email}</span>

          </div>

        </div>

      </div>

    </section>
  );
}

// ========================================
// PAYMENT DETAILS COMPONENT
// ========================================

function PaymentDetails({ order }) {
  return (
    <section className="od-panel od-payment-panel">

      <div className="od-panel-heading">

        <div className="od-panel-title">

          <span className="material-symbols-outlined">
            payments
          </span>

          <div>

            <span className="od-small-label">
              TRANSACTION INFORMATION
            </span>

            <h2>PAYMENT DETAILS</h2>

          </div>

        </div>

      </div>

      <div className="od-payment-content">

        <div className="od-payment-row">

          <span>Payment Method</span>

          <strong>
            {paymentMethodLabel(order.paymentMethod)}
          </strong>

        </div>

        <div className="od-payment-row">

          <span>Payment Status</span>

          <strong
            className={`od-payment-status od-payment-${
              order.paymentStatus || "unknown"
            }`}
          >
            {PAYMENT_LABELS[order.paymentStatus] ||
              "Unknown"}
          </strong>

        </div>

        <div className="od-payment-row">

          <span>Order Amount</span>

          <strong>
            {money(order.totalAmount)}
          </strong>

        </div>

        {order.paymentMethod === "cod" &&
          order.paymentStatus === "pending" &&
          order.orderStatus !== "cancelled" &&
          order.orderStatus !== "delivered" && (

            <div className="od-payment-note">

              <span className="material-symbols-outlined">
                info
              </span>

              <p>
                Payment is due when your order
                is delivered.
              </p>

            </div>

          )}

      </div>

    </section>
  );
}

// ========================================
// ORDER SUMMARY COMPONENT
// ========================================

function OrderSummary({ order }) {
  const items = Array.isArray(order.items)
    ? order.items
    : [];

  const totalQuantity = items.reduce(
    (sum, item) =>
      sum + Number(item.quantity || 0),
    0
  );

  return (
    <section className="od-panel od-summary-panel">

      <div className="od-panel-heading">

        <div className="od-panel-title">

          <span className="material-symbols-outlined">
            receipt_long
          </span>

          <div>

            <span className="od-small-label">
              PURCHASE BREAKDOWN
            </span>

            <h2>ORDER SUMMARY</h2>

          </div>

        </div>

      </div>

      <div className="od-summary-content">

        <div className="od-summary-row">

          <span>Total Jerseys</span>

          <strong>{totalQuantity}</strong>

        </div>

        <div className="od-summary-row">

          <span>Subtotal</span>

          <strong>
            {money(order.subtotal)}
          </strong>

        </div>

        <div className="od-summary-row">

          <span>Shipping Charge</span>

          <strong
            className={
              order.shippingCharge === 0
                ? "od-free-shipping"
                : ""
            }
          >
            {order.shippingCharge === 0
              ? "FREE"
              : money(order.shippingCharge)}
          </strong>

        </div>

        <div className="od-summary-divider" />

        <div className="od-grand-total">

          <div>

            <small>GRAND TOTAL</small>

            <span>Including shipping</span>

          </div>

          <strong>
            {money(order.totalAmount)}
          </strong>

        </div>

        <div className="od-summary-payment">

          <span className="material-symbols-outlined">
            verified_user
          </span>

          <span>
            {paymentMethodLabel(order.paymentMethod)}
          </span>

        </div>

      </div>

    </section>
  );
}

// ========================================
// MAIN ORDER DETAILS PAGE
// ========================================

export default function OrderDetails() {
  const { id } = useParams();

  const location = useLocation();

  const { user, isAuthenticated } = useAuth();

  const userId = user?.id;

  const [order, setOrder] = useState(null);

  const [ownerId, setOwnerId] = useState(null);

  const [loadedOrderId, setLoadedOrderId] =
    useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [errorStatus, setErrorStatus] =
    useState(null);

  const [refreshKey, setRefreshKey] =
    useState(0);

  // ========================================
  // FETCH SINGLE CUSTOMER ORDER
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    setOrder(null);
    setOwnerId(null);
    setLoadedOrderId(null);
    setError("");
    setErrorStatus(null);

    if (!isAuthenticated || !userId) {
      setLoading(false);

      return () => {
        active = false;
        controller.abort();
      };
    }

    if (!id || !/^[a-f0-9]{24}$/i.test(id)) {
      setError("Invalid order reference.");
      setErrorStatus(400);
      setLoading(false);

      return () => {
        active = false;
        controller.abort();
      };
    }

    async function loadOrder() {
      setLoading(true);

      try {
        const data = await apiRequest(
          `/orders/${encodeURIComponent(id)}`,
          {
            method: "GET",
            signal: controller.signal,
          }
        );

        if (!active) return;

        if (
          !data.order ||
          String(data.order._id).toLowerCase() !==
            id.toLowerCase() ||
          String(data.order.user) !== String(userId)
        ) {
          throw new Error(
            "Invalid order details response."
          );
        }

        setOrder(data.order);
        setOwnerId(userId);
        setLoadedOrderId(id);

      } catch (err) {

        if (
          !active ||
          err.name === "AbortError"
        ) {
          return;
        }

        setOrder(null);
        setOwnerId(null);
        setLoadedOrderId(null);

        setError(
          err.message ||
            "Unable to retrieve order details."
        );

        setErrorStatus(err.status ?? null);

      } finally {

        if (active) {
          setLoading(false);
        }

      }
    }

    loadOrder();

    return () => {
      active = false;
      controller.abort();
    };

  }, [
    id,
    userId,
    isAuthenticated,
    refreshKey,
  ]);

  // Only display the current customer's
  // requested order.

  const currentOrder =
    isAuthenticated &&
    ownerId === userId &&
    loadedOrderId === id
      ? order
      : null;

  // ========================================
  // REFRESH ORDER
  // ========================================

  const refreshOrder = useCallback(() => {
    setLoading(true);
    setError("");
    setErrorStatus(null);

    setRefreshKey(
      (previous) => previous + 1
    );
  }, []);

  // ========================================
  // TRACK ORDER HASH NAVIGATION
  // Retained for asynchronously loaded orders
  // ========================================

  useEffect(() => {
    if (
      loading ||
      !currentOrder ||
      location.hash !== "#tracking"
    ) {
      return;
    }

    const trackingSection =
      document.getElementById("tracking");

    if (trackingSection) {
      const reducedMotion =
        window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches;

      trackingSection.scrollIntoView({
        behavior: reducedMotion
          ? "auto"
          : "smooth",
        block: "start",
      });
    }

  }, [
    loading,
    currentOrder,
    location.hash,
  ]);

  // ========================================
  // PAGE TITLE
  // ========================================

  useEffect(() => {
    const previousTitle = document.title;

    document.title =
      "Order Details | Club 7";

    return () => {
      document.title = previousTitle;
    };
  }, []);

  const items = Array.isArray(currentOrder?.items)
    ? currentOrder.items
    : [];

  const totalQuantity = items.reduce(
    (sum, item) =>
      sum + Number(item.quantity || 0),
    0
  );

  // ========================================
  // PAGE UI
  // Global Header and Footer are provided
  // by CustomerLayout.jsx
  // ========================================

  return (
    <div className="od-page">

      <main className="od-main">

        {/* BREADCRUMB */}

        <div className="od-breadcrumb">

          <Link to="/home">Home</Link>

          <span>/</span>

          <Link to="/my-orders">
            My Orders
          </Link>

          <span>/</span>

          <span>Order Details</span>

        </div>

        {/* PAGE HEADING */}

        <section className="od-hero">

          <div>

            <span className="od-eyebrow">
              MEMBER TERMINAL / ORDER DOSSIER
            </span>

            <h1>
              ORDER <em>DETAILS.</em>
            </h1>

            <p>
              Every detail of your purchase.
              Follow your order from our vault
              to your doorstep.
            </p>

          </div>

          <div className="od-hero-actions">

            <Link
              to="/my-orders"
              className="od-outline-button"
            >

              <span className="material-symbols-outlined">
                arrow_back
              </span>

              MY ORDERS

            </Link>

            <button
              type="button"
              className="od-refresh-button"
              onClick={refreshOrder}
              disabled={
                loading ||
                !isAuthenticated ||
                errorStatus === 400 ||
                errorStatus === 404
              }
            >

              <span
                className={`material-symbols-outlined ${
                  loading ? "od-spinning" : ""
                }`}
              >
                refresh
              </span>

              REFRESH

            </button>

          </div>

        </section>

        {/* ORDER CONTENT */}

        <div
          className="od-content"
          aria-busy={loading}
        >

          {!isAuthenticated ? (

            <div className="od-empty-state">

              <span className="material-symbols-outlined">
                lock
              </span>

              <h2>PLEASE SIGN IN</h2>

              <p>
                Sign in to view your order details.
              </p>

              <Link
                to="/login"
                className="od-gold-button"
              >
                SIGN IN
              </Link>

            </div>

          ) : loading ? (

            <div
              className="od-loading-state"
              role="status"
            >

              <div className="od-spinner" />

              <h2>RETRIEVING YOUR ORDER</h2>

              <p>
                Connecting to the Club 7 vault...
              </p>

            </div>

          ) : error ? (

            <div
              className="od-error-state"
              role="alert"
            >

              <span className="material-symbols-outlined">
                {errorStatus === 404
                  ? "search_off"
                  : "error"}
              </span>

              <h2>
                {errorStatus === 404
                  ? "ORDER NOT FOUND"
                  : errorStatus === 400
                  ? "INVALID ORDER REFERENCE"
                  : "UNABLE TO LOAD ORDER"}
              </h2>

              <p>{error}</p>

              <div className="od-state-actions">

                <Link
                  to="/my-orders"
                  className="od-outline-button"
                >
                  BACK TO MY ORDERS
                </Link>

                {errorStatus !== 400 &&
                  errorStatus !== 404 && (

                    <button
                      type="button"
                      className="od-gold-button"
                      onClick={refreshOrder}
                    >
                      TRY AGAIN
                    </button>

                  )}

              </div>

            </div>

          ) : !currentOrder ? (

            <div className="od-empty-state">

              <span className="material-symbols-outlined">
                inventory_2
              </span>

              <h2>ORDER UNAVAILABLE</h2>

              <p>
                Please return to your order history
                and select an order.
              </p>

              <Link
                to="/my-orders"
                className="od-gold-button"
              >
                MY ORDERS
              </Link>

            </div>

          ) : (

            <>

              {/* ORDER REFERENCE CARD */}

              <section className="od-reference-card">

                <div className="od-reference-info">

                  <span className="od-small-label">
                    ORDER REFERENCE
                  </span>

                  <h2>
                    {currentOrder.orderNumber}
                  </h2>

                  <div className="od-reference-meta">

                    <span>

                      <span className="material-symbols-outlined">
                        calendar_today
                      </span>

                      Placed on{" "}
                      {formatDate(currentOrder.createdAt)}

                    </span>

                    <span>

                      <span className="material-symbols-outlined">
                        inventory_2
                      </span>

                      {totalQuantity}{" "}
                      {totalQuantity === 1
                        ? "Jersey"
                        : "Jerseys"}

                    </span>

                  </div>

                </div>

                <div className="od-reference-status">

                  <OrderStatus
                    status={currentOrder.orderStatus}
                  />

                  <span>
                    {paymentMethodLabel(
                      currentOrder.paymentMethod
                    )}
                  </span>

                </div>

              </section>

              {/* ORDER TRACKING */}

              <OrderTracking order={currentOrder} />

              {/* TWO COLUMN LAYOUT */}

              <div className="od-details-grid">

                <div className="od-primary-column">

                  {/* PURCHASED JERSEYS */}

                  <section className="od-panel od-items-panel">

                    <div className="od-panel-heading">

                      <div className="od-panel-title">

                        <span className="material-symbols-outlined">
                          shopping_bag
                        </span>

                        <div>

                          <span className="od-small-label">
                            YOUR FOOTBALL COLLECTION
                          </span>

                          <h2>PURCHASED JERSEYS</h2>

                        </div>

                      </div>

                      <span className="od-item-count">
                        {totalQuantity} ITEMS
                      </span>

                    </div>

                    <div className="od-items-list">

                      {items.length > 0 ? (

                        items.map((item, index) => (
                          <OrderItem
                            key={`${item.productId}-${item.size}-${index}`}
                            item={item}
                          />
                        ))

                      ) : (

                        <p className="od-no-items">
                          No item information available.
                        </p>

                      )}

                    </div>

                  </section>

                  {/* SHIPPING ADDRESS */}

                  <ShippingAddress
                    address={currentOrder.shippingAddress}
                  />

                </div>

                <aside className="od-secondary-column">

                  <OrderSummary order={currentOrder} />

                  <PaymentDetails order={currentOrder} />

                  {/* ORDER INFORMATION */}

                  <section className="od-panel od-information-panel">

                    <div className="od-panel-heading">

                      <div className="od-panel-title">

                        <span className="material-symbols-outlined">
                          info
                        </span>

                        <div>

                          <span className="od-small-label">
                            ORDER RECORD
                          </span>

                          <h2>INFORMATION</h2>

                        </div>

                      </div>

                    </div>

                    <div className="od-information-content">

                      <div>

                        <small>ORDER CREATED</small>

                        <strong>
                          {formatDate(
                            currentOrder.createdAt
                          )}
                        </strong>

                      </div>

                      <div>

                        <small>LAST RECORD UPDATE</small>

                        <strong>
                          {formatDate(
                            currentOrder.updatedAt
                          )}
                        </strong>

                      </div>

                      <div>

                        <small>DELIVERY COUNTRY</small>

                        <strong>
                          {currentOrder.shippingAddress
                            ?.country || "Not available"}
                        </strong>

                      </div>

                    </div>

                  </section>

                </aside>

              </div>

              {/* ORDER SUPPORT */}

              <section className="od-support">

                <span className="material-symbols-outlined">
                  support_agent
                </span>

                <div>

                  <h3>NEED HELP WITH YOUR ORDER?</h3>

                  <p>
                    Keep your order reference number
                    available when requesting assistance.
                  </p>

                </div>

                <Link
                  to="/about-us"
                  className="od-outline-button"
                >
                  ABOUT CLUB 7
                </Link>

              </section>

              {/* BOTTOM NAVIGATION */}

              <div className="od-bottom-actions">

                <Link
                  to="/my-orders"
                  className="od-outline-button"
                >

                  <span className="material-symbols-outlined">
                    arrow_back
                  </span>

                  BACK TO MY ORDERS

                </Link>

                <Link
                  to="/collections"
                  className="od-gold-button"
                >

                  CONTINUE SHOPPING

                  <span className="material-symbols-outlined">
                    arrow_forward
                  </span>

                </Link>

              </div>

            </>

          )}

        </div>

      </main>

    </div>
  );
}
