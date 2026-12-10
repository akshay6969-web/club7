import React, {
  useEffect,
  useState,
  useRef,
} from "react";

import { useNavigate } from "react-router-dom";

import "../style/AdminDashboard.css";

import AddJersey from "./AddJersey.jsx";
import Inventory from "./inventory.jsx";
import EditJersey from "./EditJersey.jsx";

import { useAuth } from "../Context/AuthContext.jsx";
import { apiRequest } from "../auth/api.js";
import { getToken } from "../auth/session.js";

// ========================================
// CONFIGURATION
// ========================================

const API = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

// ========================================
// SIMPLIFIED ADMIN SIDEBAR
// ========================================

const menu = [
  {
    icon: "dashboard",
    label: "Overview",
  },
  {
    icon: "inventory_2",
    label: "Inventory & Vault Stock",
  },
  {
    icon: "local_shipping",
    label: "Orders & Fulfillment",
  },
];

const STATUS_LABELS = {
  pending: "Order Placed",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const STATUS_TRANSITIONS = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

const ACTIVE_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
];

// ========================================
// HELPER FUNCTIONS
// ========================================

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function imageUrl(image) {
  if (!image) return "";

  if (/^https?:\/\//i.test(image)) {
    return image;
  }

  return `${API}/${image.replace(/^\/+/, "")}`;
}

function Icon({ name }) {
  return (
    <span
      className="material-symbols-outlined"
      aria-hidden="true"
    >
      {name}
    </span>
  );
}

// ========================================
// AUTHENTICATED RESOURCE LOADER
// ========================================

function useAdminList(path, field, token, revision) {
  const [resource, setResource] = useState({
    owner: null,
    items: [],
    loading: true,
    error: "",
  });

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    if (!token || getToken() !== token) {
      setResource({
        owner: null,
        items: [],
        loading: false,
        error: "",
      });

      return () => controller.abort();
    }

    setResource((previous) => ({
      owner: token,
      items:
        previous.owner === token
          ? previous.items
          : [],
      loading: true,
      error: "",
    }));

    async function load() {
      try {
        const data = await apiRequest(path, {
          method: "GET",
          signal: controller.signal,
        });

        if (!active || getToken() !== token) {
          return;
        }

        if (!Array.isArray(data[field])) {
          throw new Error("Invalid server response.");
        }

        setResource({
          owner: token,
          items: data[field],
          loading: false,
          error: "",
        });

      } catch (error) {
        if (
          !active ||
          error.name === "AbortError" ||
          getToken() !== token
        ) {
          return;
        }

        setResource({
          owner: token,
          items: [],
          loading: false,
          error:
            error.message ||
            "Unable to load information.",
        });
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };

  }, [path, field, token, revision]);

  function setItems(updater) {
    setResource((previous) => {
      if (
        previous.owner !== token ||
        getToken() !== token
      ) {
        return previous;
      }

      return {
        ...previous,
        items: updater(previous.items),
      };
    });
  }

  const belongsToSession =
    Boolean(token) &&
    resource.owner === token;

  return {
    items: belongsToSession
      ? resource.items
      : [],

    loading:
      Boolean(token) &&
      (!belongsToSession || resource.loading),

    error: belongsToSession
      ? resource.error
      : "",

    setItems,
  };
}

// ========================================
// MAIN ADMIN DASHBOARD
// ========================================

export default function AdminDashboard() {
  const navigate = useNavigate();

  const {
    user,
    isAuthenticated,
    isAdmin,
    logout,
  } = useAuth();

  const token =
    isAuthenticated && isAdmin
      ? getToken()
      : null;

  // ========================================
  // DASHBOARD STATES
  // ========================================

  const [section, setSection] =
    useState("Overview");

  const [showAddJersey, setShowAddJersey] =
    useState(false);

  const [editingProduct, setEditingProduct] =
    useState(null);

  const [productRevision, setProductRevision] =
    useState(0);

  const [orderRevision, setOrderRevision] =
    useState(0);

  const [error, setError] =
    useState("");

  const [orderActionError, setOrderActionError] =
    useState("");

  const [orderNotice, setOrderNotice] =
    useState("");

  const [updatingOrder, setUpdatingOrder] =
    useState("");

  const mounted = useRef(false);

  const deleting = useRef(false);

  const updating = useRef(false);

  // ========================================
  // LOAD PRODUCTS AND ORDERS
  // ========================================

  const {
    items: products,
    loading,
    error: productError,
    setItems: setProducts,
  } = useAdminList(
    "/products/admin",
    "products",
    token,
    productRevision
  );

  const {
    items: orders,
    loading: ordersLoading,
    error: ordersError,
    setItems: setOrders,
  } = useAdminList(
    "/orders/admin",
    "orders",
    token,
    orderRevision
  );

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  // ========================================
  // ADMIN AUTHENTICATION
  // ========================================

  function hasAdminSession(currentToken = token) {
    return (
      mounted.current &&
      isAuthenticated &&
      isAdmin &&
      Boolean(currentToken) &&
      currentToken === token &&
      getToken() === currentToken
    );
  }

  function handleLogout() {
    logout();

    navigate("/login", {
      replace: true,
    });
  }

  // ========================================
  // SIMPLIFIED ADMIN NAVIGATION
  // ========================================

  function openSection(nextSection) {
    setShowAddJersey(false);
    setEditingProduct(null);
    setError("");
    setOrderActionError("");
    setOrderNotice("");
    setSection(nextSection);

    if (
      [
        "Overview",
        "Orders & Fulfillment",
      ].includes(nextSection)
    ) {
      setOrderRevision(
        (previous) => previous + 1
      );
    }

    if (
      [
        "Overview",
        "Inventory & Vault Stock",
      ].includes(nextSection)
    ) {
      setProductRevision(
        (previous) => previous + 1
      );
    }
  }

  // ========================================
  // ADD JERSEY
  // ========================================

  function openAddJersey() {
    setEditingProduct(null);
    setSection("Inventory & Vault Stock");
    setShowAddJersey(true);
  }

  // ========================================
  // DELETE PRODUCT
  // ========================================

  async function handleDelete(product) {
    if (deleting.current) return;

    const currentToken = getToken();

    if (!hasAdminSession(currentToken)) {
      setError(
        "Administrator access is required."
      );
      return;
    }

    if (!product?._id) {
      setError("Invalid product.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    deleting.current = true;

    setError("");

    try {
      await apiRequest(
        `/products/${encodeURIComponent(product._id)}`,
        {
          method: "DELETE",
        }
      );

      if (!hasAdminSession(currentToken)) {
        return;
      }

      setProducts((previous) =>
        previous.filter(
          (item) => item._id !== product._id
        )
      );

    } catch (error) {
      if (hasAdminSession(currentToken)) {
        setError(
          error.message ||
          "Failed to delete jersey."
        );
      }

    } finally {
      deleting.current = false;
    }
  }

  // ========================================
  // REFRESH ADMIN ORDERS
  // ========================================

  function refreshOrders() {
    if (updating.current) return;

    setOrderActionError("");
    setOrderNotice("");

    setOrderRevision(
      (previous) => previous + 1
    );
  }

  // ========================================
  // UPDATE ORDER STATUS
  // ========================================

  async function handleUpdateOrder(
    order,
    nextStatus,
    trackingNumber
  ) {
    if (updating.current) return;

    const currentToken = getToken();

    if (!hasAdminSession(currentToken)) {
      setOrderActionError(
        "Administrator access is required."
      );
      return;
    }

    if (!order?._id) {
      setOrderActionError("Invalid order.");
      return;
    }

    const allowedStatuses =
      STATUS_TRANSITIONS[order.orderStatus] || [];

    if (
      nextStatus !== order.orderStatus &&
      !allowedStatuses.includes(nextStatus)
    ) {
      setOrderActionError(
        "Invalid order status transition."
      );
      return;
    }

    // Confirm order cancellation

    if (
      nextStatus === "cancelled" &&
      order.orderStatus !== "cancelled"
    ) {
      const confirmed = window.confirm(
        `Cancel order ${order.orderNumber}? Eligible product stock will be restored, and the customer will receive a cancellation notification.`
      );

      if (!confirmed) return;
    }

    updating.current = true;

    setUpdatingOrder(order._id);
    setOrderActionError("");
    setOrderNotice("");

    try {
      const body = {
        orderStatus: nextStatus,
      };

      // Update tracking information only for
      // processing or shipped orders.

      if (
        ["processing", "shipped"].includes(
          nextStatus
        )
      ) {
        body.trackingNumber =
          trackingNumber.trim();
      }

      const data = await apiRequest(
        `/orders/admin/${encodeURIComponent(order._id)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify(body),
        }
      );

      if (!hasAdminSession(currentToken)) {
        return;
      }

      if (!data.order?._id) {
        throw new Error(
          "Unable to confirm the update. Refresh orders before trying again."
        );
      }

      setOrders((previous) =>
        previous.map((item) =>
          item._id === data.order._id
            ? {
                ...item,
                ...data.order,

                // Preserve customer information
                // until the next database refresh.

                user: item.user,
              }
            : item
        )
      );

      setOrderNotice(
        [
          data.message ||
            "Order updated successfully.",
          data.warning,
        ]
          .filter(Boolean)
          .join(" ")
      );

      setOrderRevision(
        (previous) => previous + 1
      );

      // Refresh inventory after cancellation.

      if (nextStatus === "cancelled") {
        setProductRevision(
          (previous) => previous + 1
        );
      }

    } catch (error) {
      if (hasAdminSession(currentToken)) {
        setOrderActionError(
          error.message ||
          "Unable to update order status."
        );

        // Reconcile interrupted requests
        // with the actual database state.

        setOrderRevision(
          (previous) => previous + 1
        );

        setProductRevision(
          (previous) => previous + 1
        );
      }

    } finally {
      updating.current = false;

      if (mounted.current) {
        setUpdatingOrder("");
      }
    }
  }

  // ========================================
  // INVENTORY STATISTICS
  // ========================================

  const activeProducts = products.filter(
    (product) => product.isActive
  );

  const lowStock = activeProducts.filter(
    (product) => product.stock <= 5
  );

  const featured = activeProducts.filter(
    (product) => product.isFeatured
  );

  const totalStock = activeProducts.reduce(
    (sum, product) =>
      sum + Number(product.stock || 0),
    0
  );



  // ========================================
// RECORD RECEIVED COD PAYMENT
// ========================================

async function handleMarkPaid(order) {
  if (updating.current) return;

  const currentToken = getToken();

  if (!hasAdminSession(currentToken)) {
    setOrderActionError(
      "Administrator access is required."
    );
    return;
  }

  if (
    !order?._id ||
    order.paymentMethod !== "cod" ||
    order.orderStatus !== "delivered" ||
    order.paymentStatus !== "pending"
  ) {
    setOrderActionError(
      "This order is not eligible for payment confirmation."
    );
    return;
  }

  const confirmed = window.confirm(
    `Confirm that you have received ${money(
      order.totalAmount
    )} for order ${order.orderNumber}?`
  );

  if (!confirmed) return;

  updating.current = true;

  setUpdatingOrder(order._id);
  setOrderActionError("");
  setOrderNotice("");

  try {
    const data = await apiRequest(
      `/orders/admin/${encodeURIComponent(
        order._id
      )}/payment`,
      {
        method: "PATCH",
      }
    );

    if (!hasAdminSession(currentToken)) {
      return;
    }

    if (
      !data.order?._id ||
      data.order.paymentStatus !== "paid"
    ) {
      throw new Error(
        "Unable to confirm payment. Refresh orders before trying again."
      );
    }

    setOrders((previous) =>
      previous.map((item) =>
        item._id === data.order._id
          ? {
              ...item,
              ...data.order,
              user: item.user,
            }
          : item
      )
    );

    setOrderNotice(
      data.message ||
      "Payment recorded successfully."
    );

    setOrderRevision(
      (previous) => previous + 1
    );

  } catch (error) {
    if (hasAdminSession(currentToken)) {
      setOrderActionError(
        error.message ||
        "Unable to record payment."
      );

      setOrderRevision(
        (previous) => previous + 1
      );
    }

  } finally {
    updating.current = false;

    if (mounted.current) {
      setUpdatingOrder("");
    }
  }
}

  // ========================================
  // ORDER STATISTICS
  // ========================================

  const activeOrders = orders.filter(
    (order) =>
      ACTIVE_STATUSES.includes(order.orderStatus)
  );

  const deliveredOrders = orders.filter(
    (order) => order.orderStatus === "delivered"
  );

  const cancelledOrders = orders.filter(
    (order) => order.orderStatus === "cancelled"
  );

  const paidOrders = orders.filter(
    (order) =>
      order.paymentStatus === "paid" &&
      order.orderStatus !== "cancelled"
  );

  const collectedRevenue =
    paidOrders.reduce(
      (sum, order) =>
        sum +
        Math.round(
          Number(order.totalAmount || 0) * 100
        ),
      0
    ) / 100;

  // ========================================
  // ADMIN DASHBOARD DESIGN
  // ========================================

  return (
    <div className="c7-admin">

      {/* ========================================
          ADMIN SIDEBAR
      ========================================= */}

      <aside className="c7-sidebar">

        <div className="c7-brand">

          <div className="c7-brand-symbol">
            7
          </div>

          <div>
            <strong>CLUB 7</strong>
            <small>STORE / ADMIN</small>
          </div>

        </div>

        {/* ADD JERSEY BUTTON */}

        <button
          type="button"
          className="c7-new-drop"
          onClick={openAddJersey}
        >
          <Icon name="add_circle" />

          Add Jersey
        </button>

        {/* THREE ADMIN NAVIGATION SECTIONS */}

        <nav className="c7-navigation">

          {menu.map((item) => (
            <button
              type="button"
              key={item.label}
              className={
                section === item.label
                  ? "c7-nav-item active"
                  : "c7-nav-item"
              }
              aria-current={
                section === item.label
                  ? "page"
                  : undefined
              }
              onClick={() =>
                openSection(item.label)
              }
            >
              <Icon name={item.icon} />

              <span>{item.label}</span>

              {section === item.label && (
                <span className="c7-active-dot" />
              )}

            </button>
          ))}

        </nav>

        {/* SIDEBAR BOTTOM */}

        <div className="c7-sidebar-bottom">

          <div className="c7-system-status">

            <Icon name="sensors" />

            <span>System Status</span>

            <strong>
              {productError || ordersError
                ? "CHECK"
                : loading || ordersLoading
                  ? "LOADING"
                  : "ONLINE"}
            </strong>

          </div>

          {/* ADMIN PROFILE */}

          <div className="c7-admin-profile">

            <Icon name="shield_person" />

            <div>

              <strong>
                {user?.name || "Club 7 Admin"}
              </strong>

              <small>Administrator</small>

            </div>

          </div>

          {/* ADMIN LOGOUT */}

          <button
            type="button"
            className="c7-logout"
            onClick={handleLogout}
          >
            <Icon name="logout" />

            Logout
          </button>

        </div>

      </aside>

      {/* ========================================
          MAIN DASHBOARD
      ========================================= */}

      <main className="c7-main">

        {/* TOP BAR */}

        <header className="c7-topbar">

          <div className="c7-search">

            <Icon name="search" />

            <span>
              CLUB 7 / ADMIN TERMINAL
            </span>

          </div>

          <div className="c7-vault-status">

            <span className="c7-green-dot" />

            VAULT NODE 01

            <span className="c7-muted">

              | {
                productError || ordersError
                  ? "CHECK CONNECTION"
                  : loading || ordersLoading
                    ? "LOADING"
                    : "ONLINE"
              }

            </span>

          </div>

          <div className="c7-top-actions">

            <button
              type="button"
              onClick={() => navigate("/home")}
            >
              <Icon name="storefront" />

              View Store
            </button>

            <button
              type="button"
              className="c7-gold-button"
              onClick={() =>
                openSection("Inventory & Vault Stock")
              }
            >
              <Icon name="add" />

              MANAGE STOCK
            </button>

          </div>

        </header>

        {/* DASHBOARD CONTENT */}

        <div className="c7-content">

          <div className="c7-eyebrow">

            <Icon name="verified" />

            EXECUTIVE TERMINAL · MASTER DOSSIER

          </div>

          {/* PAGE HEADING */}

          <div className="c7-page-heading">

            <div>

              <h1>
                {section === "Overview"
                  ? "VAULT OPERATIONS & ORDER CENTRAL"
                  : section.toUpperCase()}
              </h1>

              <p>
                Club 7 Store · Executive management
                and authenticated operations.
              </p>

            </div>

            <div className="c7-security">

              <Icon name="lock" />

              ADMIN ACCESS ACTIVE

            </div>

          </div>

          {/* ERROR MESSAGE */}

          {(error || productError) && (
            <div
              className="c7-error"
              role="alert"
            >
              {error || productError}
            </div>
          )}

          {/* ========================================
              EDIT JERSEY
          ========================================= */}

          {editingProduct ? (

            <EditJersey
              key={editingProduct._id}
              product={editingProduct}

              onCancel={() =>
                setEditingProduct(null)
              }

              onUpdated={(updatedProduct) => {
                if (!hasAdminSession()) {
                  return;
                }

                setProducts((previous) =>
                  previous.map((product) =>
                    product._id === updatedProduct._id
                      ? updatedProduct
                      : product
                  )
                );

                setEditingProduct(null);

                setSection("Inventory & Vault Stock");
              }}
            />

          ) : showAddJersey ? (

            /* ========================================
               ADD JERSEY
            ========================================= */

            <AddJersey
              onCancel={() =>
                setShowAddJersey(false)
              }

              onCreated={(product) => {
                if (!hasAdminSession()) {
                  return;
                }

                setProducts((previous) => [
                  product,
                  ...previous,
                ]);

                setShowAddJersey(false);

                setSection("Inventory & Vault Stock");
              }}
            />

          ) : section === "Overview" ? (

            /* ========================================
               OVERVIEW DASHBOARD
            ========================================= */

            <>

              {/* LIVE DASHBOARD STATISTICS */}

              <div className="c7-stats">

                <Stat
                  label="COLLECTED REVENUE"
                  value={
                    ordersLoading
                      ? "..."
                      : ordersError
                        ? "—"
                        : money(collectedRevenue)
                  }
                  sub={`${paidOrders.length} paid orders`}
                  icon="payments"
                />

                <Stat
                  label="ACTIVE VAULT ORDERS"
                  value={
                    ordersLoading
                      ? "..."
                      : ordersError
                        ? "—"
                        : activeOrders.length
                  }
                  sub="Pending, confirmed or in transit"
                  icon="order_approve"
                />

                <Stat
                  label="TOTAL VAULT INVENTORY"
                  value={
                    loading
                      ? "..."
                      : productError
                        ? "—"
                        : totalStock.toLocaleString()
                  }
                  sub={`${activeProducts.length} active products`}
                  icon="verified"
                />

                <Stat
                  label="FEATURED JERSEYS"
                  value={
                    loading
                      ? "..."
                      : productError
                        ? "—"
                        : featured.length
                  }
                  sub="Selected for promotion"
                  icon="stars"
                />

              </div>

              {/* ========================================
                  RECENT ORDER ACTIVITY
              ========================================= */}

              <section className="c7-panel c7-ord-overview">

                <div className="c7-panel-heading">

                  <div>

                    <h2>RECENT ORDER ACTIVITY</h2>

                    <p>
                      Live customer orders stored in MongoDB.
                    </p>

                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      openSection("Orders & Fulfillment")
                    }
                  >
                    Manage Orders
                  </button>

                </div>

                {ordersLoading ? (

                  <div className="c7-empty">
                    Loading orders...
                  </div>

                ) : ordersError ? (

                  <div className="c7-empty">

                    <p>{ordersError}</p>

                    <button
                      type="button"
                      className="c7-ord-button"
                      onClick={refreshOrders}
                    >
                      TRY AGAIN
                    </button>

                  </div>

                ) : orders.length === 0 ? (

                  <div className="c7-empty">

                    <Icon name="receipt_long" />

                    <h3>No customer orders yet.</h3>

                  </div>

                ) : (

                  <div className="c7-ord-recent-list">

                    {orders.slice(0, 5).map((order) => (
                      <article
                        className="c7-ord-recent-item"
                        key={order._id}
                      >

                        <div>

                          <strong>
                            {order.orderNumber}
                          </strong>

                          <small>
                            {order.user?.name ||
                              order.shippingAddress?.name ||
                              "Customer"}

                            {" · "}

                            {formatDate(order.createdAt)}
                          </small>

                        </div>

                        <StatusBadge
                          status={order.orderStatus}
                        />

                        <strong>
                          {money(order.totalAmount)}
                        </strong>

                      </article>
                    ))}

                  </div>

                )}

              </section>

              {/* ========================================
                  INVENTORY GRID
              ========================================= */}

              <div className="c7-dashboard-grid">

                {/* REAL-TIME INVENTORY */}

                <section className="c7-panel">

                  <div className="c7-panel-heading">

                    <div>

                      <h2>
                        REAL-TIME VAULT INVENTORY
                      </h2>

                      <p>
                        Live products stored in MongoDB
                      </p>

                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        openSection("Inventory & Vault Stock")
                      }
                    >
                      View Inventory
                    </button>

                  </div>

                  {loading ? (

                    <p className="c7-empty">
                      Loading products...
                    </p>

                  ) : productError ? (

                    <div className="c7-empty">

                      <Icon name="warning" />

                      <p>
                        Unable to display inventory.
                      </p>

                    </div>

                  ) : activeProducts.length === 0 ? (

                    <div className="c7-empty">

                      <Icon name="inventory_2" />

                      <h3>No active jerseys</h3>

                      <p>
                        Add or activate jerseys using
                        Inventory management.
                      </p>

                    </div>

                  ) : (

                    <div className="c7-product-list">

                      {activeProducts
                        .slice(0, 6)
                        .map((product) => (

                          <div
                            className="c7-product"
                            key={product._id}
                          >

                            <img
                              src={imageUrl(product.image)}
                              alt={product.name}
                            />

                            <div className="c7-product-details">

                              <strong>
                                {product.name}
                              </strong>

                              <small>
                                {product.team} · {product.category}
                              </small>

                            </div>

                            <div className="c7-product-price">

                              <strong>
                                {money(product.price)}
                              </strong>

                              <small>
                                {product.stock} in stock
                              </small>

                            </div>

                          </div>

                        ))}

                    </div>

                  )}

                </section>

                {/* RIGHT COLUMN */}

                <div className="c7-right-column">

                  {/* FEATURED JERSEYS */}

                  <section className="c7-panel">

                    <div className="c7-eyebrow">

                      <Icon name="bolt" />

                      FEATURED COLLECTION

                    </div>

                    <h2>FEATURED JERSEYS</h2>

                    <p>
                      Products selected for promotion.
                    </p>

                    {loading ? (

                      <div className="c7-empty">
                        Loading featured jerseys...
                      </div>

                    ) : productError ? (

                      <div className="c7-empty">
                        Featured jerseys unavailable.
                      </div>

                    ) : featured.length === 0 ? (

                      <div className="c7-empty">
                        No featured jerseys yet.
                      </div>

                    ) : (

                      featured
                        .slice(0, 3)
                        .map((product) => (

                          <div
                            className="c7-featured"
                            key={product._id}
                          >

                            <strong>
                              {product.name}
                            </strong>

                            <span>
                              {money(product.price)}
                            </span>

                          </div>

                        ))

                    )}

                  </section>

                  {/* LOW STOCK ALERTS */}

                  <section className="c7-panel">

                    <div className="c7-eyebrow">

                      <Icon name="warning" />

                      INVENTORY MONITOR

                    </div>

                    <h2>
                      LOW STOCK & SCARCITY ALERT
                    </h2>

                    <p>
                      Products with 5 or fewer units remaining.
                    </p>

                    {loading ? (

                      <div className="c7-empty">
                        Checking stock levels...
                      </div>

                    ) : productError ? (

                      <div className="c7-empty">
                        Stock status unavailable.
                      </div>

                    ) : lowStock.length === 0 ? (

                      <div className="c7-empty">
                        No low-stock alerts.
                      </div>

                    ) : (

                      lowStock.map((product) => (

                        <div
                          className="c7-stock-alert"
                          key={product._id}
                        >

                          <strong>
                            {product.name}
                          </strong>

                          <span>
                            {product.stock} left
                          </span>

                        </div>

                      ))

                    )}

                  </section>

                </div>

              </div>

            </>

          ) : section === "Inventory & Vault Stock" ? (

            /* ========================================
               INVENTORY MANAGEMENT
            ========================================= */

            <Inventory
              products={products}
              loading={loading}

              onAdd={openAddJersey}

              onEdit={(product) => {
                setShowAddJersey(false);
                setEditingProduct(product);
              }}

              onDelete={handleDelete}
            />

          ) : section === "Orders & Fulfillment" ? (

            /* ========================================
               ORDERS AND FULFILLMENT
            ========================================= */

            <AdminOrders
              key={token}
              orders={orders}
              loading={ordersLoading}
              error={ordersError}
              actionError={orderActionError}
              notice={orderNotice}
              updatingOrder={updatingOrder}
              activeCount={activeOrders.length}
              deliveredCount={deliveredOrders.length}
              cancelledCount={cancelledOrders.length}
              onRefresh={refreshOrders}
              onUpdate={handleUpdateOrder}
              onMarkPaid={handleMarkPaid}
            />

          ) : null}

        </div>

        {/* ========================================
            ADMIN FOOTER
        ========================================= */}

        <footer className="c7-footer">

          <span>

            <Icon name="verified_user" />

            CLUB 7 ADMIN TERMINAL

          </span>

          <span>

            CONFIDENTIAL · PRIVILEGED ACCESS

          </span>

        </footer>

      </main>

    </div>
  );
}

// ========================================
// STATISTICS CARD COMPONENT
// ========================================

function Stat({
  label,
  value,
  sub,
  icon,
}) {
  return (
    <div className="c7-stat">

      <div className="c7-stat-top">

        <span>{label}</span>

        <Icon name={icon} />

      </div>

      <strong>{value}</strong>

      <small>{sub}</small>

    </div>
  );
}

// ========================================
// ORDER STATUS BADGE
// ========================================

function StatusBadge({ status }) {
  const validStatus = Object.hasOwn(
    STATUS_LABELS,
    status
  )
    ? status
    : "unknown";

  return (
    <span
      className={
        `c7-ord-status c7-ord-status-${validStatus}`
      }
    >

      <span className="c7-ord-status-dot" />

      {STATUS_LABELS[validStatus] || "Unknown"}

    </span>
  );
}

// ========================================
// ADMIN ORDER MANAGEMENT SECTION
// ========================================

function AdminOrders({
  orders,
  loading,
  error,
  actionError,
  notice,
  updatingOrder,
  activeCount,
  deliveredCount,
  cancelledCount,
  onRefresh,
  onUpdate,
  onMarkPaid,
}) {
  const [search, setSearch] =
    useState("");

  const [filter, setFilter] =
    useState("all");

  const query = search.trim().toLowerCase();

  // ========================================
  // SEARCH AND FILTER ORDERS
  // ========================================

  const filteredOrders = orders.filter((order) => {
    const matchesStatus =
      filter === "all" ||
      order.orderStatus === filter;

    const matchesSearch = [
      order.orderNumber,
      order.user?.name,
      order.user?.email,
      order.shippingAddress?.name,
      order.shippingAddress?.email,
      order.trackingNumber,

      ...(order.items || []).map(
        (item) => item.name
      ),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(query);

    return matchesStatus && matchesSearch;
  });

  const statValue = (value) =>
    loading
      ? "..."
      : error
        ? "—"
        : value;

  return (
    <div className="c7-ord-page">

      {/* ========================================
          ORDER STATISTICS
      ========================================= */}

      <div className="c7-stats">

        <Stat
          label="TOTAL ORDERS"
          value={statValue(orders.length)}
          sub="Complete order history"
          icon="receipt_long"
        />

        <Stat
          label="IN PROGRESS"
          value={statValue(activeCount)}
          sub="Active customer orders"
          icon="local_shipping"
        />

        <Stat
          label="DELIVERED"
          value={statValue(deliveredCount)}
          sub="Completed deliveries"
          icon="task_alt"
        />

        <Stat
          label="CANCELLED"
          value={statValue(cancelledCount)}
          sub="Cancelled customer orders"
          icon="cancel"
        />

      </div>

      {/* ========================================
          ORDER TOOLBAR
      ========================================= */}

      <div className="c7-ord-toolbar">

        <div>

          <h2>ORDER CENTRAL</h2>

          <p>
            Manage customer orders and fulfillment.
          </p>

        </div>

        <button
          type="button"
          className="c7-ord-button"
          disabled={loading || Boolean(updatingOrder)}
          onClick={onRefresh}
        >
          <Icon name="refresh" />

          REFRESH ORDERS
        </button>

      </div>

      {/* ========================================
          ORDER SEARCH AND FILTERS
      ========================================= */}

      <div className="c7-ord-filters">

        <div className="c7-ord-search">

          <Icon name="search" />

          <input
            type="search"
            placeholder="Search order, customer or jersey..."
            aria-label="Search customer orders"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

        </div>

        <select
          value={filter}
          aria-label="Filter by order status"
          onChange={(event) =>
            setFilter(event.target.value)
          }
        >

          <option value="all">
            All Statuses
          </option>

          {Object.entries(STATUS_LABELS).map(
            ([value, label]) => (

              <option
                key={value}
                value={value}
              >
                {label}
              </option>

            )
          )}

        </select>

      </div>

      {/* SUCCESS MESSAGE */}

      {notice && (
        <div
          className="c7-ord-notice"
          role="status"
        >
          <Icon name="check_circle" />

          {notice}
        </div>
      )}

      {/* ERROR MESSAGE */}

      {actionError && (
        <div
          className="c7-error"
          role="alert"
        >
          {actionError}
        </div>
      )}

      {/* ========================================
          ORDER RESULTS
      ========================================= */}

      {loading ? (

        <div
          className="c7-panel c7-empty"
          role="status"
        >

          <Icon name="hourglass_top" />

          <h3>Loading customer orders...</h3>

        </div>

      ) : error ? (

        <div
          className="c7-panel c7-empty"
          role="alert"
        >

          <Icon name="error" />

          <h3>Unable to load orders</h3>

          <p>{error}</p>

          <button
            type="button"
            className="c7-ord-button"
            onClick={onRefresh}
          >
            TRY AGAIN
          </button>

        </div>

      ) : filteredOrders.length === 0 ? (

        <div className="c7-panel c7-empty">

          <Icon name="receipt_long" />

          <h3>
            {orders.length === 0
              ? "No orders yet."
              : "No matching orders."}
          </h3>

          <p>
            {orders.length === 0
              ? "Customer orders will appear here."
              : "Try changing your search or status filter."}
          </p>

          {orders.length > 0 && (

            <button
              type="button"
              className="c7-ord-button"
              onClick={() => {
                setSearch("");
                setFilter("all");
              }}
            >
              RESET FILTERS
            </button>

          )}

        </div>

      ) : (

        <>

          <p className="c7-ord-result-count">

            Showing {filteredOrders.length} of{" "}
            {orders.length} orders

          </p>

          <div className="c7-ord-list">

            {filteredOrders.map((order) => (

              <AdminOrderCard
                key={[
                  order._id,
                  order.orderStatus,
                  order.trackingNumber,
                ].join(":")}

                order={order}

                busy={Boolean(updatingOrder)}

                saving={
                  updatingOrder === order._id
                }

                onUpdate={onUpdate}
                onMarkPaid={onMarkPaid}
              />

            ))}

          </div>

        </>

      )}

    </div>
  );
}

// ========================================
// INDIVIDUAL ADMIN ORDER CARD
// ========================================

function AdminOrderCard({
  order,
  busy,
  saving,
  onUpdate,
  onMarkPaid,
}) {
  const [nextStatus, setNextStatus] =
    useState(order.orderStatus);

  const [trackingNumber, setTrackingNumber] =
    useState(order.trackingNumber || "");

  const [expanded, setExpanded] =
    useState(false);

  const shipping = order.shippingAddress || {};

  const items = Array.isArray(order.items)
    ? order.items
    : [];

  // ========================================
  // VALID ORDER STATUS TRANSITIONS
  // ========================================

  const allowedStatuses = [
    order.orderStatus,

    ...(STATUS_TRANSITIONS[order.orderStatus] || []),
  ].filter(
    (status) =>
      status !== "cancelled" ||
      order.paymentStatus !== "paid" ||
      order.orderStatus === "cancelled"
  );

  const isTerminal = [
    "delivered",
    "cancelled",
  ].includes(order.orderStatus);

  const trackingEditable = [
    "processing",
    "shipped",
  ].includes(nextStatus);

  const hasChanges =
    nextStatus !== order.orderStatus ||
    (
      trackingEditable &&
      trackingNumber.trim() !==
        (order.trackingNumber || "")
    );

  const totalQuantity = items.reduce(
    (sum, item) =>
      sum + Number(item.quantity || 0),
    0
  );

  return (
    <article className="c7-ord-card">

      {/* ========================================
          ORDER HEADER
      ========================================= */}

      <div className="c7-ord-card-header">

        <div>

          <small>ORDER REFERENCE</small>

          <h3>{order.orderNumber}</h3>

          <p>
            Placed on {formatDate(order.createdAt)}
          </p>

        </div>

        <StatusBadge
          status={order.orderStatus}
        />

      </div>

      {/* ========================================
          ORDER SUMMARY
      ========================================= */}

      <div className="c7-ord-summary-grid">

        {/* CUSTOMER */}

        <div>

          <small>CUSTOMER</small>

          <strong>
            {order.user?.name ||
              shipping.name ||
              "Not available"}
          </strong>

          <p>
            {order.user?.email || shipping.email}
          </p>

        </div>

        {/* ORDER ITEMS */}

        <div>

          <small>ORDER ITEMS</small>

          <strong>
            {totalQuantity}{" "}
            {totalQuantity === 1
              ? "Jersey"
              : "Jerseys"}
          </strong>

          <p>
            {shipping.city}, {shipping.state}
          </p>

        </div>

        {/* PAYMENT METHOD */}

        <div>

          <small>PAYMENT METHOD</small>

          <strong>
            {order.paymentMethod === "cod"
              ? "Cash on Delivery"
              : order.paymentMethod === "online"
                ? "Online Payment"
                : "Not available"}
          </strong>

          <p
            className={
              order.paymentStatus === "paid"
                ? "c7-ord-payment-paid"
                : "c7-ord-payment-pending"
            }
          >
            Payment: {order.paymentStatus || "Unknown"}
          </p>

        </div>

        {/* ORDER TOTAL */}

        <div>

          <small>ORDER TOTAL</small>

          <strong className="c7-ord-total">
            {money(order.totalAmount)}
          </strong>

        </div>

      </div>

      {/* ========================================
          ORDER DETAILS TOGGLE
      ========================================= */}

      <button
        type="button"
        className="c7-ord-details-toggle"
        aria-expanded={expanded}
        onClick={() =>
          setExpanded((previous) => !previous)
        }
      >

        <Icon name="receipt_long" />

        {expanded
          ? "HIDE ORDER DETAILS"
          : "VIEW ORDER DETAILS"}

        <Icon
          name={
            expanded
              ? "expand_less"
              : "expand_more"
          }
        />

      </button>

      {/* ========================================
          EXPANDED ORDER DETAILS
      ========================================= */}

      {expanded && (

        <div className="c7-ord-expanded">

          <h4>ORDERED JERSEYS</h4>

          {items.map((item, index) => (

            <div
              className="c7-ord-product"
              key={`${item.productId}-${item.size}-${index}`}
            >

              {item.image ? (

                <img
                  src={imageUrl(item.image)}
                  alt={item.name}
                  loading="lazy"
                />

              ) : (

                <div className="c7-ord-placeholder">

                  <Icon name="checkroom" />

                </div>

              )}

              <div>

                <strong>{item.name}</strong>

                <small>{item.team}</small>

                <p>
                  Size: {item.size} · Qty: {item.quantity}
                </p>

              </div>

              <strong>
                {money(
                  Number(item.price) *
                  Number(item.quantity)
                )}
              </strong>

            </div>

          ))}

          {/* DELIVERY ADDRESS */}

          <div className="c7-ord-address">

            <h4>DELIVERY ADDRESS</h4>

            <strong>{shipping.name}</strong>

            <p>{shipping.address}</p>

            {shipping.landmark && (

              <p>
                Landmark: {shipping.landmark}
              </p>

            )}

            <p>
              {shipping.city}, {shipping.state}{" "}
              {shipping.pincode}
            </p>

            <p>{shipping.country}</p>

            <p>Phone: {shipping.phone}</p>

            <p>Email: {shipping.email}</p>

          </div>

          {/* ORDER PRICE INFORMATION */}

          <div className="c7-ord-price-details">

            <div>

              <span>Subtotal</span>

              <strong>
                {money(order.subtotal)}
              </strong>

            </div>

            <div>

              <span>Shipping</span>

              <strong>
                {money(order.shippingCharge)}
              </strong>

            </div>

            <div>

              <span>Total</span>

              <strong>
                {money(order.totalAmount)}
              </strong>

            </div>

          </div>

        </div>

      )}

      {/* ========================================
          TRACKING NUMBER
      ========================================= */}

      {order.trackingNumber && (

        <div className="c7-ord-tracking-display">

          <Icon name="local_shipping" />

          <span>

            Tracking Number:{" "}

            <strong>
              {order.trackingNumber}
            </strong>

          </span>

        </div>

      )}

      {/* ========================================
          ADMIN FULFILLMENT CONTROLS
      ========================================= */}

      {isTerminal ? (

        <div className="c7-ord-terminal">

          <Icon
            name={
              order.orderStatus === "delivered"
                ? "check_circle"
                : "cancel"
            }
          />

          <span>

            {order.orderStatus === "delivered"
              ? `Delivered on ${formatDate(order.deliveredAt)}`
              : `Cancelled on ${formatDate(order.cancelledAt)}`}

          </span>

        </div>

      ) : (

        <form
          className="c7-ord-update-form"
          aria-busy={saving}
          onSubmit={(event) => {
            event.preventDefault();

            if (busy || !hasChanges) return;

            onUpdate(
              order,
              nextStatus,
              trackingNumber
            );
          }}
        >

          {/* ORDER STATUS */}

          <label>

            UPDATE ORDER STATUS

            <select
              value={nextStatus}
              disabled={busy}
              onChange={(event) =>
                setNextStatus(event.target.value)
              }
            >

              {allowedStatuses.map((status) => (

                <option
                  key={status}
                  value={status}
                >
                  {STATUS_LABELS[status] || status}
                </option>

              ))}

            </select>

          </label>

          {/* SHIPMENT TRACKING NUMBER */}

          <label>

            SHIPMENT TRACKING NUMBER

            <input
              type="text"
              value={trackingNumber}
              placeholder="Enter tracking number"
              maxLength={120}
              disabled={!trackingEditable || busy}
              onChange={(event) =>
                setTrackingNumber(event.target.value)
              }
            />

          </label>

          {/* SAVE ORDER UPDATE */}

          <button
            type="submit"
            className="c7-ord-save"
            disabled={busy || !hasChanges}
          >

            <Icon name="save" />

            {saving
              ? "UPDATING..."
              : "SAVE UPDATE"}

          </button>

        </form>

      )}


      {/* ========================================
    COD PAYMENT CONFIRMATION
========================================= */}

{order.paymentMethod === "cod" &&
  order.orderStatus === "delivered" &&
  order.paymentStatus === "pending" && (

    <div className="c7-ord-terminal">

      <button
        type="button"
        className="c7-ord-button"
        disabled={busy}
        onClick={() => onMarkPaid(order)}
      >
        <Icon name="payments" />

        {saving
          ? "RECORDING PAYMENT..."
          : "CONFIRM PAYMENT RECEIVED"}

      </button>

    </div>

)}

{order.paymentStatus === "paid" &&
  order.paidAt && (

    <div className="c7-ord-terminal">

      <Icon name="check_circle" />

      <span className="c7-ord-payment-paid">

        Payment received on{" "}
        {formatDate(order.paidAt)}

      </span>

    </div>

)}

      {/* CUSTOMER EMAIL NOTIFICATION */}

      <small className="c7-ord-email-note">

        <Icon name="mail" />

        Customers are notified by email
        when their order status changes.

      </small>

    </article>
  );
}