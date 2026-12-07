import React, { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import { useCart } from "../Context/CartContext.jsx";
import { useWishlist } from "../Context/WishlistContext.jsx";

import "../style/TrainingCollection.css";

const API = "http://localhost:5000";

const SIZES = ["S", "M", "L", "XL", "XXL"];

const PRODUCTS_PER_PAGE = 12;

// ========================================
// PRICE FORMATTER
// ========================================

function money(value) {
  return `₹${Number(value).toLocaleString("en-IN")}`;
}

// ========================================
// TRAINING PRODUCT CARD
// ========================================

function TrainingProduct({ product, preferredSize }) {

  const { addToCart, cartItems } = useCart();

  const {
    isInWishlist,
    toggleWishlist,
    updating,
    loading: wishlistLoading,
  } = useWishlist();

  const isSaved = isInWishlist(product._id);

  const [wishlistMessage, setWishlistMessage] =
    useState("");

  const [selectedSize, setSelectedSize] =
    useState("");

  const [message, setMessage] = useState("");

  const size = selectedSize || preferredSize;

  // ========================================
  // WISHLIST HANDLER
  // ========================================

  async function handleWishlist() {

    setWishlistMessage("");

    try {

      const result = await toggleWishlist(product._id);

      if (result.success) {

        setWishlistMessage(
          isSaved
            ? "Removed from wishlist."
            : "Added to wishlist successfully!"
        );

      } else {

        setWishlistMessage(
          result.message || "Unable to update wishlist."
        );

      }

    } catch (err) {

      setWishlistMessage(
        err.message || "Something went wrong."
      );

    }

  }

  // ========================================
  // ADD TO CART HANDLER
  // ========================================

  function handleAddToCart() {

    if (!size) {

      setMessage("Please select your size.");

      return;

    }

    if (product.stock <= 0) {

      setMessage("This product is out of stock.");

      return;

    }

    const totalQuantity = cartItems
      .filter((item) => item.productId === product._id)
      .reduce((sum, item) => sum + item.quantity, 0);

    if (totalQuantity >= product.stock) {

      setMessage("Maximum available stock reached.");

      return;

    }

    addToCart(product, size);

    setMessage(`Size ${size} added to cart!`);

  }

  return (

    <article className="tc-product-card">

      {/* PRODUCT BADGE AND WISHLIST */}

      <div className="tc-product-top">

        <span className="tc-product-badge">

          {product.isFeatured
            ? "FEATURED"
            : "TRAINING KIT"}

        </span>

        <button
          type="button"
          className={`tc-wishlist ${
            isSaved ? "wishlist-saved" : ""
          }`}
          aria-label={
            isSaved
              ? "Remove from wishlist"
              : "Add to wishlist"
          }
          title={
            isSaved
              ? "Remove from wishlist"
              : "Add to wishlist"
          }
          aria-pressed={isSaved}
          onClick={handleWishlist}
          disabled={updating || wishlistLoading}
        >

          {isSaved ? "♥" : "♡"}

        </button>

      </div>

      {/* PRODUCT IMAGE */}

      <div className="tc-product-image">

        <Link to={`/product/${product._id}`}>

          <img
            src={`${API}${product.image}`}
            alt={product.name}
            loading="lazy"
          />

        </Link>

      </div>

      {/* PRODUCT INFORMATION */}

      <div className="tc-product-info">

        <span className="tc-product-team">

          {product.team.toUpperCase()}

        </span>

        <h3>

          <Link
            to={`/product/${product._id}`}
            style={{
              color: "inherit",
              textDecoration: "none",
            }}
          >

            {product.name}

          </Link>

        </h3>

        {/* PRODUCT PRICE */}

        <div className="tc-product-price">

          <strong>

            {money(product.price)}

          </strong>

        </div>

        {/* STOCK STATUS */}

        <p
          className={
            product.stock > 0
              ? "tc-in-stock"
              : "tc-out-of-stock"
          }
        >

          {product.stock > 0
            ? `${product.stock} in stock`
            : "Out of stock"}

        </p>

        {/* QUICK SIZE SELECTION */}

        <div className="tc-quick-size">

          {SIZES.map((item) => (

            <button
              key={item}
              type="button"
              className={
                size === item ? "active" : ""
              }
              aria-pressed={size === item}
              onClick={() => {

                setSelectedSize(item);

                setMessage("");

              }}
            >

              {item}

            </button>

          ))}

        </div>

        {/* ADD TO CART */}

        <button
          type="button"
          className="tc-add-cart"
          onClick={handleAddToCart}
          disabled={product.stock <= 0}
        >

          {product.stock > 0
            ? "＋ ADD TO CART"
            : "SOLD OUT"}

        </button>

        {/* CART MESSAGE */}

        {message && (

          <p
            className="tc-cart-message"
            role="status"
          >

            {message}

          </p>

        )}

        {/* WISHLIST MESSAGE */}

        {wishlistMessage && (

          <p
            className="tc-cart-message"
            role="status"
          >

            {wishlistMessage}

          </p>

        )}

      </div>

    </article>

  );

}

// ========================================
// TRAINING & LIFESTYLE COLLECTION
// ========================================

export default function TrainingCollection() {

  // ========================================
  // PRODUCT STATES
  // ========================================

  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  // ========================================
  // SEARCH AND FILTER STATES
  // ========================================

  const [search, setSearch] = useState("");

  const [selectedTeams, setSelectedTeams] =
    useState([]);

  const [preferredSize, setPreferredSize] =
    useState("");

  const [maxPrice, setMaxPrice] =
    useState(null);

  const [sort, setSort] =
    useState("featured");

  // ========================================
  // PAGINATION STATES
  // ========================================

  const [page, setPage] = useState(1);

  const [visibleCount, setVisibleCount] =
    useState(PRODUCTS_PER_PAGE);

  // ========================================
  // LOAD PRODUCTS FROM BACKEND
  // ========================================

  useEffect(() => {

    async function loadProducts() {

      try {

        setLoading(true);

        setError("");

        const response = await fetch(
          `${API}/api/products`
        );

        const data = await response.json();

        if (!response.ok) {

          throw new Error(
            data.message ||
            "Unable to load training products."
          );

        }

        setProducts(data.products || []);

      } catch (err) {

        setError(err.message);

      } finally {

        setLoading(false);

      }

    }

    loadProducts();

  }, []);

  // ========================================
  // TRAINING PRODUCT CLASSIFICATION
  // ========================================

  const trainingProducts = products.filter(
    (product) => product.category === "training"
  );

  // ========================================
  // GENERATE TEAM NAMES
  // ========================================

  const teams = [
    ...new Set(
      trainingProducts.map(
        (product) => product.team
      )
    ),
  ].sort((a, b) => a.localeCompare(b));

  // ========================================
  // PRICE RANGE
  // ========================================

  const highestPrice = Math.max(
    7000,
    ...trainingProducts.map(
      (product) => Number(product.price)
    )
  );

  const priceLimit = maxPrice ?? highestPrice;

  // ========================================
  // RESET PAGINATION
  // ========================================

  function resetPagination() {

    setPage(1);

    setVisibleCount(PRODUCTS_PER_PAGE);

  }

  // ========================================
  // TEAM SELECTION
  // ========================================

  function toggleTeam(team) {

    setSelectedTeams((previous) =>
      previous.includes(team)
        ? previous.filter((item) => item !== team)
        : [...previous, team]
    );

    resetPagination();

  }

  // ========================================
  // RESET ALL FILTERS
  // ========================================

  function resetFilters() {

    setSearch("");

    setSelectedTeams([]);

    setPreferredSize("");

    setMaxPrice(null);

    setSort("featured");

    resetPagination();

  }

  // ========================================
  // SEARCH AND FILTER PRODUCTS
  // ========================================

  const filteredProducts = trainingProducts.filter(
    (product) => {

      const searchText = search.trim().toLowerCase();

      const matchesSearch = [
        product.name,
        product.team,
        product.category,
        product.description,
      ]
        .join(" ")
        .toLowerCase()
        .includes(searchText);

      const matchesTeam =
        selectedTeams.length === 0 ||
        selectedTeams.includes(product.team);

      const matchesPrice =
        Number(product.price) <= priceLimit;

      return (
        matchesSearch &&
        matchesTeam &&
        matchesPrice
      );

    }
  );

  // ========================================
  // SORT PRODUCTS
  // ========================================

  const sortedProducts = [...filteredProducts].sort(
    (a, b) => {

      switch (sort) {

        case "price-low":

          return Number(a.price) - Number(b.price);

        case "price-high":

          return Number(b.price) - Number(a.price);

        case "name":

          return a.name.localeCompare(b.name);

        case "newest":

          return (
            new Date(b.createdAt) -
            new Date(a.createdAt)
          );

        case "featured":
        default:

          return (
            Number(Boolean(b.isFeatured)) -
            Number(Boolean(a.isFeatured)) ||
            new Date(b.createdAt) -
            new Date(a.createdAt)
          );

      }

    }
  );

  // ========================================
  // PAGINATION
  // ========================================

  const totalPages = Math.max(
    1,
    Math.ceil(
      sortedProducts.length / PRODUCTS_PER_PAGE
    )
  );

  const startIndex =
    (page - 1) * PRODUCTS_PER_PAGE;

  const visibleProducts = sortedProducts.slice(
    startIndex,
    startIndex + visibleCount
  );

  const remainingProducts = Math.max(
    0,
    sortedProducts.length -
      startIndex -
      visibleProducts.length
  );

  const lastVisiblePage = Math.min(
    totalPages,
    Math.ceil(
      (startIndex + visibleProducts.length) /
        PRODUCTS_PER_PAGE
    )
  );

  function changePage(nextPage) {

    if (
      nextPage < 1 ||
      nextPage > totalPages
    ) {

      return;

    }

    setPage(nextPage);

    setVisibleCount(PRODUCTS_PER_PAGE);

    document
      .getElementById("tc-results")
      ?.scrollIntoView({
        behavior: "smooth",
      });

  }

  // ========================================
  // TRAINING COLLECTION PAGE DESIGN
  //
  // Global Header and Footer are rendered
  // by CustomerLayout.jsx.
  // ========================================

  return (

    <div className="tc-page">

      <main className="tc-main">

        {/* ========================================
            BREADCRUMB
        ======================================== */}

        <div className="tc-breadcrumb">

          <Link to="/home">

            HOME

          </Link>

          <span>/</span>

          <Link to="/collections">

            COLLECTIONS

          </Link>

          <span>/</span>

          <strong>

            TRAINING & LIFESTYLE

          </strong>

        </div>

        {/* ========================================
            HERO SECTION
        ======================================== */}

        <section className="tc-hero">

          <div className="tc-hero-badge">

            ✦ THE PERFORMANCE & CULTURE VAULT

          </div>

          <h1>

            THE TRAINING & LIFESTYLE{" "}

            <em>REPERTOIRE.</em>

          </h1>

          <div className="tc-hero-bottom">

            <p>

              High-performance pre-match warmups,
              aerodynamic drill tops, fleece tracksuits
              and football terrace streetwear crafted
              for athletes and style purists.

            </p>

            <div className="tc-hero-count">

              <small>

                CLUB 7 TRAINING COLLECTION

              </small>

              <strong>

                {trainingProducts.length} ACTIVE
                SILHOUETTES

              </strong>

              <span>

                {teams.length} TEAMS

              </span>

            </div>

          </div>

        </section>

        {/* ========================================
            APPAREL CATEGORY
        ======================================== */}

        <div className="tc-category-bar">

          <button
            type="button"
            className="active"
            onClick={resetFilters}
          >

            ALL APPAREL ({trainingProducts.length})

          </button>

        </div>

        {/* ========================================
            COLLECTION LAYOUT
        ======================================== */}

        <div className="tc-layout">

          {/* ========================================
              FILTER SIDEBAR
          ======================================== */}

          <aside className="tc-filters">

            <div className="tc-filter-heading">

              <h2>☷ FILTERS</h2>

              <button
                type="button"
                onClick={resetFilters}
              >

                RESET ALL

              </button>

            </div>

            {/* TEAM FILTER */}

            <div className="tc-filter-group">

              <h3>ELITE SQUADS / CLUBS</h3>

              <div className="tc-team-options">

                {teams.length === 0 ? (

                  <p className="tc-filter-empty">

                    No training teams available yet.

                  </p>

                ) : (

                  teams.map((team) => (

                    <button
                      key={team}
                      type="button"
                      className={
                        selectedTeams.includes(team)
                          ? "active"
                          : ""
                      }
                      aria-pressed={
                        selectedTeams.includes(team)
                      }
                      onClick={() => toggleTeam(team)}
                    >

                      {team.toUpperCase()}

                    </button>

                  ))

                )}

              </div>

            </div>

            {/* PREFERRED SIZE */}

            <div className="tc-filter-group">

              <div className="tc-filter-title">

                <h3>SIZE</h3>

                <span>PREFERRED SIZE</span>

              </div>

              <div className="tc-size-options">

                {SIZES.map((size) => (

                  <button
                    key={size}
                    type="button"
                    className={
                      preferredSize === size
                        ? "active"
                        : ""
                    }
                    aria-pressed={
                      preferredSize === size
                    }
                    onClick={() =>
                      setPreferredSize(
                        preferredSize === size
                          ? ""
                          : size
                      )
                    }
                  >

                    {size}

                  </button>

                ))}

              </div>

            </div>

            {/* PRICE RANGE */}

            <div className="tc-filter-group">

              <div className="tc-filter-title">

                <h3>PRICE RANGE</h3>

                <span>

                  ₹0 — {money(priceLimit)}

                </span>

              </div>

              <input
                type="range"
                className="tc-price-slider"
                min="0"
                max={highestPrice}
                step="1"
                value={priceLimit}
                aria-label="Maximum product price"
                onChange={(e) => {

                  setMaxPrice(Number(e.target.value));

                  resetPagination();

                }}
              />

              <div className="tc-price-labels">

                <span>₹0</span>

                <span>

                  {money(highestPrice)}

                </span>

              </div>

            </div>

          </aside>

          {/* ========================================
              PRODUCT RESULTS
          ======================================== */}

          <section
            className="tc-results"
            id="tc-results"
          >

            {/* ========================================
                RESULTS TOOLBAR
            ======================================== */}

            <div className="tc-results-toolbar">

              <div className="tc-results-count">

                <span>

                  SHOWING{" "}

                  <strong>

                    {visibleProducts.length}

                  </strong>

                  {" "}OF {sortedProducts.length}

                  {" "}APPAREL PIECES

                </span>

                {/* ACTIVE TEAM FILTERS */}

                {selectedTeams.length > 0 && (

                  <div className="tc-active-filters">

                    {selectedTeams.map((team) => (

                      <button
                        key={team}
                        type="button"
                        onClick={() => toggleTeam(team)}
                        aria-label={`Remove ${team} filter`}
                      >

                        {team.toUpperCase()} ×

                      </button>

                    ))}

                  </div>

                )}

              </div>

              {/* ========================================
                  SEARCH AND SORTING CONTROLS
              ======================================== */}

              <div className="tc-toolbar-controls">

                {/* SEARCH MOVED FROM OLD HEADER */}

                <div className="tc-page-search">

                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >

                    <circle cx="11" cy="11" r="7" />

                    <path d="m20 20-4-4" />

                  </svg>

                  <input
                    type="search"
                    placeholder="Search training kits..."
                    aria-label="Search training products"
                    value={search}
                    onChange={(e) => {

                      setSearch(e.target.value);

                      resetPagination();

                    }}
                  />

                </div>

                {/* PRODUCT SORTING */}

                <div className="tc-sort">

                  <label htmlFor="tc-sort-select">

                    SORT BY:

                  </label>

                  <select
                    id="tc-sort-select"
                    value={sort}
                    onChange={(e) => {

                      setSort(e.target.value);

                      resetPagination();

                    }}
                  >

                    <option value="featured">

                      CURATOR'S CHOICE

                    </option>

                    <option value="newest">

                      NEWEST DROPS

                    </option>

                    <option value="price-low">

                      PRICE: LOW TO HIGH

                    </option>

                    <option value="price-high">

                      PRICE: HIGH TO LOW

                    </option>

                    <option value="name">

                      NAME: A TO Z

                    </option>

                  </select>

                </div>

              </div>

            </div>

            {/* ========================================
                LOADING / ERROR / PRODUCTS
            ======================================== */}

            {loading ? (

              <div className="tc-empty">

                <h3>

                  LOADING TRAINING COLLECTION...

                </h3>

                <p>

                  Preparing the performance vault.

                </p>

              </div>

            ) : error ? (

              <div
                className="tc-empty tc-error"
                role="alert"
              >

                <h3>

                  UNABLE TO LOAD PRODUCTS

                </h3>

                <p>{error}</p>

              </div>

            ) : sortedProducts.length === 0 ? (

              <div className="tc-empty">

                <span className="tc-empty-icon">

                  ⚽

                </span>

                <h3>

                  NO TRAINING KITS FOUND

                </h3>

                <p>

                  {trainingProducts.length === 0
                    ? "New training and lifestyle apparel will be available soon."
                    : "Try changing your selected filters."}

                </p>

                <div className="tc-empty-actions">

                  <button
                    type="button"
                    onClick={resetFilters}
                  >

                    RESET FILTERS

                  </button>

                  <Link to="/collections">

                    VIEW ALL JERSEYS

                  </Link>

                </div>

              </div>

            ) : (

              <div className="tc-product-grid">

                {visibleProducts.map((product) => (

                  <TrainingProduct
                    key={product._id}
                    product={product}
                    preferredSize={preferredSize}
                  />

                ))}

              </div>

            )}

            {/* ========================================
                PAGINATION
            ======================================== */}

            {!loading &&
              !error &&
              sortedProducts.length > 0 && (

                <div className="tc-pagination">

                  {/* LOAD MORE PRODUCTS */}

                  {remainingProducts > 0 && (

                    <button
                      type="button"
                      className="tc-load-more"
                      onClick={() =>
                        setVisibleCount(
                          (previous) =>
                            previous + PRODUCTS_PER_PAGE
                        )
                      }
                    >

                      ↻ LOAD MORE TRAINING & LIFESTYLE

                      {" "}({remainingProducts} REMAINING)

                    </button>

                  )}

                  {/* PAGE NUMBERS */}

                  {totalPages > 1 && (

                    <div className="tc-page-buttons">

                      <button
                        type="button"
                        aria-label="Previous page"
                        disabled={page === 1}
                        onClick={() =>
                          changePage(page - 1)
                        }
                      >

                        ‹

                      </button>

                      {Array.from(
                        { length: totalPages },
                        (_, index) => index + 1
                      ).map((number) => (

                        <button
                          key={number}
                          type="button"
                          className={
                            number >= page &&
                            number <= lastVisiblePage
                              ? "active"
                              : ""
                          }
                          aria-current={
                            number === page
                              ? "page"
                              : undefined
                          }
                          onClick={() =>
                            changePage(number)
                          }
                        >

                          {number}

                        </button>

                      ))}

                      <button
                        type="button"
                        aria-label="Next page"
                        disabled={
                          lastVisiblePage >= totalPages
                        }
                        onClick={() =>
                          changePage(lastVisiblePage + 1)
                        }
                      >

                        ›

                      </button>

                    </div>

                  )}

                </div>

              )}

          </section>

        </div>

        {/* ========================================
            STORE SERVICES
        ======================================== */}

        <section className="tc-services">

          <div>

            <span className="tc-service-icon">

              ♧

            </span>

            <div>

              <h3>ALL INDIA DELIVERY</h3>

              <p>

                Free shipping on orders above ₹7,999.

              </p>

            </div>

          </div>

          <div>

            <span className="tc-service-icon">

              ☆

            </span>

            <div>

              <h3>PERFORMANCE COLLECTION</h3>

              <p>

                Explore football training and
                lifestyle apparel.

              </p>

            </div>

          </div>

          <div>

            <span className="tc-service-icon">

              ↻

            </span>

            <div>

              <h3>FIND YOUR PERFECT FIT</h3>

              <p>

                Select your preferred apparel size.

              </p>

            </div>

          </div>

          <div>

            <span className="tc-service-icon">

              ♙

            </span>

            <div>

              <h3>CONVENIENT CHECKOUT</h3>

              <p>

                Cash on delivery available.

              </p>

            </div>

          </div>

        </section>

        {/* ========================================
            NEWSLETTER
        ======================================== */}

        <section className="tc-newsletter">

          <span className="tc-newsletter-eyebrow">

            THE CLUB YOU WANT TO BE IN

          </span>

          <h2>

            FIRST TO KNOW. FIRST TO WEAR.

          </h2>

          <p>

            Discover limited training drops,
            new apparel collections and
            private member releases.

          </p>

          <form onSubmit={(e) => e.preventDefault()}>

            <input
              type="email"
              placeholder="Enter your email address..."
              aria-label="Newsletter email"
              disabled
            />

            <button type="submit" disabled>

              JOIN VAULT

            </button>

          </form>

          <small>

            Newsletter coming soon.

          </small>

        </section>

      </main>

      {/* ========================================
          GLOBAL FOOTER

          Rendered by CustomerLayout.jsx.
      ======================================== */}

    </div>

  );

}