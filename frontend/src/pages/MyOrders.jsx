import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";

import { Link } from "react-router-dom";

import { useAuth } from "../Context/AuthContext.jsx";
import { apiRequest } from "../auth/api.js";

import "../style/MyOrders.css";

/* =========================================
   CONFIGURATION
========================================= */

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

const ACTIVE_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
];

const FILTERS = [
  { value: "all", label: "All Orders" },
  { value: "active", label: "In Progress" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

/* =========================================
   HELPER FUNCTIONS
========================================= */

function money(value) {

  return Number(value || 0).toLocaleString("en-IN", {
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

/* =========================================
   ORDER ITEM COMPONENT
========================================= */

function OrderItem({ item }) {

  const [imageFailed, setImageFailed] =
    useState(false);

  return (

    <div className="mo-order-item">

      {/* PRODUCT IMAGE */}

      <div className="mo-item-image">

        {item.image && !imageFailed ? (

          <img
            src={imageUrl(item.image)}
            alt={item.name}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />

        ) : (

          <span
            className="material-symbols-outlined"
            aria-hidden="true"
          >
            checkroom
          </span>

        )}

      </div>

      {/* PRODUCT INFORMATION */}

      <div className="mo-item-info">

        <span className="mo-item-team">

          {item.team}

        </span>

        <h3>

          {item.name}

        </h3>

        <div className="mo-item-meta">

          <span>

            Size: {item.size}

          </span>

          <span>

            Quantity: {item.quantity}

          </span>

        </div>

        <strong className="mo-item-price">

          {money(item.price)}

        </strong>

      </div>

      {/* ITEM TOTAL */}

      <div className="mo-item-total">

        <small>

          ITEM TOTAL

        </small>

        <strong>

          {money(item.price * item.quantity)}

        </strong>

      </div>

    </div>

  );

}

/* =========================================
   ORDER CARD COMPONENT
========================================= */

function OrderCard({ order }) {

  const items = Array.isArray(order.items)
    ? order.items
    : [];

  const totalQuantity = items.reduce(
    (sum, item) =>
      sum + Number(item.quantity || 0),
    0
  );

  const detailsPath =
    `/orders/${encodeURIComponent(order._id)}`;

  const canTrack = ACTIVE_STATUSES.includes(
    order.orderStatus
  );

  return (

    <article className="mo-order-card">

      {/* =========================================
          ORDER CARD HEADER
      ========================================= */}

      <div className="mo-order-header">

        <div className="mo-order-reference">

          <span className="mo-small-label">

            ORDER REFERENCE

          </span>

          <h2>

            {order.orderNumber}

          </h2>

          <span className="mo-order-date">

            <span
              className="material-symbols-outlined"
              aria-hidden="true"
            >
              calendar_today
            </span>

            Placed on {formatDate(order.createdAt)}

          </span>

        </div>

        {/* ORDER STATUS */}

        <div className="mo-order-status-group">

          <span
            className={`mo-status mo-status-${
              order.orderStatus || "unknown"
            }`}
          >

            <span className="mo-status-dot" />

            {statusLabel(order.orderStatus)}

          </span>

          <span className="mo-payment-method">

            {order.paymentMethod === "cod"
              ? "Cash on Delivery"
              : order.paymentMethod === "online"
              ? "Online Payment"
              : "Payment method unavailable"}

          </span>

        </div>

      </div>

      {/* =========================================
          ORDER PRODUCTS
      ========================================= */}

      <div className="mo-order-items">

        {items.map((item, index) => (

          <OrderItem
            key={`${item.productId}-${item.size}-${index}`}
            item={item}
          />

        ))}

      </div>

      {/* =========================================
          ORDER INFORMATION
      ========================================= */}

      <div className="mo-order-information">

        {/* TOTAL ITEMS */}

        <div className="mo-order-info-block">

          <span
            className="material-symbols-outlined"
            aria-hidden="true"
          >
            inventory_2
          </span>

          <div>

            <small>

              TOTAL ITEMS

            </small>

            <strong>

              {totalQuantity}{" "}
              {totalQuantity === 1
                ? "Jersey"
                : "Jerseys"}

            </strong>

          </div>

        </div>

        {/* DELIVERY LOCATION */}

        <div className="mo-order-info-block">

          <span
            className="material-symbols-outlined"
            aria-hidden="true"
          >
            location_on
          </span>

          <div>

            <small>

              DELIVERY LOCATION

            </small>

            <strong>

              {[
                order.shippingAddress?.city,
                order.shippingAddress?.state,
              ]
                .filter(Boolean)
                .join(", ") || "Not available"}

            </strong>

          </div>

        </div>

        {/* PAYMENT STATUS */}

        <div className="mo-order-info-block">

          <span
            className="material-symbols-outlined"
            aria-hidden="true"
          >
            payments
          </span>

          <div>

            <small>

              PAYMENT STATUS

            </small>

            <strong
              className={`mo-payment-${
                order.paymentStatus || "unknown"
              }`}
            >

              {order.paymentStatus || "Unknown"}

            </strong>

          </div>

        </div>

      </div>

      {/* =========================================
          ORDER CARD FOOTER

          This belongs to each order card,
          not the global website footer.
      ========================================= */}

      <div className="mo-order-footer">

        <div className="mo-order-total">

          <small>

            ORDER TOTAL

          </small>

          <strong>

            {money(order.totalAmount)}

          </strong>

          <span>

            Including shipping charges

          </span>

        </div>

        {/* ORDER ACTIONS */}

        <div className="mo-order-actions">

          <Link
            to={detailsPath}
            className="mo-outline-button"
          >

            VIEW DETAILS

            <span
              className="material-symbols-outlined"
              aria-hidden="true"
            >
              arrow_forward
            </span>

          </Link>

          {canTrack && (

            <Link
              to={`${detailsPath}#tracking`}
              className="mo-gold-button"
            >

              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                local_shipping
              </span>

              TRACK ORDER

            </Link>

          )}

        </div>

      </div>

    </article>

  );

}

/* =========================================
   MAIN MY ORDERS PAGE

   Global Header and Footer are rendered
   by CustomerLayout.jsx.
========================================= */

export default function MyOrders() {

  const { user, isAuthenticated } = useAuth();

  const userId = user?.id;

  /* =========================================
     PAGE STATES
  ========================================= */

  const [orders, setOrders] = useState([]);

  const [ownerId, setOwnerId] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState("all");

  const [refreshKey, setRefreshKey] = useState(0);

  /* =========================================
     FETCH CUSTOMER ORDERS
  ========================================= */

  useEffect(() => {

    const controller = new AbortController();

    let active = true;

    setOrders([]);

    setOwnerId(null);

    setError("");

    if (!isAuthenticated || !userId) {

      setLoading(false);

      return () => {

        active = false;

        controller.abort();

      };

    }

    async function loadOrders() {

      setLoading(true);

      try {

        const data = await apiRequest(
          "/orders/my-orders",
          {
            method: "GET",
            signal: controller.signal,
          }
        );

        if (!active) return;

        if (!Array.isArray(data.orders)) {

          throw new Error(
            "Invalid order history response."
          );

        }

        setOrders(data.orders);

        setOwnerId(userId);

      } catch (err) {

        if (
          !active ||
          err.name === "AbortError"
        ) {
          return;
        }

        setOrders([]);

        setOwnerId(null);

        setError(
          err.message ||
          "Unable to load your orders."
        );

      } finally {

        if (active) {

          setLoading(false);

        }

      }

    }

    loadOrders();

    return () => {

      active = false;

      controller.abort();

    };

  }, [
    isAuthenticated,
    userId,
    refreshKey,
  ]);

  /* =========================================
     CUSTOMER-SPECIFIC ORDER VISIBILITY

     Only display orders belonging to
     the current authenticated user.
  ========================================= */

  const visibleOrders = useMemo(() => {

    if (
      !isAuthenticated ||
      !userId ||
      ownerId !== userId
    ) {
      return [];
    }

    return orders;

  }, [
    orders,
    ownerId,
    userId,
    isAuthenticated,
  ]);

  /* =========================================
     REFRESH ORDERS
  ========================================= */

  const refreshOrders = useCallback(() => {

    setLoading(true);

    setError("");

    setRefreshKey(
      (previous) => previous + 1
    );

  }, []);

  /* =========================================
     ORDER STATISTICS
  ========================================= */

  const stats = useMemo(() => {

    return {

      total: visibleOrders.length,

      active: visibleOrders.filter((order) =>
        ACTIVE_STATUSES.includes(
          order.orderStatus
        )
      ).length,

      delivered: visibleOrders.filter(
        (order) =>
          order.orderStatus === "delivered"
      ).length,

      cancelled: visibleOrders.filter(
        (order) =>
          order.orderStatus === "cancelled"
      ).length,

    };

  }, [visibleOrders]);

  /* =========================================
     SEARCH AND FILTER
  ========================================= */

  const filteredOrders = useMemo(() => {

    const query = search.trim().toLowerCase();

    return visibleOrders.filter((order) => {

      const matchesStatus =
        filter === "all" ||
        (
          filter === "active" &&
          ACTIVE_STATUSES.includes(
            order.orderStatus
          )
        ) ||
        order.orderStatus === filter;

      const matchesSearch =
        !query ||
        String(order.orderNumber || "")
          .toLowerCase()
          .includes(query) ||
        (
          Array.isArray(order.items) &&
          order.items.some((item) =>
            String(item.name || "")
              .toLowerCase()
              .includes(query) ||
            String(item.team || "")
              .toLowerCase()
              .includes(query)
          )
        );

      return matchesStatus && matchesSearch;

    });

  }, [
    visibleOrders,
    search,
    filter,
  ]);

  /* RESET FILTERS */

  function resetFilters() {

    setSearch("");

    setFilter("all");

  }

  const filterCounts = {

    all: stats.total,

    active: stats.active,

    delivered: stats.delivered,

    cancelled: stats.cancelled,

  };

  /* =========================================
     MY ORDERS PAGE DESIGN
  ========================================= */

  return (

    <div className="mo-page">

      <main className="mo-main">

        {/* =========================================
            BREADCRUMB
        ========================================= */}

        <div className="mo-breadcrumb">

          <Link to="/home">

            Home

          </Link>

          <span>/</span>

          <span>

            My Orders

          </span>

        </div>

        {/* =========================================
            PAGE HEADING
        ========================================= */}

        <section className="mo-hero">

          <div>

            <span className="mo-eyebrow">

              MEMBER TERMINAL / ORDER HISTORY

            </span>

            <h1>

              MY <em>ORDERS.</em>

            </h1>

            <p>

              Every jersey. Every journey.
              Explore your purchases and follow
              your football collection.

            </p>

            {user?.name && (

              <span className="mo-welcome">

                Welcome back, {user.name}.

              </span>

            )}

          </div>

          {/* REFRESH ORDERS BUTTON */}

          <button
            type="button"
            className="mo-refresh-button"
            onClick={refreshOrders}
            disabled={loading || !isAuthenticated}
          >

            <span
              className={`material-symbols-outlined ${
                loading ? "mo-spinning" : ""
              }`}
              aria-hidden="true"
            >
              refresh
            </span>

            REFRESH ORDERS

          </button>

        </section>

        {/* =========================================
            ORDER STATISTICS
        ========================================= */}

        <section
          className="mo-statistics"
          aria-label="Order statistics"
        >

          {/* TOTAL ORDERS */}

          <div className="mo-stat-card">

            <span
              className="material-symbols-outlined"
              aria-hidden="true"
            >
              receipt_long
            </span>

            <small>

              TOTAL ORDERS

            </small>

            <strong>

              {loading || error
                ? "—"
                : stats.total}

            </strong>

            <p>

              Your complete order history

            </p>

          </div>

          {/* IN PROGRESS */}

          <div className="mo-stat-card">

            <span
              className="material-symbols-outlined"
              aria-hidden="true"
            >
              local_shipping
            </span>

            <small>

              IN PROGRESS

            </small>

            <strong>

              {loading || error
                ? "—"
                : stats.active}

            </strong>

            <p>

              Orders being prepared or shipped

            </p>

          </div>

          {/* DELIVERED */}

          <div className="mo-stat-card">

            <span
              className="material-symbols-outlined"
              aria-hidden="true"
            >
              task_alt
            </span>

            <small>

              DELIVERED

            </small>

            <strong>

              {loading || error
                ? "—"
                : stats.delivered}

            </strong>

            <p>

              Successfully delivered orders

            </p>

          </div>

          {/* CANCELLED */}

          <div className="mo-stat-card">

            <span
              className="material-symbols-outlined"
              aria-hidden="true"
            >
              cancel
            </span>

            <small>

              CANCELLED

            </small>

            <strong>

              {loading || error
                ? "—"
                : stats.cancelled}

            </strong>

            <p>

              Cancelled purchases

            </p>

          </div>

        </section>

        {/* =========================================
            SEARCH AND FILTER
        ========================================= */}

        <section className="mo-controls">

          {/* ORDER SEARCH */}

          <div className="mo-search">

            <span
              className="material-symbols-outlined"
              aria-hidden="true"
            >
              search
            </span>

            <input
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search order number or jersey..."
              aria-label="Search your orders"
            />

            {search && (

              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >

                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  close
                </span>

              </button>

            )}

          </div>

          {/* ORDER STATUS FILTERS */}

          <div
            className="mo-filters"
            aria-label="Filter orders"
          >

            {FILTERS.map((item) => (

              <button
                key={item.value}
                type="button"
                className={`mo-filter-button ${
                  filter === item.value
                    ? "mo-filter-active"
                    : ""
                }`}
                onClick={() =>
                  setFilter(item.value)
                }
                aria-pressed={
                  filter === item.value
                }
              >

                {item.label}

                <span>

                  {loading || error
                    ? "—"
                    : filterCounts[item.value]}

                </span>

              </button>

            ))}

          </div>

        </section>

        {/* =========================================
            ORDER LIST
        ========================================= */}

        <section
          className="mo-orders-section"
          aria-busy={loading}
        >

          <div className="mo-section-heading">

            <h2>

              ORDER HISTORY

            </h2>

            {!loading && !error && (

              <span aria-live="polite">

                Showing {filteredOrders.length} of{" "}
                {visibleOrders.length} orders

              </span>

            )}

          </div>

          {/* =========================================
              AUTHENTICATION REQUIRED
          ========================================= */}

          {!isAuthenticated ? (

            <div className="mo-empty-state">

              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                lock
              </span>

              <h2>

                PLEASE SIGN IN

              </h2>

              <p>

                Sign in to access your order history.

              </p>

              <Link
                to="/login"
                className="mo-gold-button"
              >

                SIGN IN

              </Link>

            </div>

          ) : loading ? (

            /* =========================================
               LOADING STATE
            ========================================= */

            <div
              className="mo-loading-state"
              role="status"
            >

              <div className="mo-spinner" />

              <h2>

                RETRIEVING YOUR ORDERS

              </h2>

              <p>

                Connecting to the Club 7 vault...

              </p>

            </div>

          ) : error ? (

            /* =========================================
               ERROR STATE
            ========================================= */

            <div
              className="mo-error-state"
              role="alert"
            >

              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                error
              </span>

              <h2>

                UNABLE TO LOAD ORDERS

              </h2>

              <p>

                {error}

              </p>

              <button
                type="button"
                className="mo-gold-button"
                onClick={refreshOrders}
              >

                TRY AGAIN

              </button>

            </div>

          ) : visibleOrders.length === 0 ? (

            /* =========================================
               EMPTY ORDER HISTORY
            ========================================= */

            <div className="mo-empty-state">

              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                inventory_2
              </span>

              <span className="mo-eyebrow">

                YOUR COLLECTION STARTS HERE

              </span>

              <h2>

                NO ORDERS YET.

              </h2>

              <p>

                Your football journey is waiting.
                Explore our collections and place
                your first Club 7 order.

              </p>

              <Link
                to="/collections"
                className="mo-gold-button"
              >

                EXPLORE COLLECTIONS

                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>

              </Link>

            </div>

          ) : filteredOrders.length === 0 ? (

            /* =========================================
               NO MATCHING ORDERS
            ========================================= */

            <div className="mo-empty-state">

              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                search_off
              </span>

              <h2>

                NO MATCHING ORDERS

              </h2>

              <p>

                Try another search or change your
                order status filter.

              </p>

              <button
                type="button"
                className="mo-outline-button"
                onClick={resetFilters}
              >

                RESET FILTERS

              </button>

            </div>

          ) : (

            /* =========================================
               CUSTOMER ORDER CARDS
            ========================================= */

            <div className="mo-order-list">

              {filteredOrders.map((order) => (

                <OrderCard
                  key={order._id}
                  order={order}
                />

              ))}

            </div>

          )}

        </section>

        {/* =========================================
            ORDER SUPPORT
        ========================================= */}

        <section className="mo-support">

          <span
            className="material-symbols-outlined"
            aria-hidden="true"
          >
            support_agent
          </span>

          <div>

            <h3>

              NEED HELP WITH YOUR ORDER?

            </h3>

            <p>

              Keep your order reference number
              available when requesting assistance.

            </p>

          </div>

          <Link
            to="/about-us"
            className="mo-outline-button"
          >

            ABOUT CLUB 7

          </Link>

        </section>

      </main>

      {/* =========================================
          GLOBAL FOOTER

          Rendered by CustomerLayout.jsx.
      ========================================= */}

    </div>

  );

}