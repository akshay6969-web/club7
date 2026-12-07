import React, { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import { useCart } from "../Context/CartContext.jsx";
import { useWishlist } from "../Context/WishlistContext.jsx";

import "../style/NationalCollection.css";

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
// NATIONAL PRODUCT CARD
// ========================================

function NationalProduct({ product, preferredSize }) {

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

    <article className="nc-product-card">

      {/* PRODUCT BADGE AND WISHLIST */}

      <div className="nc-product-top">

        <span className="nc-product-badge">

          {product.isFeatured
            ? "FEATURED"
            : `${product.category.toUpperCase()} KIT`}

        </span>

        <button
          type="button"
          className={`nc-wishlist ${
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

      <div className="nc-product-image">

        <Link to={`/product/${product._id}`}>

          <img
            src={`${API}${product.image}`}
            alt={product.name}
            loading="lazy"
          />

        </Link>

      </div>

      {/* PRODUCT INFORMATION */}

      <div className="nc-product-info">

        <span className="nc-product-nation">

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

        <div className="nc-product-price">

          <strong>{money(product.price)}</strong>

        </div>

        {/* STOCK STATUS */}

        <p
          className={
            product.stock > 0
              ? "nc-in-stock"
              : "nc-out-of-stock"
          }
        >

          {product.stock > 0
            ? `${product.stock} in stock`
            : "Out of stock"}

        </p>

        {/* QUICK SIZE SELECTION */}

        <div className="nc-quick-size">

          {SIZES.map((item) => (

            <button
              key={item}
              type="button"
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

        {/* ADD TO CART */}

        <button
          type="button"
          className="nc-add-cart"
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
            className="nc-cart-message"
            role="status"
          >

            {message}

          </p>

        )}

        {/* WISHLIST MESSAGE */}

        {wishlistMessage && (

          <p
            className="nc-cart-message"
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
// NATIONAL COLLECTION PAGE
// ========================================

export default function NationalCollection() {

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

  const [selectedNations, setSelectedNations] =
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
            "Unable to load national jerseys."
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
  // NATIONAL TEAM CLASSIFICATION
  // ========================================

  const nationalProducts = products.filter(
    (product) => product.teamType === "national"
  );

  // ========================================
  // GENERATE NATIONAL TEAM NAMES
  // ========================================

  const nations = [
    ...new Set(
      nationalProducts.map((product) => product.team)
    ),
  ].sort((a, b) => a.localeCompare(b));

  // ========================================
  // PRICE RANGE
  // ========================================

  const highestPrice = Math.max(
    5000,
    ...nationalProducts.map(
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
  // NATIONAL TEAM SELECTION
  // ========================================

  function toggleNation(nation) {

    setSelectedNations((previous) =>
      previous.includes(nation)
        ? previous.filter((item) => item !== nation)
        : [...previous, nation]
    );

    resetPagination();

  }

  // ========================================
  // RESET ALL FILTERS
  // ========================================

  function resetFilters() {

    setSearch("");

    setSelectedNations([]);

    setPreferredSize("");

    setMaxPrice(null);

    resetPagination();

  }

  // ========================================
  // SEARCH AND FILTER PRODUCTS
  // ========================================

  const filteredProducts = nationalProducts.filter(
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

      const matchesNation =
        selectedNations.length === 0 ||
        selectedNations.includes(product.team);

      const matchesPrice =
        Number(product.price) <= priceLimit;

      return (
        matchesSearch &&
        matchesNation &&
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

  const remainingProducts = Math.max(
    0,
    filteredProducts.length -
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
      .getElementById("nc-results")
      ?.scrollIntoView({
        behavior: "smooth",
      });

  }

  // ========================================
  // NATIONAL COLLECTION PAGE DESIGN
  //
  // Global Header and Footer are rendered
  // by CustomerLayout.jsx.
  // ========================================

  return (

    <div className="nc-page">

      <main className="nc-main">

        {/* ========================================
            HERO SECTION
        ======================================== */}

        <section className="nc-hero">

          <div className="nc-hero-badge">

            ✦ WORLD CUP, EURO & COPA AMÉRICA EDITIONS

          </div>

          <h1>

            THE NATIONS <em>REPERTOIRE.</em>

          </h1>

          <div className="nc-hero-bottom">

            <p>

              Celebrate international football and
              represent your nation with our collection
              of national team jerseys. From modern
              matchday kits to unforgettable football
              heritage.

            </p>

            <div className="nc-hero-count">

              <strong>

                {nationalProducts.length}

              </strong>

              {" "}INTERNATIONAL KITS

              <span> · </span>

              {nations.length} NATIONS

            </div>

          </div>

        </section>

        {/* ========================================
            ALL NATIONS BUTTON
        ======================================== */}

        <div className="nc-category-bar">

          <button
            type="button"
            className="nc-all-nations"
            onClick={resetFilters}
          >

            ALL NATIONS ({nations.length})

          </button>

        </div>

        {/* ========================================
            COLLECTION LAYOUT
        ======================================== */}

        <div className="nc-layout">

          {/* ========================================
              FILTER SIDEBAR
          ======================================== */}

          <aside className="nc-filters">

            <div className="nc-filter-heading">

              <h2>☷ FILTERS</h2>

              <button
                type="button"
                onClick={resetFilters}
              >

                RESET ALL

              </button>

            </div>

            {/* NATIONAL TEAM FILTER */}

            <div className="nc-filter-group">

              <h3>SELECT NATIONS</h3>

              <div className="nc-nation-options">

                {nations.length === 0 ? (

                  <p className="nc-filter-empty">

                    No national teams available yet.

                  </p>

                ) : (

                  nations.map((nation) => (

                    <button
                      key={nation}
                      type="button"
                      className={
                        selectedNations.includes(nation)
                          ? "active"
                          : ""
                      }
                      aria-pressed={
                        selectedNations.includes(nation)
                      }
                      onClick={() => toggleNation(nation)}
                    >

                      {nation.toUpperCase()}

                    </button>

                  ))

                )}

              </div>

            </div>

            {/* PREFERRED SIZE */}

            <div className="nc-filter-group">

              <div className="nc-filter-title">

                <h3>SIZE</h3>

                <span>PREFERRED SIZE</span>

              </div>

              <div className="nc-size-options">

                {SIZES.map((size) => (

                  <button
                    key={size}
                    type="button"
                    className={
                      preferredSize === size
                        ? "active"
                        : ""
                    }
                    aria-pressed={preferredSize === size}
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

            {/* PRICE FILTER */}

            <div className="nc-filter-group">

              <div className="nc-filter-title">

                <h3>PRICE RANGE</h3>

                <span>

                  ₹0 — {money(priceLimit)}

                </span>

              </div>

              <input
                className="nc-price-slider"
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

              <div className="nc-price-labels">

                <span>₹0</span>

                <span>{money(highestPrice)}</span>

              </div>

            </div>

          </aside>

          {/* ========================================
              PRODUCT RESULTS
          ======================================== */}

          <section
            className="nc-results"
            id="nc-results"
          >

            {/* RESULTS AND SEARCH TOOLBAR */}

            <div className="nc-results-toolbar">

              <span>

                Showing{" "}

                <strong>

                  {visibleProducts.length}

                </strong>

                {" "}of {filteredProducts.length}

                {" "}International Kits

              </span>

              {/* SEARCH BOX - MOVED FROM OLD HEADER */}

              <div className="nc-page-search">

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
                  placeholder="Search national teams..."
                  aria-label="Search national jerseys"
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

              <div className="nc-empty">

                <h3>LOADING NATIONAL KITS...</h3>

                <p>

                  Preparing the international collection.

                </p>

              </div>

            ) : error ? (

              <div
                className="nc-empty nc-error"
                role="alert"
              >

                <h3>UNABLE TO LOAD JERSEYS</h3>

                <p>{error}</p>

              </div>

            ) : filteredProducts.length === 0 ? (

              <div className="nc-empty">

                <span className="nc-empty-icon">

                  ⚽

                </span>

                <h3>NO NATIONAL KITS FOUND</h3>

                <p>

                  {nationalProducts.length === 0
                    ? "New international jerseys will be available soon."
                    : "Try changing your selected filters."}

                </p>

                <div className="nc-empty-actions">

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

              <div className="nc-product-grid">

                {visibleProducts.map((product) => (

                  <NationalProduct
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

                <div className="nc-pagination">

                  {/* LOAD MORE PRODUCTS */}

                  {remainingProducts > 0 && (

                    <button
                      type="button"
                      className="nc-load-more"
                      onClick={() =>
                        setVisibleCount(
                          (previous) =>
                            previous + PRODUCTS_PER_PAGE
                        )
                      }
                    >

                      ↻ LOAD MORE NATIONAL KITS

                      {" "}({remainingProducts} REMAINING)

                    </button>

                  )}

                  {/* PAGE NUMBERS */}

                  {totalPages > 1 && (

                    <div className="nc-page-buttons">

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

        <section className="nc-services">

          <div>

            <span className="nc-service-icon">

              ♧

            </span>

            <h3>ALL INDIA DELIVERY</h3>

            <p>

              Free shipping on orders above ₹7,999.

            </p>

          </div>

          <div>

            <span className="nc-service-icon">

              ☆

            </span>

            <h3>INTERNATIONAL COLLECTION</h3>

            <p>

              Celebrate the nations and the beautiful game.

            </p>

          </div>

          <div>

            <span className="nc-service-icon">

              ↻

            </span>

            <h3>FIND YOUR PERFECT FIT</h3>

            <p>

              Choose your preferred jersey size.

            </p>

          </div>

          <div>

            <span className="nc-service-icon">

              ♙

            </span>

            <h3>CONVENIENT CHECKOUT</h3>

            <p>

              Cash on delivery available.

            </p>

          </div>

        </section>

        {/* ========================================
            PRIVATE VAULT NEWSLETTER
        ======================================== */}

        <section className="nc-newsletter">

          <span className="nc-newsletter-eyebrow">

            CLUB 7 PRIVATE VAULT ACCESS

          </span>

          <h2>

            FIRST TO KNOW. FIRST TO WEAR.

          </h2>

          <p>

            Discover new international kit drops,
            tournament collections and exclusive updates.

          </p>

          <form onSubmit={(e) => e.preventDefault()}>

            <input
              type="email"
              placeholder="Enter your VIP email address..."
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