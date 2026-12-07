import React, { useState } from "react";
import { Link } from "react-router-dom";

import { useWishlist } from "../Context/WishlistContext.jsx";
import { useCart } from "../Context/CartContext.jsx";

import "../style/Wishlist.css";

const API = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const SIZES = ["S", "M", "L", "XL", "XXL"];

/* =========================================
   FORMAT PRICE
========================================= */

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

/* =========================================
   PRODUCT IMAGE URL
========================================= */

function imageUrl(image) {

  if (!image) return "";

  if (
    image.startsWith("http://") ||
    image.startsWith("https://")
  ) {
    return image;
  }

  return `${API}/${image.replace(/^\/+/, "")}`;

}

/* =========================================
   COLLECTION LABEL
========================================= */

function collectionLabel(product) {

  if (product.category === "retro") {
    return "RETRO COLLECTION";
  }

  if (product.category === "training") {
    return "TRAINING & LIFESTYLE";
  }

  if (product.teamType === "national") {
    return "NATIONAL COLLECTION";
  }

  return "CLUB COLLECTION";

}

/* =========================================
   MATERIAL SYMBOLS ICON
========================================= */

function Icon({ name, className = "" }) {

  return (
    <span
      className={`material-symbols-outlined ${className}`}
      aria-hidden="true"
    >
      {name}
    </span>
  );

}

/* =========================================
   INDIVIDUAL WISHLIST PRODUCT CARD
========================================= */

function WishlistProduct({ product }) {

  const {
    removeFromWishlist,
    updating,
    loading,
  } = useWishlist();

  const {
    addToCart,
    cartItems,
  } = useCart();

  /* PRODUCT STATES */

  const [selectedSize, setSelectedSize] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [messageType, setMessageType] =
    useState("");

  const [removing, setRemoving] =
    useState(false);

  /* =========================================
     STOCK VALIDATION
  ========================================= */

  const stock = Number(product.stock) || 0;

  const quantityInCart = cartItems
    .filter(
      (item) => item.productId === product._id
    )
    .reduce(
      (total, item) => total + item.quantity,
      0
    );

  const availableQuantity = Math.max(
    0,
    stock - quantityInCart
  );

  const isAvailable =
    product.isActive !== false && stock > 0;

  /* =========================================
     DISPLAY PRODUCT MESSAGE
  ========================================= */

  function showMessage(text, type = "success") {

    setMessage(text);

    setMessageType(type);

  }

  /* =========================================
     ADD SAVED JERSEY TO CART
  ========================================= */

  function handleAddToCart() {

    setMessage("");

    if (!isAvailable) {

      showMessage(
        "This jersey is currently unavailable.",
        "error"
      );

      return;

    }

    if (!selectedSize) {

      showMessage(
        "Please select your jersey size.",
        "error"
      );

      return;

    }

    if (availableQuantity <= 0) {

      showMessage(
        "Maximum available stock is already in your cart.",
        "error"
      );

      return;

    }

    addToCart(product, selectedSize);

    showMessage(
      `${product.name} — Size ${selectedSize} added to cart.`
    );

  }

  /* =========================================
     REMOVE SAVED JERSEY
  ========================================= */

  async function handleRemove() {

    setMessage("");

    setRemoving(true);

    try {

      const result = await removeFromWishlist(
        product._id
      );

      if (!result.success) {

        showMessage(
          result.message || "Unable to remove jersey.",
          "error"
        );

      }

    } catch (err) {

      showMessage(
        err.message || "Something went wrong.",
        "error"
      );

    } finally {

      setRemoving(false);

    }

  }

  /* =========================================
     PRODUCT CARD DESIGN
  ========================================= */

  return (

    <article className="wl-product-card">

      {/* =========================================
          PRODUCT IMAGE
      ========================================= */}

      <div className="wl-product-image-wrap">

        <Link
          to={`/product/${product._id}`}
          className="wl-product-image-link"
        >

          {product.image ? (

            <img
              src={imageUrl(product.image)}
              alt={product.name}
              className="wl-product-image"
              loading="lazy"
            />

          ) : (

            <div className="wl-image-placeholder">

              <Icon name="checkroom" />

              <span>No image available</span>

            </div>

          )}

        </Link>

        {/* FEATURED BADGE */}

        {product.isFeatured && (

          <span className="wl-featured-badge">

            FEATURED

          </span>

        )}

        {/* REMOVE HEART BUTTON */}

        <button
          type="button"
          className="wl-heart-button"
          onClick={handleRemove}
          disabled={updating || loading || removing}
          aria-label={`Remove ${product.name} from wishlist`}
          title="Remove from wishlist"
        >

          <Icon
            name={
              removing
                ? "hourglass_top"
                : "favorite"
            }
          />

        </button>

        {/* SOLD OUT BADGE */}

        {!isAvailable && (

          <span className="wl-sold-out-badge">

            SOLD OUT

          </span>

        )}

      </div>

      {/* =========================================
          PRODUCT INFORMATION
      ========================================= */}

      <div className="wl-product-info">

        <span className="wl-product-category">

          {collectionLabel(product)}

        </span>

        <Link
          to={`/product/${product._id}`}
          className="wl-product-name-link"
        >

          <h2 className="wl-product-name">

            {product.name}

          </h2>

        </Link>

        <p className="wl-product-team">

          {product.team}

        </p>

        {/* PRICE AND STOCK */}

        <div className="wl-price-row">

          <span className="wl-product-price">

            {money(product.price)}

          </span>

          <span
            className={`wl-stock ${
              !isAvailable
                ? "wl-out-of-stock"
                : stock <= 5
                ? "wl-low-stock"
                : "wl-in-stock"
            }`}
          >

            {!isAvailable
              ? "Out of stock"
              : stock <= 5
              ? `Only ${stock} left`
              : "In stock"}

          </span>

        </div>

        {/* =========================================
            SIZE SELECTION
        ========================================= */}

        <div className="wl-size-section">

          <div className="wl-size-heading">

            <span>SELECT SIZE</span>

            {selectedSize && (

              <span className="wl-selected-size">

                {selectedSize}

              </span>

            )}

          </div>

          <div className="wl-size-options">

            {SIZES.map((size) => (

              <button
                key={size}
                type="button"
                className={`wl-size-button ${
                  selectedSize === size
                    ? "wl-size-active"
                    : ""
                }`}
                disabled={!isAvailable}
                aria-pressed={selectedSize === size}
                onClick={() => {

                  setSelectedSize(size);

                  setMessage("");

                }}
              >

                {size}

              </button>

            ))}

          </div>

        </div>

        {/* =========================================
            ADD TO CART
        ========================================= */}

        <button
          type="button"
          className="wl-add-cart-button"
          onClick={handleAddToCart}
          disabled={
            !isAvailable ||
            availableQuantity <= 0 ||
            removing
          }
        >

          <Icon name="shopping_bag" />

          {!isAvailable
            ? "SOLD OUT"
            : availableQuantity <= 0
            ? "STOCK LIMIT REACHED"
            : "ADD TO CART"}

        </button>

        {/* PRODUCT DETAILS LINK */}

        <Link
          to={`/product/${product._id}`}
          className="wl-view-product"
        >

          VIEW PRODUCT DETAILS

          <Icon name="arrow_forward" />

        </Link>

        {/* REMOVE PRODUCT BUTTON */}

        <button
          type="button"
          className="wl-remove-button"
          onClick={handleRemove}
          disabled={updating || loading || removing}
        >

          <Icon name="delete" />

          {removing
            ? "Removing..."
            : "Remove from wishlist"}

        </button>

        {/* =========================================
            PRODUCT MESSAGES
        ========================================= */}

        {message && (

          <div
            role={
              messageType === "error"
                ? "alert"
                : "status"
            }
            className={`wl-card-message ${
              messageType === "error"
                ? "wl-message-error"
                : "wl-message-success"
            }`}
          >

            <Icon
              name={
                messageType === "error"
                  ? "error"
                  : "check_circle"
              }
            />

            <span>{message}</span>

          </div>

        )}

      </div>

    </article>

  );

}

/* =========================================
   MAIN WISHLIST PAGE

   Global Header and Footer are rendered
   by CustomerLayout.jsx.
========================================= */

export default function Wishlist() {

  const {
    wishlistItems,
    wishlistCount,
    loading,
    updating,
    error,
    fetchWishlist,
    clearWishlist,
    clearError,
  } = useWishlist();

  const { cartCount } = useCart();

  /* =========================================
     PAGE STATES
  ========================================= */

  const [sort, setSort] =
    useState("recent");

  const [notice, setNotice] =
    useState("");

  const [clearing, setClearing] =
    useState(false);

  /* =========================================
     SORT SAVED PRODUCTS
  ========================================= */

  const sortedProducts = [...wishlistItems];

  if (sort === "price-low") {

    sortedProducts.sort(
      (a, b) => Number(a.price) - Number(b.price)
    );

  }

  if (sort === "price-high") {

    sortedProducts.sort(
      (a, b) => Number(b.price) - Number(a.price)
    );

  }

  if (sort === "name") {

    sortedProducts.sort(
      (a, b) => a.name.localeCompare(b.name)
    );

  }

  /* =========================================
     CLEAR ENTIRE WISHLIST
  ========================================= */

  async function handleClearWishlist() {

    if (wishlistCount === 0) return;

    const confirmed = window.confirm(
      "Are you sure you want to remove all jerseys from your wishlist?"
    );

    if (!confirmed) return;

    setNotice("");

    setClearing(true);

    clearError();

    try {

      const result = await clearWishlist();

      if (result.success) {

        setNotice(
          "Your wishlist has been cleared successfully."
        );

      }

    } finally {

      setClearing(false);

    }

  }

  /* =========================================
     WISHLIST PAGE DESIGN
  ========================================= */

  return (

    <div className="wl-page">

      <main className="wl-main">

        {/* =========================================
            BREADCRUMB
        ========================================= */}

        <div className="wl-breadcrumb">

          <Link to="/home">

            HOME

          </Link>

          <Icon name="chevron_right" />

          <span>

            WISHLIST

          </span>

        </div>

        {/* =========================================
            WISHLIST HERO
        ========================================= */}

        <section className="wl-hero">

          <div className="wl-hero-content">

            <div className="wl-eyebrow">

              <span className="wl-gold-line" />

              YOUR PERSONAL COLLECTION

            </div>

            <h1>

              THE <span>WISHLIST.</span>

            </h1>

            <p>

              Save your favourites. Own your passion.
              Keep the jerseys that define your football
              journey in one exclusive collection.

            </p>

          </div>

          <div className="wl-hero-icon">

            <Icon name="favorite" />

          </div>

        </section>

        {/* =========================================
            SUCCESS NOTICE
        ========================================= */}

        {notice && (

          <div
            className="wl-notice"
            role="status"
          >

            <Icon name="check_circle" />

            <span>{notice}</span>

            <button
              type="button"
              onClick={() => setNotice("")}
              aria-label="Dismiss message"
            >

              <Icon name="close" />

            </button>

          </div>

        )}

        {/* =========================================
            API ERROR
        ========================================= */}

        {error && (

          <div
            className="wl-error-banner"
            role="alert"
          >

            <Icon name="error" />

            <span>{error}</span>

            <button
              type="button"
              onClick={() => fetchWishlist()}
              disabled={loading || updating}
            >

              TRY AGAIN

            </button>

          </div>

        )}

        {/* =========================================
            LOADING STATE
        ========================================= */}

        {loading ? (

          <section
            className="wl-loading"
            role="status"
          >

            <div className="wl-spinner" />

            <h2>

              LOADING YOUR COLLECTION

            </h2>

            <p>

              Retrieving your saved jerseys...

            </p>

          </section>

        ) : error && wishlistCount === 0 ? (

          /* =========================================
             FAILED LOADING STATE
          ========================================= */

          <section className="wl-empty">

            <div className="wl-empty-icon">

              <Icon name="error_outline" />

            </div>

            <h2>

              UNABLE TO LOAD WISHLIST

            </h2>

            <p>

              Please check your connection and try again.

            </p>

            <button
              type="button"
              className="wl-primary-button"
              onClick={() => fetchWishlist()}
              disabled={updating}
            >

              TRY AGAIN

              <Icon name="refresh" />

            </button>

          </section>

        ) : wishlistCount === 0 ? (

          /* =========================================
             EMPTY WISHLIST
          ========================================= */

          <section className="wl-empty">

            <div className="wl-empty-icon">

              <Icon name="favorite_border" />

            </div>

            <span className="wl-empty-eyebrow">

              YOUR NEXT FAVOURITE AWAITS

            </span>

            <h2>

              YOUR WISHLIST IS EMPTY.

            </h2>

            <p>

              Discover iconic jerseys from legendary clubs,
              national teams and unforgettable football eras.
              Save your favourites by clicking the heart icon.

            </p>

            <Link
              to="/collections"
              className="wl-primary-button"
            >

              EXPLORE THE COLLECTION

              <Icon name="arrow_forward" />

            </Link>

            <Link
              to="/home"
              className="wl-secondary-link"
            >

              BACK TO HOME

            </Link>

          </section>

        ) : (

          /* =========================================
             SAVED PRODUCTS
          ========================================= */

          <section className="wl-collection">

            {/* =========================================
                WISHLIST TOOLBAR
            ========================================= */}

            <div className="wl-toolbar">

              <div className="wl-results-count">

                <Icon name="favorite" />

                <div>

                  <strong>

                    {wishlistCount}{" "}

                    {wishlistCount === 1
                      ? "SAVED JERSEY"
                      : "SAVED JERSEYS"}

                  </strong>

                  <small>

                    Your curated football collection

                  </small>

                </div>

              </div>

              {/* SORT AND CLEAR ACTIONS */}

              <div className="wl-toolbar-actions">

                <label className="wl-sort">

                  <span>

                    SORT BY

                  </span>

                  <select
                    value={sort}
                    onChange={(e) =>
                      setSort(e.target.value)
                    }
                  >

                    <option value="recent">

                      Recently Saved

                    </option>

                    <option value="price-low">

                      Price: Low to High

                    </option>

                    <option value="price-high">

                      Price: High to Low

                    </option>

                    <option value="name">

                      Name: A to Z

                    </option>

                  </select>

                </label>

                <button
                  type="button"
                  className="wl-clear-button"
                  onClick={handleClearWishlist}
                  disabled={updating || clearing}
                >

                  <Icon name="delete_sweep" />

                  {clearing
                    ? "CLEARING..."
                    : "CLEAR WISHLIST"}

                </button>

              </div>

            </div>

            {/* =========================================
                PRODUCT GRID
            ========================================= */}

            <div className="wl-product-grid">

              {sortedProducts.map((product) => (

                <WishlistProduct
                  key={product._id}
                  product={product}
                />

              ))}

            </div>

            {/* =========================================
                SHOPPING ACTIONS
            ========================================= */}

            <div className="wl-shopping-actions">

              <Link
                to="/collections"
                className="wl-outline-button"
              >

                <Icon name="arrow_back" />

                CONTINUE SHOPPING

              </Link>

              <Link
                to="/cart"
                className="wl-primary-button"
              >

                <Icon name="shopping_bag" />

                VIEW CART ({cartCount})

                <Icon name="arrow_forward" />

              </Link>

            </div>

          </section>

        )}

        {/* =========================================
            SERVICE INFORMATION
        ========================================= */}

        <section className="wl-benefits">

          {/* DELIVERY */}

          <div className="wl-benefit">

            <Icon name="local_shipping" />

            <div>

              <h3>

                DELIVERY ACROSS INDIA

              </h3>

              <p>

                Football passion delivered to your door.

              </p>

            </div>

          </div>

          {/* PERSONAL VAULT */}

          <div className="wl-benefit">

            <Icon name="favorite" />

            <div>

              <h3>

                YOUR PERSONAL VAULT

              </h3>

              <p>

                Saved jerseys linked to your account.

              </p>

            </div>

          </div>

          {/* CASH ON DELIVERY */}

          <div className="wl-benefit">

            <Icon name="payments" />

            <div>

              <h3>

                CASH ON DELIVERY

              </h3>

              <p>

                Pay when your order arrives.

              </p>

            </div>

          </div>

        </section>

      </main>

      {/* =========================================
          GLOBAL FOOTER

          Rendered by CustomerLayout.jsx.
      ========================================= */}

    </div>

  );

}