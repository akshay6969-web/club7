import React, { useState } from "react";

import "../style/AdminInsights.css";

// ========================================
// CONFIGURATION
// ========================================

const API = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const STATUS_LABELS = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

// ========================================
// HELPER FUNCTIONS
// ========================================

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

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function imageUrl(image) {
  if (!image) return "";

  if (/^https?:\/\//i.test(image)) {
    return image;
  }

  return `${API}/${image.replace(/^\/+/, "")}`;
}

function dateLabel(value) {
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

// ========================================
// STATISTICS CARD
// ========================================

function Metric({ label, value, description, icon }) {
  return (
    <article className="ai-metric">

      <div className="ai-metric-heading">

        <span>{label}</span>

        <Icon name={icon} />

      </div>

      <strong>{value}</strong>

      <small>{description}</small>

    </article>
  );
}

// ========================================
// EMPTY / LOADING STATE
// ========================================

function EmptyState({
  icon = "inventory_2",
  title,
  description,
}) {
  return (
    <div className="ai-empty">

      <Icon name={icon} />

      <h3>{title}</h3>

      {description && (
        <p>{description}</p>
      )}

    </div>
  );
}

// ========================================
// DROP MANAGEMENT
// ========================================

export function DropManagement({
  products = [],
  loading,
  error,
  onAdd,
  onEdit,
  onRefresh,
}) {
  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState("all");

  const [sort, setSort] = useState("newest");

  const activeProducts = products.filter(
    (product) => product.isActive
  );

  const featuredProducts = activeProducts.filter(
    (product) => product.isFeatured
  );

  const inactiveProducts = products.filter(
    (product) => !product.isActive
  );

  const soldOutProducts = activeProducts.filter(
    (product) => Number(product.stock) <= 0
  );

  const query = search.trim().toLowerCase();

  // ========================================
  // SEARCH AND FILTER DROPS
  // ========================================

  const filteredProducts = products.filter(
    (product) => {

      const matchesSearch = [
        product.name,
        product.team,
        product.category,
        product.teamType,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query);

      let matchesFilter = true;

      if (filter === "featured") {
        matchesFilter =
          product.isActive &&
          product.isFeatured;
      }

      if (filter === "active") {
        matchesFilter = product.isActive;
      }

      if (filter === "inactive") {
        matchesFilter = !product.isActive;
      }

      if (filter === "sold-out") {
        matchesFilter =
          product.isActive &&
          Number(product.stock) <= 0;
      }

      return matchesSearch && matchesFilter;
    }
  );

  // ========================================
  // SORT DROPS
  // ========================================

  const visibleProducts = [...filteredProducts].sort(
    (a, b) => {
      if (sort === "price-low") {
        return Number(a.price) - Number(b.price);
      }

      if (sort === "price-high") {
        return Number(b.price) - Number(a.price);
      }

      if (sort === "stock") {
        return Number(a.stock) - Number(b.stock);
      }

      if (sort === "name") {
        return String(a.name || "").localeCompare(
          String(b.name || "")
        );
      }

      return (
        (Date.parse(b.createdAt) || 0) -
        (Date.parse(a.createdAt) || 0)
      );
    }
  );

  const metricValue = (value) =>
    loading ? "..." : error ? "—" : value;

  return (
    <div className="ai-page">

      {/* PAGE HEADING */}

      <div className="ai-heading">

        <div>

          <span className="ai-eyebrow">
            CLUB 7 / DROP OPERATIONS
          </span>

          <h2>
            CONTROL THE <em>DROP.</em>
          </h2>

          <p>
            Manage featured jerseys, product visibility
            and upcoming collection releases.
          </p>

        </div>

        <div className="ai-actions">

          <button
            type="button"
            className="ai-outline-button"
            onClick={onRefresh}
            disabled={loading}
          >
            <Icon name="refresh" />

            REFRESH

          </button>

          <button
            type="button"
            className="ai-gold-button"
            onClick={onAdd}
          >
            <Icon name="add_circle" />

            CREATE NEW DROP

          </button>

        </div>

      </div>

      {/* DROP STATISTICS */}

      <div className="ai-metrics">

        <Metric
          label="FEATURED DROPS"
          value={metricValue(featuredProducts.length)}
          description="Active promotional jerseys"
          icon="stars"
        />

        <Metric
          label="ACTIVE PRODUCTS"
          value={metricValue(activeProducts.length)}
          description="Visible in the store"
          icon="visibility"
        />

        <Metric
          label="INACTIVE PRODUCTS"
          value={metricValue(inactiveProducts.length)}
          description="Hidden from customers"
          icon="visibility_off"
        />

        <Metric
          label="SOLD OUT"
          value={metricValue(soldOutProducts.length)}
          description="Active drops without stock"
          icon="inventory_2"
        />

      </div>

      {/* INFORMATION */}

      <div className="ai-info">

        <Icon name="info" />

        <span>
          Use Manage Drop to change a jersey's featured
          status, price, stock or visibility through
          the existing product editor.
        </span>

      </div>

      {/* FILTER CONTROLS */}

      <div className="ai-controls">

        <div className="ai-search">

          <Icon name="search" />

          <input
            type="search"
            value={search}
            placeholder="Search jerseys, clubs or collections..."
            aria-label="Search drops"
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

        </div>

        <select
          value={filter}
          aria-label="Filter drops"
          onChange={(event) =>
            setFilter(event.target.value)
          }
        >
          <option value="all">
            All Products
          </option>

          <option value="featured">
            Featured Drops
          </option>

          <option value="active">
            Active Products
          </option>

          <option value="inactive">
            Inactive Products
          </option>

          <option value="sold-out">
            Sold Out
          </option>

        </select>

        <select
          value={sort}
          aria-label="Sort drops"
          onChange={(event) =>
            setSort(event.target.value)
          }
        >
          <option value="newest">
            Newest First
          </option>

          <option value="price-low">
            Price: Low to High
          </option>

          <option value="price-high">
            Price: High to Low
          </option>

          <option value="stock">
            Lowest Stock
          </option>

          <option value="name">
            Name: A to Z
          </option>

        </select>

      </div>

      {/* PRODUCT RESULTS */}

      {loading ? (

        <EmptyState
          icon="hourglass_top"
          title="LOADING DROPS..."
          description="Retrieving your football collections."
        />

      ) : error ? (

        <div role="alert">

          <EmptyState
            icon="error"
            title="UNABLE TO LOAD DROPS"
            description={error}
          />

          <button
            type="button"
            className="ai-outline-button"
            onClick={onRefresh}
          >
            TRY AGAIN
          </button>

        </div>

      ) : visibleProducts.length === 0 ? (

        <EmptyState
          title="NO MATCHING DROPS"
          description="Add a jersey or change your filters."
        />

      ) : (

        <>

          <p className="ai-result-count">

            SHOWING {visibleProducts.length} OF{" "}
            {products.length} PRODUCTS

          </p>

          <div className="ai-drop-grid">

            {visibleProducts.map((product) => (
              <DropCard
                key={product._id}
                product={product}
                onEdit={onEdit}
              />
            ))}

          </div>

        </>

      )}

    </div>
  );
}

// ========================================
// INDIVIDUAL DROP CARD
// ========================================

function DropCard({ product, onEdit }) {
  const [imageFailed, setImageFailed] =
    useState(false);

  const stock = Number(product.stock) || 0;

  return (
    <article className="ai-drop-card">

      <div className="ai-drop-image">

        {product.image && !imageFailed ? (

          <img
            src={imageUrl(product.image)}
            alt={product.name}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />

        ) : (

          <div className="ai-image-placeholder">
            <Icon name="checkroom" />
          </div>

        )}

        {product.isFeatured && (
          <span className="ai-featured-badge">
            <Icon name="star" />
            FEATURED
          </span>
        )}

        <span
          className={`ai-visibility-badge ${
            product.isActive
              ? "ai-visible"
              : "ai-hidden"
          }`}
        >
          {product.isActive
            ? "ACTIVE"
            : "INACTIVE"}
        </span>

      </div>

      <div className="ai-drop-content">

        <span className="ai-category">
          {product.category || "Jersey"}
        </span>

        <h3>{product.name}</h3>

        <p>{product.team}</p>

        <div className="ai-drop-price">

          <strong>{money(product.price)}</strong>

          <span
            className={
              stock <= 0
                ? "ai-danger-text"
                : stock <= 5
                  ? "ai-warning-text"
                  : "ai-success-text"
            }
          >
            {stock <= 0
              ? "Sold Out"
              : `${stock} in stock`}
          </span>

        </div>

        <div className="ai-drop-date">

          <Icon name="calendar_today" />

          Created: {dateLabel(product.createdAt)}

        </div>

        <button
          type="button"
          className="ai-outline-button ai-full-button"
          onClick={() => onEdit(product)}
        >
          <Icon name="edit" />

          MANAGE DROP

        </button>

      </div>

    </article>
  );
}

// ========================================
// ANALYTICS DASHBOARD
// ========================================

export function AdminAnalytics({
  orders = [],
  products = [],
  loading,
  error,
  productLoading,
  productError,
  onRefresh,
}) {
  const [period, setPeriod] = useState("all");

  // ========================================
  // DATE RANGE FILTER
  // ========================================

  // Date filters use Indian calendar days.

  function indianDateKey(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: "Asia/Kolkata",
    }).format(date);
  }

  const today = indianDateKey(new Date());

  const cutoff = new Date(
    `${today}T00:00:00+05:30`
  );

  if (period !== "all") {
    cutoff.setUTCDate(
      cutoff.getUTCDate() -
      (Number(period) - 1)
    );
  }

  const filteredOrders = orders.filter((order) => {
    if (period === "all") return true;

    const createdAt = new Date(order.createdAt);

    return (
      !Number.isNaN(createdAt.getTime()) &&
      createdAt >= cutoff &&
      createdAt <= new Date()
    );
  });

  // ========================================
  // SALES METRICS
  // ========================================

  const validOrders = filteredOrders.filter(
    (order) => order.orderStatus !== "cancelled"
  );

  const paidOrders = validOrders.filter(
    (order) => order.paymentStatus === "paid"
  );

  const deliveredOrders = validOrders.filter(
    (order) => order.orderStatus === "delivered"
  );

  const cancelledOrders = filteredOrders.filter(
    (order) => order.orderStatus === "cancelled"
  );

  const shippingOrders = validOrders.filter(
    (order) => order.orderStatus === "shipped"
  );

  const totalOrderValue =
    validOrders.reduce(
      (sum, order) =>
        sum + Math.round(
          Number(order.totalAmount || 0) * 100
        ),
      0
    ) / 100;

  const paidOrderValue =
    paidOrders.reduce(
      (sum, order) =>
        sum + Math.round(
          Number(order.totalAmount || 0) * 100
        ),
      0
    ) / 100;

  const averageOrderValue =
    validOrders.length > 0
      ? totalOrderValue / validOrders.length
      : 0;

  const deliveryRate =
    validOrders.length > 0
      ? (
          deliveredOrders.length /
          validOrders.length
        ) * 100
      : null;

  const cancellationRate =
    filteredOrders.length > 0
      ? (
          cancelledOrders.length /
          filteredOrders.length
        ) * 100
      : null;

  // ========================================
  // BEST-SELLING JERSEYS
  // ========================================

  const productSales = new Map();

  let totalJerseysOrdered = 0;

  for (const order of validOrders) {
    for (const item of order.items || []) {
      const key = String(
        item.productId || item.name
      );

      const quantity =
        Number(item.quantity) || 0;

      const price =
        Number(item.price) || 0;

      const previous = productSales.get(key);

      totalJerseysOrdered += quantity;

      productSales.set(key, {
        name: item.name,

        team: item.team,

        image: item.image,

        quantity:
          (previous?.quantity || 0) +
          quantity,

        valuePaise:
          (previous?.valuePaise || 0) +
          Math.round(price * 100) * quantity,
      });
    }
  }

  const topProducts =
    [...productSales.entries()]
      .map(([id, product]) => ({
        id,
        ...product,
      }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

  // ========================================
  // ORDER STATUS BREAKDOWN
  // ========================================

  const statusCounts = Object.entries(
    STATUS_LABELS
  ).map(([status, label]) => ({
    status,
    label,

    count: filteredOrders.filter(
      (order) => order.orderStatus === status
    ).length,
  }));

  // ========================================
  // INVENTORY ANALYSIS
  // ========================================

  const activeProducts = products.filter(
    (product) => product.isActive
  );

  const totalStock = activeProducts.reduce(
    (sum, product) =>
      sum + Number(product.stock || 0),
    0
  );

  const lowStock = activeProducts.filter(
    (product) =>
      Number(product.stock) > 0 &&
      Number(product.stock) <= 5
  ).length;

  const soldOut = activeProducts.filter(
    (product) => Number(product.stock) <= 0
  ).length;

  const featured = activeProducts.filter(
    (product) => product.isFeatured
  ).length;

  const inventoryRetailValue =
    activeProducts.reduce(
      (sum, product) =>
        sum +
        Math.round(
          Number(product.price || 0) * 100
        ) *
        Number(product.stock || 0),
      0
    ) / 100;

  const metricValue = (value) =>
    loading ? "..." : error ? "—" : value;

  const inventoryValue = (value) =>
    productLoading
      ? "..."
      : productError
        ? "—"
        : value;

  return (
    <div className="ai-page">

      {/* ANALYTICS HEADING */}

      <div className="ai-heading">

        <div>

          <span className="ai-eyebrow">
            CLUB 7 / PERFORMANCE INTELLIGENCE
          </span>

          <h2>
            THE NUMBERS <em>GAME.</em>
          </h2>

          <p>
            Understand store performance, customer demand
            and inventory activity.
          </p>

        </div>

        <div className="ai-actions">

          <select
            className="ai-period-select"
            value={period}
            aria-label="Analytics period"
            onChange={(event) =>
              setPeriod(event.target.value)
            }
          >
            <option value="all">All Time</option>
            <option value="7">Last 7 Days</option>
            <option value="30">Last 30 Days</option>
            <option value="90">Last 90 Days</option>
          </select>

          <button
            type="button"
            className="ai-outline-button"
            onClick={onRefresh}
            disabled={loading || productLoading}
          >
            <Icon name="refresh" />

            REFRESH DATA

          </button>

        </div>

      </div>

      {/* SALES STATISTICS */}

      <div className="ai-metrics">

        <Metric
          label="PAID ORDER VALUE"
          value={metricValue(money(paidOrderValue))}
          description={`${paidOrders.length} recorded paid orders`}
          icon="payments"
        />

        <Metric
          label="TOTAL ORDER VALUE"
          value={metricValue(money(totalOrderValue))}
          description="Excluding cancelled orders"
          icon="shopping_bag"
        />

        <Metric
          label="JERSEYS ORDERED"
          value={metricValue(totalJerseysOrdered)}
          description="Excluding cancelled orders"
          icon="checkroom"
        />

        <Metric
          label="AVERAGE ORDER VALUE"
          value={metricValue(money(averageOrderValue))}
          description="Per non-cancelled order"
          icon="trending_up"
        />

      </div>

      <div className="ai-info">

        <Icon name="info" />

        <span>
          Paid order value counts only orders marked as
          paid in the database. Pending Cash on Delivery
          orders are included in total order value,
          not paid order value.
        </span>

      </div>

      {/* ORDER ANALYTICS */}

      {loading ? (

        <EmptyState
          icon="hourglass_top"
          title="CALCULATING ANALYTICS..."
        />

      ) : error ? (

        <div role="alert">

          <EmptyState
            icon="error"
            title="ANALYTICS UNAVAILABLE"
            description={error}
          />

        </div>

      ) : (

        <>

          <div className="ai-analysis-grid">

            {/* ORDER STATUS CHART */}

            <section className="ai-panel">

              <span className="ai-eyebrow">
                ORDER MONITOR
              </span>

              <h3>ORDER STATUS BREAKDOWN</h3>

              <p>
                {filteredOrders.length} orders within
                the selected period.
              </p>

              <div className="ai-chart">

                {statusCounts.map((item) => {

                  const percentage =
                    filteredOrders.length > 0
                      ? (
                          item.count /
                          filteredOrders.length
                        ) * 100
                      : 0;

                  return (
                    <div
                      className="ai-chart-row"
                      key={item.status}
                    >

                      <div className="ai-chart-label">

                        <span>{item.label}</span>

                        <strong>{item.count}</strong>

                      </div>

                      <div
                        className="ai-chart-track"
                        aria-hidden="true"
                      >

                        <div
                          className={
                            `ai-chart-fill ai-chart-${item.status}`
                          }
                          style={{
                            width: `${percentage}%`,
                          }}
                        />

                      </div>

                    </div>
                  );
                })}

              </div>

            </section>

            {/* FULFILLMENT PERFORMANCE */}

            <section className="ai-panel">

              <span className="ai-eyebrow">
                FULFILLMENT INTELLIGENCE
              </span>

              <h3>DELIVERY PERFORMANCE</h3>

              <div className="ai-performance">

                <span>DELIVERY COMPLETION RATE</span>

                <strong>
                  {deliveryRate === null
                    ? "—"
                    : `${deliveryRate.toFixed(1)}%`}
                </strong>

                <div className="ai-chart-track">

                  <div
                    className="ai-chart-fill ai-chart-delivered"
                    style={{
                      width: `${deliveryRate || 0}%`,
                    }}
                  />

                </div>

                <small>
                  {deliveredOrders.length} of{" "}
                  {validOrders.length} non-cancelled
                  orders delivered
                </small>

              </div>

              <div className="ai-performance-row">

                <span>Shipped orders</span>

                <strong>{shippingOrders.length}</strong>

              </div>

              <div className="ai-performance-row">

                <span>Cancelled orders</span>

                <strong>{cancelledOrders.length}</strong>

              </div>

              <div className="ai-performance-row">

                <span>Cancellation rate</span>

                <strong className="ai-danger-text">

                  {cancellationRate === null
                    ? "—"
                    : `${cancellationRate.toFixed(1)}%`}

                </strong>

              </div>

            </section>

          </div>

          {/* BEST-SELLING JERSEYS */}

          <section className="ai-panel">

            <span className="ai-eyebrow">
              CUSTOMER DEMAND
            </span>

            <h3>TOP ORDERED JERSEYS</h3>

            <p>
              Ranked by quantity ordered, excluding
              cancelled orders.
            </p>

            {topProducts.length === 0 ? (

              <EmptyState
                icon="monitoring"
                title="NO SALES DATA YET"
                description="Product rankings will appear after customers place orders."
              />

            ) : (

              <div className="ai-ranking">

                {topProducts.map((product, index) => (
                  <article
                    key={product.id}
                    className="ai-ranking-item"
                  >

                    <span className="ai-rank-number">

                      {String(index + 1).padStart(2, "0")}

                    </span>

                    {product.image ? (

                      <img
                        src={imageUrl(product.image)}
                        alt={product.name}
                        loading="lazy"
                      />

                    ) : (

                      <div className="ai-ranking-placeholder">
                        <Icon name="checkroom" />
                      </div>

                    )}

                    <div className="ai-ranking-info">

                      <strong>{product.name}</strong>

                      <small>{product.team}</small>

                    </div>

                    <div className="ai-ranking-sales">

                      <strong>

                        {product.quantity} ordered

                      </strong>

                      <small>

                        {money(product.valuePaise / 100)}

                      </small>

                    </div>

                  </article>
                ))}

              </div>

            )}

          </section>

        </>

      )}

      {/* INVENTORY ANALYTICS */}

      <section className="ai-panel">

        <span className="ai-eyebrow">
          INVENTORY INTELLIGENCE
        </span>

        <h3>VAULT STOCK ANALYSIS</h3>

        <p>
          Current inventory snapshot, independent
          of the selected order date range.
        </p>

        {productError && (
          <p role="alert" className="ai-danger-text">
            {productError}
          </p>
        )}

        <div className="ai-metrics">

          <Metric
            label="AVAILABLE STOCK"
            value={inventoryValue(totalStock)}
            description="Active product units"
            icon="inventory_2"
          />

          <Metric
            label="RETAIL STOCK VALUE"
            value={inventoryValue(money(inventoryRetailValue))}
            description="Stock quantity × retail price"
            icon="currency_rupee"
          />

          <Metric
            label="LOW STOCK"
            value={inventoryValue(lowStock)}
            description="Products with 1–5 units"
            icon="warning"
          />

          <Metric
            label="SOLD OUT"
            value={inventoryValue(soldOut)}
            description="Active products with zero stock"
            icon="inventory"
          />

        </div>

        <div className="ai-performance-row">

          <span>Featured products</span>

          <strong>{inventoryValue(featured)}</strong>

        </div>

        <div className="ai-performance-row">

          <span>Active product listings</span>

          <strong>
            {inventoryValue(activeProducts.length)}
          </strong>

        </div>

      </section>

    </div>
  );
}