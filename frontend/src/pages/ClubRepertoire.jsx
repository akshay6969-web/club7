import React, { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import { useCart } from "../Context/CartContext.jsx";
import { useWishlist } from "../Context/WishlistContext.jsx";

import "../style/ClubRepertoire.css";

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
// CLUB JERSEY PRODUCT CARD
// ========================================

function ClubProduct({ product, preferredSize }) {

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

    <article className="cr-product-card">

      {/* PRODUCT BADGE AND WISHLIST */}

      <div className="cr-product-top">

        <span className="cr-product-badge">

          {product.isFeatured
            ? "FEATURED"
            : product.category.toUpperCase() + " KIT"}

        </span>

        <button
          type="button"
          className={`cr-wishlist ${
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

      <div className="cr-product-image">

        <Link to={`/product/${product._id}`}>

          <img
            src={`${API}${product.image}`}
            alt={product.name}
            loading="lazy"
          />

        </Link>

      </div>

      {/* PRODUCT INFORMATION */}

      <div className="cr-product-info">

        <span className="cr-product-team">

          {product.team}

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

        <div className="cr-product-price">

          {money(product.price)}

        </div>

        {/* STOCK STATUS */}

        <p
          className={
            product.stock > 0
              ? "cr-in-stock"
              : "cr-out-of-stock"
          }
        >

          {product.stock > 0
            ? `${product.stock} in stock`
            : "Sold out"}

        </p>

        {/* QUICK SIZE SELECTION */}

        <div className="cr-quick-size">

          <span>QUICK SIZE</span>

          <div className="cr-size-options">

            {SIZES.map((item) => (

              <button
                type="button"
                key={item}
                className={size === item ? "active" : ""}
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

        </div>

        {/* ADD TO CART */}

        <button
          type="button"
          className="cr-add-cart"
          disabled={product.stock <= 0}
          onClick={handleAddToCart}
        >

          {product.stock > 0
            ? "♧ + ADD TO CART"
            : "SOLD OUT"}

        </button>

        {/* CART MESSAGE */}

        {message && (

          <p
            className="cr-cart-message"
            role="status"
          >

            {message}

          </p>

        )}

        {/* WISHLIST MESSAGE */}

        {wishlistMessage && (

          <p
            className="cr-cart-message"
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
// MAIN CLUB REPERTOIRE PAGE
// ========================================

export default function ClubRepertoire() {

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

  const [selectedClubs, setSelectedClubs] =
    useState([]);

  const [preferredSize, setPreferredSize] =
    useState("");

  const [maxPrice, setMaxPrice] =
    useState(null);

  // ========================================
  // PAGINATION STATES
  // ========================================

  const [page, setPage] = useState(1);

  const [visibleCount, setVisibleCount] =
    useState(PRODUCTS_PER_PAGE);

  // ========================================
  // FETCH PRODUCTS FROM BACKEND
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
            "Unable to load club jerseys."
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
  // CLUB JERSEYS ONLY
  // ========================================

  const clubProducts = products.filter(
    (product) => product.teamType === "club"
  );

  // ========================================
  // GENERATE CLUB NAMES
  // ========================================

  const clubs = [
    ...new Set(
      clubProducts.map((product) => product.team)
    ),
  ].sort((a, b) => a.localeCompare(b));

  // ========================================
  // PRICE RANGE
  // ========================================

  const highestPrice = Math.max(
    5000,
    ...clubProducts.map(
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
  // CLUB SELECTION
  // ========================================

  function toggleClub(club) {

    setSelectedClubs((previous) =>
      previous.includes(club)
        ? previous.filter((item) => item !== club)
        : [...previous, club]
    );

    resetPagination();

  }

  // ========================================
  // RESET ALL FILTERS
  // ========================================

  function resetFilters() {

    setSelectedClubs([]);

    setPreferredSize("");

    setMaxPrice(null);

    setSearch("");

    resetPagination();

  }

  // ========================================
  // SEARCH AND FILTER PRODUCTS
  // ========================================

  const filteredProducts = clubProducts.filter(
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

      const matchesClub =
        selectedClubs.length === 0 ||
        selectedClubs.includes(product.team);

      const matchesPrice =
        Number(product.price) <= priceLimit;

      return (
        matchesSearch &&
        matchesClub &&
        matchesPrice
      );

    }
  );

  // ========================================
  // PAGINATION
  // ========================================

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredProducts.length / PRODUCTS_PER_PAGE
    )
  );

  const startIndex =
    (page - 1) * PRODUCTS_PER_PAGE;

  const visibleProducts = filteredProducts.slice(
    startIndex,
    startIndex + visibleCount
  );

  function changePage(nextPage) {

    if (nextPage < 1 || nextPage > totalPages) {

      return;

    }

    setPage(nextPage);

    setVisibleCount(PRODUCTS_PER_PAGE);

    document
      .getElementById("cr-results")
      ?.scrollIntoView({
        behavior: "smooth",
      });

  }

  // ========================================
  // CLUB COLLECTION PAGE DESIGN
  //
  // Global Header and Footer are rendered
  // by CustomerLayout.jsx.
  // ========================================

  return (

    <div className="cr-page">

      <main className="cr-main">

        {/* ========================================
            BREADCRUMB
        ======================================== */}

        <div className="cr-breadcrumb">

          <div>

            <Link to="/home">HOME</Link>

            <span> / </span>

            <span>CLUB JERSEYS</span>

          </div>

          <span className="cr-drop-label">

            ● CLUB COLLECTION & EUROPEAN ELITE

          </span>

        </div>

        {/* ========================================
            HERO SECTION
        ======================================== */}

        <section className="cr-hero">

          <h1>

            THE CLUB <em>REPERTOIRE.</em>

          </h1>

          <p>

            Explore football kits from your favourite
            clubs. Celebrate iconic colours, legendary
            moments and unforgettable football heritage.

          </p>

          <button
            type="button"
            className="cr-all-clubs"
            onClick={resetFilters}
          >

            ALL CLUBS

            <span>{clubs.length}</span>

          </button>

        </section>

        {/* ========================================
            FILTERS AND PRODUCT LAYOUT
        ======================================== */}

        <div className="cr-layout">

          {/* ========================================
              FILTER SIDEBAR
          ======================================== */}

          <aside className="cr-sidebar">

            <div className="cr-filter-heading">

              <h2>☷ FILTERS</h2>

              <button
                type="button"
                onClick={resetFilters}
              >

                RESET ALL

              </button>

            </div>

            {/* CLUB SELECTION */}

            <div className="cr-filter-group">

              <h3>SELECT CLUBS</h3>

              <div className="cr-club-options">

                {clubs.length === 0 && (

                  <p>No club jerseys available.</p>

                )}

                {clubs.map((club) => (

                  <button
                    type="button"
                    key={club}
                    className={
                      selectedClubs.includes(club)
                        ? "active"
                        : ""
                    }
                    aria-pressed={
                      selectedClubs.includes(club)
                    }
                    onClick={() => toggleClub(club)}
                  >

                    {club.toUpperCase()}

                  </button>

                ))}

              </div>

            </div>

            {/* PREFERRED SIZE */}

            <div className="cr-filter-group">

              <div className="cr-filter-subheading">

                <h3>SIZE</h3>

                <small>QUICK SELECT</small>

              </div>

              <div className="cr-sidebar-sizes">

                {SIZES.map((size) => (

                  <button
                    type="button"
                    key={size}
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

            <div className="cr-filter-group">

              <div className="cr-filter-subheading">

                <h3>PRICE RANGE</h3>

                <small>

                  ₹0 - {money(priceLimit)}

                </small>

              </div>

              <input
                className="cr-price-range"
                type="range"
                min="0"
                max={highestPrice}
                step="1"
                value={priceLimit}
                aria-label="Maximum jersey price"
                onChange={(e) => {

                  setMaxPrice(Number(e.target.value));

                  resetPagination();

                }}
              />

              <div className="cr-price-labels">

                <span>₹0</span>

                <span>{money(highestPrice)}</span>

              </div>

            </div>

          </aside>

          {/* ========================================
              PRODUCT RESULTS
          ======================================== */}

          <section
            className="cr-results"
            id="cr-results"
          >

            {/* ========================================
                RESULTS AND SEARCH TOOLBAR
            ======================================== */}

            <div className="cr-results-toolbar">

              <span>

                Showing {visibleProducts.length} of{" "}

                {filteredProducts.length} Club Kits

              </span>

              {/* SEARCH BOX - MOVED FROM OLD HEADER */}

              <div className="cr-page-search">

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
                  aria-label="Search club jerseys"
                  value={search}
                  onChange={(e) => {

                    setSearch(e.target.value);

                    resetPagination();

                  }}
                />

              </div>

            </div>

            {/* ========================================
                LOADING, ERROR AND PRODUCT GRID
            ======================================== */}

            {loading ? (

              <div className="cr-empty">

                Loading club jerseys...

              </div>

            ) : error ? (

              <div
                className="cr-empty"
                role="alert"
              >

                {error}

              </div>

            ) : filteredProducts.length === 0 ? (

              <div className="cr-empty">

                <h2>NO CLUB KITS FOUND.</h2>

                <p>

                  Try changing your filters or explore
                  our complete jersey collection.

                </p>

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

            ) : (

              <div className="cr-product-grid">

                {visibleProducts.map((product) => (

                  <ClubProduct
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
              filteredProducts.length > 0 && (

                <div className="cr-pagination">

                  {/* LOAD MORE PRODUCTS */}

                  {startIndex + visibleCount <
                    filteredProducts.length && (

                    <button
                      type="button"
                      className="cr-load-more"
                      onClick={() =>
                        setVisibleCount(
                          (previous) =>
                            previous + PRODUCTS_PER_PAGE
                        )
                      }
                    >

                      LOAD MORE CLUB KITS ⌄

                    </button>

                  )}

                  {/* PAGE NUMBERS */}

                  <div className="cr-page-numbers">

                    <button
                      type="button"
                      disabled={page === 1}
                      aria-label="Previous page"
                      onClick={() => changePage(page - 1)}
                    >

                      ‹

                    </button>

                    {Array.from(
                      { length: totalPages },
                      (_, index) => index + 1
                    ).map((number) => (

                      <button
                        type="button"
                        key={number}
                        className={
                          page === number ? "active" : ""
                        }
                        aria-current={
                          page === number
                            ? "page"
                            : undefined
                        }
                        onClick={() => changePage(number)}
                      >

                        {number}

                      </button>

                    ))}

                    <button
                      type="button"
                      disabled={page === totalPages}
                      aria-label="Next page"
                      onClick={() => changePage(page + 1)}
                    >

                      ›

                    </button>

                  </div>

                </div>

              )}

          </section>

        </div>

        {/* ========================================
            STORE BENEFITS
        ======================================== */}

        <section className="cr-benefits">

          <div className="cr-benefit">

            <span>♧</span>

            <div>

              <strong>ALL INDIA DELIVERY</strong>

              <p>Free shipping above ₹7,999</p>

            </div>

          </div>

          <div className="cr-benefit">

            <span>♢</span>

            <div>

              <strong>FOOTBALL COLLECTION</strong>

              <p>Explore your favourite club kits</p>

            </div>

          </div>

          <div className="cr-benefit">

            <span>↻</span>

            <div>

              <strong>FIND YOUR FIT</strong>

              <p>Multiple jersey size options</p>

            </div>

          </div>

          <div className="cr-benefit">

            <span>♙</span>

            <div>

              <strong>SECURE CHECKOUT</strong>

              <p>Cash on Delivery available</p>

            </div>

          </div>

        </section>

        {/* ========================================
            NEWSLETTER SECTION
        ======================================== */}

        <section className="cr-newsletter">

          <span>

            THE PRIVATE ACCESS DROP LIST

          </span>

          <h2>

            FIRST TO KNOW. FIRST TO WEAR.

          </h2>

          <p>

            Discover new club kits, retro collections
            and exclusive football drops.

          </p>

          <form onSubmit={(e) => e.preventDefault()}>

            <input
              type="email"
              placeholder="Enter your email address..."
              aria-label="Newsletter email"
              disabled
            />

            <button
              type="submit"
              disabled
            >

              JOIN VAULT

            </button>

          </form>

          <small>Newsletter coming soon.</small>

        </section>

      </main>

      {/* ========================================
          GLOBAL FOOTER

          Rendered by CustomerLayout.jsx.
      ======================================== */}

    </div>

  );

}