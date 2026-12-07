import React, { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import { useCart } from "../Context/CartContext.jsx";
import { useWishlist } from "../Context/WishlistContext.jsx";

import "../style/Collections.css";

const API = "http://localhost:5000";

const SIZES = ["S", "M", "L", "XL", "XXL"];

const CATEGORIES = [
  { value: "home", label: "Home Jerseys" },
  { value: "away", label: "Away Jerseys" },
  { value: "third", label: "Third Kits" },
  { value: "retro", label: "Retro Kits" },
  { value: "training", label: "Training Kits" },
];

// ========================================
// PRICE FORMATTER
// ========================================

function money(value) {
  return `₹${Number(value).toLocaleString("en-IN")}`;
}

// ========================================
// INDIVIDUAL JERSEY PRODUCT CARD
// ========================================

function CollectionProduct({ product }) {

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

  const [size, setSize] = useState("");

  const [message, setMessage] = useState("");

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

      setMessage("Please select a jersey size.");

      return;

    }

    const quantity = cartItems
      .filter((item) => item.productId === product._id)
      .reduce((sum, item) => sum + item.quantity, 0);

    if (quantity >= product.stock) {

      setMessage("Maximum available stock reached.");

      return;

    }

    addToCart(product, size);

    setMessage(`Size ${size} added to cart!`);

  }

  return (

    <article className="collection-product">

      {/* PRODUCT IMAGE */}

      <div className="collection-product-image">

        <span className="collection-product-tag">

          {product.isFeatured
            ? "FEATURED"
            : `${product.category} KIT`}

        </span>

        {/* WISHLIST BUTTON */}

        <button
          type="button"
          className={`collection-wishlist-button ${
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

        <Link to={`/product/${product._id}`}>

          <img
            src={`${API}${product.image}`}
            alt={product.name}
            loading="lazy"
          />

        </Link>

      </div>

      {/* PRODUCT INFORMATION */}

      <div className="collection-product-details">

        <small>{product.team}</small>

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

        {/* PRICE */}

        <strong className="collection-product-price">

          {money(product.price)}

        </strong>

        {/* STOCK STATUS */}

        <p
          className={
            product.stock > 0
              ? "collection-in-stock"
              : "collection-out-stock"
          }
        >

          {product.stock > 0
            ? `${product.stock} in stock`
            : "Out of stock"}

        </p>

        {/* SIZE SELECTION */}

        <div className="collection-sizes">

          {SIZES.map((item) => (

            <button
              key={item}
              type="button"
              className={size === item ? "selected" : ""}
              aria-pressed={size === item}
              onClick={() => {

                setSize(item);

                setMessage("");

              }}
            >

              {item}

            </button>

          ))}

        </div>

        {/* ADD TO CART BUTTON */}

        <button
          className="collection-add-cart"
          type="button"
          disabled={product.stock <= 0}
          onClick={handleAddToCart}
        >

          {product.stock > 0
            ? "+ ADD TO CART"
            : "SOLD OUT"}

        </button>

        {/* CART MESSAGE */}

        {message && (

          <p
            className="collection-cart-message"
            role="status"
          >

            {message}

          </p>

        )}

        {/* WISHLIST MESSAGE */}

        {wishlistMessage && (

          <p
            className="collection-cart-message"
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
// MAIN COLLECTIONS PAGE
// ========================================

export default function Collections() {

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

  const [categories, setCategories] = useState([]);

  const [maxPrice, setMaxPrice] = useState(0);

  const [sort, setSort] = useState("featured");

  const [visibleCount, setVisibleCount] = useState(12);

  const [showFilters, setShowFilters] = useState(true);

  const [inStockOnly, setInStockOnly] = useState(false);

  // ========================================
  // FETCH PRODUCTS FROM MONGODB VIA API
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
            data.message || "Unable to load jerseys."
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
  // PRICE RANGE
  // ========================================

  const highestPrice = Math.max(
    5000,
    ...products.map((product) => Number(product.price))
  );

  const priceLimit = maxPrice || highestPrice;

  // ========================================
  // CATEGORY FILTER
  // ========================================

  function toggleCategory(category) {

    setCategories((previous) =>
      previous.includes(category)
        ? previous.filter((item) => item !== category)
        : [...previous, category]
    );

    setVisibleCount(12);

  }

  // ========================================
  // RESET ALL FILTERS
  // ========================================

  function resetFilters() {

    setCategories([]);

    setSearch("");

    setMaxPrice(0);

    setSort("featured");

    setVisibleCount(12);

    setInStockOnly(false);

  }

  // ========================================
  // SEARCH AND FILTER PRODUCTS
  // ========================================

  const filteredProducts = products.filter((product) => {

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

    const matchesCategory =
      categories.length === 0 ||
      categories.includes(product.category);

    const matchesPrice =
      Number(product.price) <= priceLimit;

    const matchesStock =
      !inStockOnly || product.stock > 0;

    return (
      matchesSearch &&
      matchesCategory &&
      matchesPrice &&
      matchesStock
    );

  });

  // ========================================
  // SORT PRODUCTS
  // ========================================

  const sortedProducts = [...filteredProducts].sort(
    (a, b) => {

      if (sort === "price-low") {

        return a.price - b.price;

      }

      if (sort === "price-high") {

        return b.price - a.price;

      }

      if (sort === "newest") {

        return (
          new Date(b.createdAt) -
          new Date(a.createdAt)
        );

      }

      if (sort === "name") {

        return a.name.localeCompare(b.name);

      }

      return (
        Number(Boolean(b.isFeatured)) -
        Number(Boolean(a.isFeatured))
      );

    }
  );

  // ========================================
  // VISIBLE PRODUCTS
  // ========================================

  const visibleProducts = sortedProducts.slice(
    0,
    visibleCount
  );

  const activeFilters =
    categories.length +
    Number(maxPrice > 0 && maxPrice < highestPrice) +
    Number(inStockOnly);

  // ========================================
  // COLLECTIONS PAGE DESIGN
  //
  // Global Header and Footer are rendered
  // by CustomerLayout.jsx.
  // ========================================

  return (

    <div className="collections-page">

      {/* ========================================
          COLLECTION HERO SECTION
      ======================================== */}

      <section className="collections-hero">

        {/* BREADCRUMB */}

        <div className="collections-breadcrumb">

          <Link to="/home">HOME</Link>

          <span>/</span>

          <span>COLLECTIONS</span>

          <span>/</span>

          <strong>ALL MATCHDAY JERSEYS</strong>

        </div>

        <span className="collections-eyebrow">

          ● 2025/26 OFFICIAL DROPS & VAULT RETROS

        </span>

        <h1>

          THE ARCHIVE & MATCHDAY

          <br />

          COLLECTION.

        </h1>

        <p>

          Handpicked official match editions, fan editions,
          and timeless vintage grails. Engineered for
          collectors and matchday purists with authentic
          detailing.

        </p>

        <button
          type="button"
          className="collections-all-button"
          onClick={resetFilters}
        >

          ALL JERSEYS ({products.length})

        </button>

      </section>

      {/* ========================================
          SEARCH, FILTER AND SORTING TOOLBAR
      ======================================== */}

      <section className="collections-toolbar">

        <p>

          SHOWING{" "}

          <strong>{visibleProducts.length}</strong>

          {" "}OF {filteredProducts.length} MATCHDAY ESSENTIALS

        </p>

        <div className="collections-toolbar-actions">

          {/* ========================================
              COLLECTION SEARCH

              Moved from the old page header.
          ======================================== */}

          <div className="collections-page-search">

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
              placeholder="Search kits, clubs..."
              aria-label="Search jerseys"
              value={search}
              onChange={(e) => {

                setSearch(e.target.value);

                setVisibleCount(12);

              }}
            />

          </div>

          {/* FILTER TOGGLE */}

          <button
            type="button"
            onClick={() =>
              setShowFilters((previous) => !previous)
            }
            aria-expanded={showFilters}
          >

            ☷ FILTERS ({activeFilters})

          </button>

          {/* SORTING */}

          <label className="collections-sort">

            SORT BY:

            <select
              value={sort}
              onChange={(e) => {

                setSort(e.target.value);

                setVisibleCount(12);

              }}
            >

              <option value="featured">

                FEATURED

              </option>

              <option value="newest">

                NEWEST ARRIVALS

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

          </label>

        </div>

      </section>

      {/* ========================================
          MAIN COLLECTION LAYOUT
      ======================================== */}

      <main
        className={
          showFilters
            ? "collections-layout"
            : "collections-layout no-sidebar"
        }
      >

        {/* ========================================
            FILTER SIDEBAR
        ======================================== */}

        {showFilters && (

          <aside className="collections-sidebar">

            <div className="collections-filter-panel">

              <div className="collections-filter-heading">

                <h2>REFINE GEAR</h2>

                <button
                  type="button"
                  onClick={resetFilters}
                >

                  RESET ALL

                </button>

              </div>

              {/* JERSEY CATEGORY FILTER */}

              <div className="collections-filter-group">

                <h3>JERSEY CATEGORIES</h3>

                {CATEGORIES.map((category) => (

                  <label
                    className="collections-checkbox"
                    key={category.value}
                  >

                    <input
                      type="checkbox"
                      checked={categories.includes(
                        category.value
                      )}
                      onChange={() =>
                        toggleCategory(category.value)
                      }
                    />

                    <span>{category.label}</span>

                    <small>

                      {
                        products.filter(
                          (product) =>
                            product.category ===
                            category.value
                        ).length
                      }

                    </small>

                  </label>

                ))}

              </div>

              {/* AVAILABILITY FILTER */}

              <div className="collections-filter-group">

                <h3>AVAILABILITY</h3>

                <label className="collections-checkbox">

                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => {

                      setInStockOnly(e.target.checked);

                      setVisibleCount(12);

                    }}
                  />

                  <span>In stock only</span>

                </label>

              </div>

              {/* PRICE FILTER */}

              <div className="collections-filter-group">

                <h3>PRICE FILTER</h3>

                <div className="collections-price-range">

                  <span>₹0</span>

                  <span>{money(priceLimit)}</span>

                </div>

                <input
                  type="range"
                  min="0"
                  max={highestPrice}
                  step="1"
                  value={priceLimit}
                  onChange={(e) => {

                    setMaxPrice(
                      e.target.value === "0"
                        ? 1
                        : Number(e.target.value)
                    );

                    setVisibleCount(12);

                  }}
                  aria-label="Maximum jersey price"
                />

              </div>

            </div>

            {/* VIP CONCIERGE */}

            <div className="collections-concierge">

              <span>VIP CONCIERGE</span>

              <h2>

                LOOKING FOR A SPECIFIC MATCH KIT?

              </h2>

              <p>

                Our archivists source rare, match-worn
                and numbered kits directly on request.

              </p>

              <small>

                Kit sourcing service — coming soon

              </small>

            </div>

          </aside>

        )}

        {/* ========================================
            PRODUCT RESULTS
        ======================================== */}

        <section className="collections-results">

          {/* LOADING STATE */}

          {loading && (

            <div className="collections-notice">

              Loading matchday jerseys...

            </div>

          )}

          {/* ERROR STATE */}

          {error && (

            <div
              className="collections-error"
              role="alert"
            >

              {error}

            </div>

          )}

          {/* EMPTY RESULTS */}

          {!loading &&
            !error &&
            visibleProducts.length === 0 && (

              <div className="collections-notice">

                <h2>NO JERSEYS FOUND</h2>

                <p>

                  Try changing your search or filters.

                </p>

                <button
                  type="button"
                  className="collections-all-button"
                  onClick={resetFilters}
                >

                  RESET FILTERS

                </button>

              </div>

          )}

          {/* PRODUCT GRID */}

          <div className="collections-grid">

            {visibleProducts.map((product) => (

              <CollectionProduct
                key={product._id}
                product={product}
              />

            ))}

          </div>

          {/* ========================================
              LOAD MORE PRODUCTS
          ======================================== */}

          {!loading &&
            !error &&
            sortedProducts.length > 0 && (

              <div className="collections-load-more">

                <p>

                  VIEWING {visibleProducts.length} OF{" "}

                  {sortedProducts.length} AUTHENTIC EDITIONS

                </p>

                <div className="collections-progress">

                  <div
                    style={{
                      width: `${
                        (visibleProducts.length /
                          sortedProducts.length) *
                        100
                      }%`,
                    }}
                  />

                </div>

                {visibleCount < sortedProducts.length && (

                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount(
                        (previous) => previous + 12
                      )
                    }
                  >

                    LOAD MORE MATCHDAY JERSEYS ↓

                  </button>

                )}

              </div>

          )}

        </section>

      </main>

      {/* ========================================
          STORE BENEFITS
      ======================================== */}

      <section className="collections-benefits">

        <div>

          <span>♧</span>

          <div>

            <h3>ALL INDIA DELIVERY</h3>

            <p>

              Free shipping on orders above ₹7,999.

            </p>

          </div>

        </div>

        <div>

          <span>↔</span>

          <div>

            <h3>FIND YOUR PERFECT FIT</h3>

            <p>

              Choose your favourite jersey size.

            </p>

          </div>

        </div>

        <div>

          <span>⇄</span>

          <div>

            <h3>CUSTOMER SUPPORT</h3>

            <p>

              For the love of football.

            </p>

          </div>

        </div>

        <div>

          <span>♢</span>

          <div>

            <h3>CHECKOUT</h3>

            <p>

              Cash on Delivery available.

            </p>

          </div>

        </div>

      </section>

      {/* ========================================
          NEWSLETTER SECTION
      ======================================== */}

      <section className="collections-newsletter">

        <div>

          <span>

            THE CLUB YOU WANT TO BE IN.

          </span>

          <h2>

            FIRST TO KNOW. FIRST TO WEAR.

          </h2>

          <p>

            New drops, retro finds and football stories.
            Straight to your inbox.

          </p>

        </div>

        <small>

          Newsletter subscription coming soon.

        </small>

      </section>

      {/* ========================================
          GLOBAL FOOTER

          Rendered by CustomerLayout.jsx.
      ======================================== */}

    </div>

  );

}