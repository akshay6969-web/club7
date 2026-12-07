import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../Context/CartContext.jsx";
import { useWishlist } from "../Context/WishlistContext.jsx";
import "../style/RetroCollection.css";

const API = "http://localhost:5000";

const SIZES = ["S", "M", "L", "XL", "XXL"];

const PRODUCTS_PER_PAGE = 12;

function money(value) {
  return `₹${Number(value).toLocaleString("en-IN")}`;
}

/* =========================================
   RETRO PRODUCT CARD
========================================= */

function RetroProduct({ product, preferredSize }) {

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

  /* =========================================
     WISHLIST HANDLER
  ========================================= */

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

  /* =========================================
     ADD TO CART HANDLER
  ========================================= */

  function handleAddToCart() {

    if (!size) {

      setMessage("Please select your jersey size.");

      return;

    }

    if (product.stock <= 0) {

      setMessage("This jersey is out of stock.");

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

    <article className="rc-product-card">

      {/* PRODUCT BADGE AND WISHLIST */}

      <div className="rc-product-top">

        <span className="rc-product-badge">

          {product.isFeatured
            ? "FEATURED"
            : "RETRO KIT"}

        </span>

        <button
          type="button"
          className={`rc-wishlist ${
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

      <div className="rc-product-image">

        <Link to={`/product/${product._id}`}>

          <img
            src={`${API}${product.image}`}
            alt={product.name}
            loading="lazy"
          />

        </Link>

      </div>

      {/* PRODUCT INFORMATION */}

      <div className="rc-product-info">

        <span className="rc-product-team">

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

        <div className="rc-product-price">

          <strong>{money(product.price)}</strong>

        </div>

        {/* STOCK STATUS */}

        <p
          className={
            product.stock > 0
              ? "rc-in-stock"
              : "rc-out-of-stock"
          }
        >

          {product.stock > 0
            ? `${product.stock} in stock`
            : "Out of stock"}

        </p>

        {/* QUICK SIZE SELECTION */}

        <div className="rc-quick-size">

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
          className="rc-add-cart"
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
            className="rc-cart-message"
            role="status"
          >

            {message}

          </p>

        )}

        {/* WISHLIST MESSAGE */}

        {wishlistMessage && (

          <p
            className="rc-cart-message"
            role="status"
          >

            {wishlistMessage}

          </p>

        )}

      </div>

    </article>

  );

}

/* =========================================
   RETRO COLLECTION PAGE
========================================= */

export default function RetroCollection() {

  /* =========================================
     PRODUCT STATES
  ========================================= */

  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [retryVersion, setRetryVersion] =
    useState(0);

  /* =========================================
     SEARCH AND FILTER STATES
  ========================================= */

  const [search, setSearch] = useState("");

  const [selectedTeams, setSelectedTeams] =
    useState([]);

  const [teamType, setTeamType] =
    useState("all");

  const [preferredSize, setPreferredSize] =
    useState("");

  const [maxPrice, setMaxPrice] =
    useState(null);

  const [sort, setSort] =
    useState("featured");

  /* =========================================
     PAGINATION STATES
  ========================================= */

  const [page, setPage] = useState(1);

  const [visibleCount, setVisibleCount] =
    useState(PRODUCTS_PER_PAGE);

  const [resetVersion, setResetVersion] =
    useState(0);

  /* =========================================
     LOAD PRODUCTS FROM BACKEND
  ========================================= */

  useEffect(() => {

    const controller = new AbortController();

    async function loadProducts() {

      try {

        setLoading(true);

        setError("");

        const response = await fetch(
          `${API}/api/products`,
          {
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {

          throw new Error(
            data.message ||
            "Unable to load retro jerseys."
          );

        }

        if (!controller.signal.aborted) {

          setProducts(data.products || []);

        }

      } catch (err) {

        if (
          err.name !== "AbortError" &&
          !controller.signal.aborted
        ) {

          setError(err.message);

        }

      } finally {

        if (!controller.signal.aborted) {

          setLoading(false);

        }

      }

    }

    loadProducts();

    return () => controller.abort();

  }, [retryVersion]);

  /* =========================================
     RETRO PRODUCT CLASSIFICATION
  ========================================= */

  const retroProducts = products.filter(
    (product) => product.category === "retro"
  );

  const clubProducts = retroProducts.filter(
    (product) => product.teamType === "club"
  );

  const nationalProducts = retroProducts.filter(
    (product) => product.teamType === "national"
  );

  const typeProducts = retroProducts.filter(
    (product) =>
      teamType === "all" ||
      product.teamType === teamType
  );

  /* =========================================
     GENERATE TEAM NAMES
  ========================================= */

  const teams = [
    ...new Set(
      typeProducts.map(
        (product) => product.team
      )
    ),
  ].sort((a, b) => a.localeCompare(b));

  /* =========================================
     PRICE RANGE
  ========================================= */

  const highestPrice = Math.max(
    10000,
    ...retroProducts.map(
      (product) => Number(product.price)
    )
  );

  const priceLimit = maxPrice ?? highestPrice;

  /* =========================================
     RESET PAGINATION
  ========================================= */

  function resetPagination() {

    setPage(1);

    setVisibleCount(PRODUCTS_PER_PAGE);

  }

  /* =========================================
     TEAM SELECTION
  ========================================= */

  function toggleTeam(team) {

    setSelectedTeams((previous) =>
      previous.includes(team)
        ? previous.filter((item) => item !== team)
        : [...previous, team]
    );

    resetPagination();

  }

  /* =========================================
     TEAM TYPE SELECTION
  ========================================= */

  function changeTeamType(type) {

    setTeamType(type);

    setSelectedTeams([]);

    resetPagination();

  }

  /* =========================================
     RESET ALL FILTERS
  ========================================= */

  function resetFilters() {

    setSearch("");

    setSelectedTeams([]);

    setTeamType("all");

    setPreferredSize("");

    setMaxPrice(null);

    setSort("featured");

    setResetVersion((previous) => previous + 1);

    resetPagination();

  }

  /* =========================================
     RETRY PRODUCT REQUEST
  ========================================= */

  function retryProducts() {

    resetPagination();

    setError("");

    setLoading(true);

    setRetryVersion((previous) => previous + 1);

  }

  /* =========================================
     SEARCH AND FILTER PRODUCTS
  ========================================= */

  const filteredProducts = typeProducts.filter(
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

  /* =========================================
     SORT PRODUCTS
  ========================================= */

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

  /* =========================================
     PAGINATION
  ========================================= */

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
      .getElementById("rc-results")
      ?.scrollIntoView({
        behavior: "smooth",
      });

  }

  /* =========================================
     RETRO COLLECTION PAGE DESIGN

     Global Header and Footer are rendered
     by CustomerLayout.jsx.
  ========================================= */

  return (

    <div className="rc-page">

      <main className="rc-main">

        {/* =========================================
            BREADCRUMB
        ========================================= */}

        <div className="rc-breadcrumb">

          <Link to="/home">

            HOME

          </Link>

          <span>/</span>

          <Link to="/collections">

            COLLECTIONS

          </Link>

          <span>/</span>

          <strong>

            RETRO COLLECTION

          </strong>

        </div>

        {/* =========================================
            HERO SECTION
        ========================================= */}

        <section className="rc-hero">

          <div className="rc-hero-badge">

            ✦ THE FOOTBALL HERITAGE VAULT

          </div>

          <h1>

            THE RETRO <em>REPERTOIRE.</em>

          </h1>

          <div className="rc-hero-bottom">

            <p>

              Relive the golden eras of football.
              Discover iconic club and international
              jerseys inspired by unforgettable
              moments, legendary players and the
              timeless heritage of the beautiful game.

            </p>

            <div className="rc-hero-count">

              <small>

                CLUB 7 RETRO ARCHIVE

              </small>

              <strong>

                {retroProducts.length} RETRO KITS

              </strong>

              <span>

                {new Set(
                  retroProducts.map(
                    (product) => product.team
                  )
                ).size} CLUBS & NATIONS

              </span>

            </div>

          </div>

        </section>

        {/* =========================================
            COLLECTION CATEGORY TABS
        ========================================= */}

        <div className="rc-category-bar">

          <button
            type="button"
            className={
              teamType === "all" ? "active" : ""
            }
            aria-pressed={teamType === "all"}
            onClick={resetFilters}
          >

            ALL RETRO KITS ({retroProducts.length})

          </button>

          <button
            type="button"
            className={
              teamType === "club" ? "active" : ""
            }
            aria-pressed={teamType === "club"}
            onClick={() => changeTeamType("club")}
          >

            CLUB LEGENDS ({clubProducts.length})

          </button>

          <button
            type="button"
            className={
              teamType === "national" ? "active" : ""
            }
            aria-pressed={teamType === "national"}
            onClick={() => changeTeamType("national")}
          >

            INTERNATIONAL CLASSICS ({nationalProducts.length})

          </button>

        </div>

        {/* =========================================
            COLLECTION LAYOUT
        ========================================= */}

        <div className="rc-layout">

          {/* =========================================
              FILTER SIDEBAR
          ========================================= */}

          <aside className="rc-filters">

            <div className="rc-filter-heading">

              <h2>☷ FILTERS</h2>

              <button
                type="button"
                onClick={resetFilters}
              >

                RESET ALL

              </button>

            </div>

            {/* CLUBS AND NATIONS FILTER */}

            <div className="rc-filter-group">

              <h3>CLUBS & NATIONS</h3>

              {teams.length === 0 ? (

                <p className="rc-filter-empty">

                  No retro teams available yet.

                </p>

              ) : (

                <div className="rc-team-options">

                  {teams.map((team) => (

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

                  ))}

                </div>

              )}

            </div>

            {/* PREFERRED SIZE */}

            <div className="rc-filter-group">

              <div className="rc-filter-title">

                <h3>SIZE</h3>

                <span>PREFERRED SIZE</span>

              </div>

              <div className="rc-size-options">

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

            <div className="rc-filter-group">

              <div className="rc-filter-title">

                <h3>PRICE BRACKET</h3>

                <span>

                  ₹0 — {money(priceLimit)}

                </span>

              </div>

              <input
                type="range"
                className="rc-price-slider"
                aria-label="Maximum jersey price"
                min="0"
                max={highestPrice}
                step="1"
                value={priceLimit}
                onChange={(e) => {

                  setMaxPrice(Number(e.target.value));

                  resetPagination();

                }}
              />

              <div className="rc-price-labels">

                <span>₹0</span>

                <span>

                  {money(highestPrice)}

                </span>

              </div>

            </div>

          </aside>

          {/* =========================================
              PRODUCT RESULTS
          ========================================= */}

          <section
            className="rc-results"
            id="rc-results"
          >

            {/* =========================================
                RESULTS TOOLBAR
            ========================================= */}

            <div className="rc-results-toolbar">

              <div className="rc-results-count">

                <span>

                  SHOWING{" "}

                  <strong>

                    {visibleProducts.length}

                  </strong>

                  {" "}OF {filteredProducts.length}

                  {" "}RETRO KITS

                </span>

                {/* ACTIVE TEAM FILTERS */}

                <div className="rc-active-filters">

                  {selectedTeams.map((team) => (

                    <button
                      key={team}
                      type="button"
                      aria-label={`Remove ${team} filter`}
                      onClick={() => toggleTeam(team)}
                    >

                      {team} ×

                    </button>

                  ))}

                </div>

              </div>

              {/* =========================================
                  SEARCH AND SORTING CONTROLS
              ========================================= */}

              <div className="rc-toolbar-controls">

                {/* SEARCH MOVED FROM OLD HEADER */}

                <div className="rc-page-search">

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

                    <circle
                      cx="11"
                      cy="11"
                      r="7"
                    />

                    <path d="m20 20-4-4" />

                  </svg>

                  <input
                    type="search"
                    placeholder="Search retro kits..."
                    aria-label="Search retro jerseys"
                    value={search}
                    onChange={(e) => {

                      setSearch(e.target.value);

                      resetPagination();

                    }}
                  />

                </div>

                {/* PRODUCT SORTING */}

                <div className="rc-sort">

                  <label htmlFor="retro-sort">

                    SORT BY:

                  </label>

                  <select
                    id="retro-sort"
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

                </div>

              </div>

            </div>

            {/* =========================================
                LOADING / ERROR / PRODUCTS
            ========================================= */}

            {loading ? (

              <div className="rc-empty">

                <span className="rc-empty-icon">

                  ⚽

                </span>

                <h3>

                  OPENING THE RETRO VAULT...

                </h3>

                <p>

                  Loading the collection.

                </p>

              </div>

            ) : error ? (

              <div
                className="rc-empty rc-error"
                role="alert"
              >

                <h3>

                  UNABLE TO LOAD COLLECTION

                </h3>

                <p>{error}</p>

                <div className="rc-empty-actions">

                  <button
                    type="button"
                    onClick={retryProducts}
                  >

                    TRY AGAIN

                  </button>

                </div>

              </div>

            ) : visibleProducts.length === 0 ? (

              <div className="rc-empty">

                <span className="rc-empty-icon">

                  ⚽

                </span>

                <h3>

                  NO RETRO KITS FOUND

                </h3>

                <p>

                  {retroProducts.length === 0
                    ? "New retro jerseys will be available soon."
                    : "Try changing your search or filters."}

                </p>

                <div className="rc-empty-actions">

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

              <>

                {/* =========================================
                    PRODUCT GRID
                ========================================= */}

                <div className="rc-product-grid">

                  {visibleProducts.map((product) => (

                    <RetroProduct
                      key={`${product._id}-${resetVersion}`}
                      product={product}
                      preferredSize={preferredSize}
                    />

                  ))}

                </div>

                {/* =========================================
                    PAGINATION
                ========================================= */}

                {totalPages > 1 && (

                  <div className="rc-pagination">

                    {remainingProducts > 0 && (

                      <button
                        type="button"
                        className="rc-load-more"
                        onClick={() =>
                          setVisibleCount(
                            (previous) =>
                              previous + PRODUCTS_PER_PAGE
                          )
                        }
                      >

                        LOAD MORE RETRO KITS ↓

                      </button>

                    )}

                    <div className="rc-page-buttons">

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
                      ).map((pageNumber) => (

                        <button
                          key={pageNumber}
                          type="button"
                          className={
                            pageNumber >= page &&
                            pageNumber <= lastVisiblePage
                              ? "active"
                              : ""
                          }
                          aria-current={
                            pageNumber === page
                              ? "page"
                              : undefined
                          }
                          onClick={() =>
                            changePage(pageNumber)
                          }
                        >

                          {pageNumber}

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

                  </div>

                )}

              </>

            )}

          </section>

        </div>

        {/* =========================================
            STORE SERVICES
        ========================================= */}

        <section className="rc-services">

          <div>

            <span className="rc-service-icon">

              ♧

            </span>

            <div>

              <h3>FOOTBALL HERITAGE</h3>

              <p>

                Discover jerseys inspired by iconic
                moments in football history.

              </p>

            </div>

          </div>

          <div>

            <span className="rc-service-icon">

              ♢

            </span>

            <div>

              <h3>FREE SHIPPING</h3>

              <p>

                On orders above ₹7,999.

              </p>

            </div>

          </div>

          <div>

            <span className="rc-service-icon">

              ◎

            </span>

            <div>

              <h3>FIND YOUR FIT</h3>

              <p>

                Choose your preferred jersey size
                from S to XXL.

              </p>

            </div>

          </div>

          <div>

            <span className="rc-service-icon">

              ₹

            </span>

            <div>

              <h3>CASH ON DELIVERY</h3>

              <p>

                Pay when your order arrives.

              </p>

            </div>

          </div>

        </section>

        {/* =========================================
            NEWSLETTER
        ========================================= */}

        <section className="rc-newsletter">

          <span className="rc-newsletter-eyebrow">

            ✦ THE PRIVATE VAULT

          </span>

          <h2>

            LEGENDS NEVER FADE.

          </h2>

          <p>

            Stay connected with the world of football
            heritage, timeless jerseys and future
            Club 7 retro collections.

          </p>

          <form onSubmit={(e) => e.preventDefault()}>

            <input
              type="email"
              placeholder="Enter your email address"
              aria-label="Newsletter email"
              disabled
            />

            <button type="submit" disabled>

              JOIN THE VAULT

            </button>

          </form>

          <small>

            Newsletter service coming soon.

          </small>

        </section>

      </main>

      {/* =========================================
          GLOBAL FOOTER

          Rendered by CustomerLayout.jsx.
      ========================================= */}

    </div>

  );

}