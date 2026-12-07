import React, { useEffect, useState } from "react";
import {
  Link,
  useParams,
  useNavigate,
} from "react-router-dom";

import { useCart } from "../Context/CartContext.jsx";
import { useWishlist } from "../Context/WishlistContext.jsx";
import "../style/ProductDetails.css";

const API = "http://localhost:5000";

const SIZES = ["S", "M", "L", "XL", "XXL"];

// Format price in Indian currency
function money(value) {
  return `₹${Number(value).toLocaleString("en-IN")}`;
}

// Product image URL
function imageUrl(image) {
  if (!image) return "";

  if (image.startsWith("http")) {
    return image;
  }

  return `${API}${image}`;
}

// Collection route
function collectionPath(product) {
  if (product.category === "retro") {
    return "/retro-collection";
  }

  if (product.category === "training") {
    return "/training-collection";
  }

  if (product.teamType === "national") {
    return "/national-collection";
  }

  return "/club-collection";
}

/* =========================================
   RELATED PRODUCT CARD
========================================= */

function RelatedProduct({ product }) {

  const {
    isInWishlist,
    toggleWishlist,
    updating,
    loading: wishlistLoading,
  } = useWishlist();

  const isSaved = isInWishlist(product._id);

  const [wishlistMessage, setWishlistMessage] =
    useState("");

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

  return (

    <article className="pd-related-wrapper">

      <button
        type="button"
        className={`pd-related-wishlist ${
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

      <Link
        to={`/product/${product._id}`}
        className="pd-related-card"
      >

        <div className="pd-related-image">

          {product.isFeatured && (

            <span className="pd-product-badge">

              FEATURED

            </span>

          )}

          <img
            src={imageUrl(product.image)}
            alt={product.name}
            loading="lazy"
          />

        </div>

        <div className="pd-related-info">

          <span className="pd-related-team">

            {product.team}

          </span>

          <h3>{product.name}</h3>

          <strong>{money(product.price)}</strong>

          <span
            className={
              product.stock > 0
                ? "pd-in-stock"
                : "pd-out-of-stock"
            }
          >

            {product.stock > 0
              ? "In Stock"
              : "Sold Out"}

          </span>

          <span className="pd-related-link">

            VIEW PRODUCT ↗

          </span>

        </div>

      </Link>

      {wishlistMessage && (

        <p
          className="pd-related-wishlist-message"
          role="status"
        >

          {wishlistMessage}

        </p>

      )}

    </article>

  );

}

/* =========================================
   MAIN PRODUCT DETAILS PAGE
========================================= */

export default function ProductDetails() {

  const { id } = useParams();

  const navigate = useNavigate();

  const {
    cartItems,
    addToCart,
  } = useCart();

  const {
    isInWishlist,
    toggleWishlist,
    updating,
    loading: wishlistLoading,
  } = useWishlist();

  /* =========================================
     PRODUCT STATES
  ========================================= */

  const [product, setProduct] = useState(null);

  const [relatedProducts, setRelatedProducts] =
    useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  /* =========================================
     WISHLIST STATES
  ========================================= */

  const [wishlistMessage, setWishlistMessage] =
    useState(null);

  const isSaved = product
    ? isInWishlist(product._id)
    : false;

  /* =========================================
     PURCHASE STATES
  ========================================= */

  const [selectedSize, setSelectedSize] =
    useState("");

  const [quantity, setQuantity] = useState(1);

  const [message, setMessage] = useState("");

  const [messageType, setMessageType] =
    useState("");

  const [activeTab, setActiveTab] =
    useState("description");

  /* =========================================
     LOAD SELECTED PRODUCT
  ========================================= */

  useEffect(() => {

    const controller = new AbortController();

    setProduct(null);

    setRelatedProducts([]);

    setLoading(true);

    setError("");

    setSelectedSize("");

    setQuantity(1);

    setMessage("");

    setMessageType("");

    setWishlistMessage(null);

    setActiveTab("description");

    async function loadProduct() {

      try {

        const response = await fetch(
          `${API}/api/products/${id}`,
          {
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {

          throw new Error(
            data.message || "Unable to load product."
          );

        }

        if (!data.product) {

          throw new Error("Product not found.");

        }

        if (controller.signal.aborted) return;

        setProduct(data.product);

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

    loadProduct();

    return () => controller.abort();

  }, [id]);

  /* =========================================
     LOAD RELATED PRODUCTS
  ========================================= */

  useEffect(() => {

    if (!product) return;

    const controller = new AbortController();

    async function loadRelatedProducts() {

      try {

        const response = await fetch(
          `${API}/api/products`,
          {
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) return;

        const allProducts = data.products || [];

        const otherProducts = allProducts.filter(
          (item) =>
            item._id !== product._id &&
            item.isActive
        );

        // Prioritize the same team and category

        const score = (item) => {

          let value = 0;

          if (
            String(item.team).toLowerCase() ===
            String(product.team).toLowerCase()
          ) {

            value += 4;

          }

          if (item.category === product.category) {

            value += 3;

          }

          if (item.teamType === product.teamType) {

            value += 2;

          }

          if (item.isFeatured) {

            value += 1;

          }

          return value;

        };

        const related = otherProducts
          .sort((a, b) => score(b) - score(a))
          .slice(0, 4);

        if (!controller.signal.aborted) {

          setRelatedProducts(related);

        }

      } catch (err) {

        if (
          err.name !== "AbortError" &&
          !controller.signal.aborted
        ) {

          console.error(
            "Unable to load related products:",
            err
          );

        }

      }

    }

    loadRelatedProducts();

    return () => controller.abort();

  }, [product]);

  /* =========================================
     CART STOCK VALIDATION
  ========================================= */

  const quantityInCart = product
    ? cartItems
        .filter(
          (item) =>
            item.productId === product._id
        )
        .reduce(
          (sum, item) => sum + item.quantity,
          0
        )
    : 0;

  const availableQuantity = product
    ? Math.max(
        0,
        Number(product.stock) - quantityInCart
      )
    : 0;

  useEffect(() => {

    setQuantity((previous) =>
      Math.max(
        1,
        Math.min(previous, availableQuantity)
      )
    );

  }, [availableQuantity]);

  /* =========================================
     WISHLIST HANDLER
  ========================================= */

  async function handleWishlist() {

    if (!product) return;

    const productId = product._id;

    setWishlistMessage(null);

    try {

      const result = await toggleWishlist(productId);

      if (result.success) {

        setWishlistMessage({

          productId,

          text: isSaved
            ? "Removed from wishlist."
            : "Added to wishlist successfully!",

          type: "success",

        });

      } else {

        setWishlistMessage({

          productId,

          text:
            result.message ||
            "Unable to update wishlist.",

          type: "error",

        });

      }

    } catch (err) {

      setWishlistMessage({

        productId,

        text: err.message || "Something went wrong.",

        type: "error",

      });

    }

  }

  /* =========================================
     PRODUCT SELECTION HANDLERS
  ========================================= */

  function showMessage(text, type) {

    setMessage(text);

    setMessageType(type);

  }

  function selectSize(size) {

    setSelectedSize(size);

    setMessage("");

    setMessageType("");

  }

  function increaseQuantity() {

    if (quantity < availableQuantity) {

      setQuantity((previous) => previous + 1);

      setMessage("");

    }

  }

  function decreaseQuantity() {

    if (quantity > 1) {

      setQuantity((previous) => previous - 1);

      setMessage("");

    }

  }

  /* =========================================
     VALIDATE PURCHASE SELECTION
  ========================================= */

  function validateSelection() {

    if (!product) return false;

    if (product.stock <= 0) {

      showMessage(
        "This jersey is currently sold out.",
        "error"
      );

      return false;

    }

    if (!selectedSize) {

      showMessage(
        "Please select your jersey size.",
        "error"
      );

      return false;

    }

    if (
      quantity < 1 ||
      quantity > availableQuantity
    ) {

      showMessage(
        "Maximum available stock reached.",
        "error"
      );

      return false;

    }

    return true;

  }

  /* =========================================
     ADD TO CART
  ========================================= */

  function handleAddToCart() {

    if (!validateSelection()) return;

    for (let i = 0; i < quantity; i++) {

      addToCart(product, selectedSize);

    }

    showMessage(
      `${quantity} jersey(s), size ${selectedSize}, added to your cart.`,
      "success"
    );

    setQuantity(1);

  }

  /* =========================================
     BUY NOW
  ========================================= */

  function handleBuyNow() {

    if (!validateSelection()) return;

    for (let i = 0; i < quantity; i++) {

      addToCart(product, selectedSize);

    }

    navigate("/checkout");

  }

  /* =========================================
     PRODUCT DETAILS PAGE DESIGN

     Global Header and Footer are rendered
     by CustomerLayout.jsx.
  ========================================= */

  return (

    <div className="pd-page">

      <main className="pd-main">

        {/* =========================================
            LOADING STATE
        ========================================= */}

        {loading && (

          <div
            className="pd-state"
            role="status"
          >

            <div className="pd-loader" />

            <h2>LOADING YOUR KIT...</h2>

            <p>

              Retrieving product information.

            </p>

          </div>

        )}

        {/* =========================================
            ERROR STATE
        ========================================= */}

        {!loading && error && (

          <div
            className="pd-state pd-error-state"
            role="alert"
          >

            <span className="pd-state-icon">

              !

            </span>

            <h2>PRODUCT UNAVAILABLE.</h2>

            <p>{error}</p>

            <Link
              to="/collections"
              className="pd-gold-button"
            >

              EXPLORE COLLECTIONS ↗

            </Link>

          </div>

        )}

        {/* =========================================
            PRODUCT DETAILS
        ========================================= */}

        {!loading && !error && product && (

          <>

            {/* BREADCRUMB */}

            <div className="pd-breadcrumb">

              <Link to="/home">

                HOME

              </Link>

              <span>/</span>

              <Link to="/collections">

                SHOP

              </Link>

              <span>/</span>

              <Link to={collectionPath(product)}>

                {product.category.toUpperCase()}

              </Link>

              <span>/</span>

              <span className="pd-current">

                {product.name}

              </span>

            </div>

            {/* =========================================
                PRODUCT GRID
            ========================================= */}

            <section className="pd-product-grid">

              {/* PRODUCT IMAGE GALLERY */}

              <div className="pd-gallery">

                <div className="pd-main-image">

                  <span className="pd-product-badge">

                    {product.isFeatured
                      ? "FEATURED"
                      : `${product.category.toUpperCase()} KIT`}

                  </span>

                  <img
                    src={imageUrl(product.image)}
                    alt={product.name}
                  />

                </div>

                <div className="pd-gallery-bottom">

                  <div className="pd-thumbnail">

                    <img
                      src={imageUrl(product.image)}
                      alt={`${product.name} thumbnail`}
                    />

                  </div>

                  <span>

                    PRODUCT VIEW / 01

                  </span>

                </div>

              </div>

              {/* =========================================
                  PRODUCT INFORMATION
              ========================================= */}

              <div className="pd-product-info">

                <div className="pd-eyebrow">

                  {product.teamType === "national"
                    ? "NATIONAL COLLECTION"
                    : "CLUB COLLECTION"}

                  {" / "}

                  {product.category.toUpperCase()}

                </div>

                <span className="pd-team">

                  {product.team}

                </span>

                <h1>

                  {product.name}

                </h1>

                {/* PRODUCT PRICE AND STOCK */}

                <div className="pd-price-row">

                  <strong className="pd-price">

                    {money(product.price)}

                  </strong>

                  <span
                    className={
                      product.stock > 0
                        ? "pd-in-stock"
                        : "pd-out-of-stock"
                    }
                  >

                    <span className="pd-stock-dot" />

                    {product.stock > 0
                      ? "IN STOCK"
                      : "SOLD OUT"}

                  </span>

                </div>

                <p className="pd-stock-text">

                  {product.stock > 0
                    ? `${product.stock} units available`
                    : "Currently unavailable"}

                </p>

                <p className="pd-description">

                  {product.description?.trim() ||
                    "Explore this jersey from the Club 7 football collection."}

                </p>

                <div className="pd-divider" />

                {/* =========================================
                    SIZE SELECTION
                ========================================= */}

                <div className="pd-size-section">

                  <div className="pd-option-heading">

                    <strong>

                      SELECT SIZE

                    </strong>

                    <span>

                      {selectedSize
                        ? `Selected: ${selectedSize}`
                        : "Choose your size"}

                    </span>

                  </div>

                  <div className="pd-size-options">

                    {SIZES.map((size) => (

                      <button
                        type="button"
                        key={size}
                        className={
                          selectedSize === size
                            ? "pd-size-button active"
                            : "pd-size-button"
                        }
                        onClick={() =>
                          selectSize(size)
                        }
                        disabled={product.stock <= 0}
                        aria-pressed={
                          selectedSize === size
                        }
                      >

                        {size}

                      </button>

                    ))}

                  </div>

                </div>

                {/* =========================================
                    QUANTITY SELECTION
                ========================================= */}

                <div className="pd-quantity-section">

                  <div className="pd-option-heading">

                    <strong>

                      QUANTITY

                    </strong>

                    <span>

                      {quantityInCart > 0
                        ? `${quantityInCart} already in cart`
                        : `${availableQuantity} available to add`}

                    </span>

                  </div>

                  <div className="pd-quantity-row">

                    <div className="pd-quantity-control">

                      <button
                        type="button"
                        onClick={decreaseQuantity}
                        disabled={
                          quantity <= 1 ||
                          availableQuantity === 0
                        }
                        aria-label="Decrease quantity"
                      >

                        −

                      </button>

                      <span>

                        {availableQuantity > 0
                          ? quantity
                          : 0}

                      </span>

                      <button
                        type="button"
                        onClick={increaseQuantity}
                        disabled={
                          quantity >= availableQuantity
                        }
                        aria-label="Increase quantity"
                      >

                        +

                      </button>

                    </div>

                    {/* ITEM TOTAL */}

                    <div className="pd-subtotal">

                      <small>

                        ITEM TOTAL

                      </small>

                      <strong>

                        {money(
                          product.price *
                          (availableQuantity > 0
                            ? quantity
                            : 0)
                        )}

                      </strong>

                    </div>

                  </div>

                </div>

                {/* =========================================
                    PURCHASE BUTTONS
                ========================================= */}

                <div className="pd-purchase-buttons">

                  <button
                    type="button"
                    className="pd-add-cart"
                    onClick={handleAddToCart}
                    disabled={
                      availableQuantity <= 0
                    }
                  >

                    {product.stock <= 0
                      ? "SOLD OUT"
                      : availableQuantity <= 0
                      ? "MAXIMUM STOCK IN CART"
                      : "＋ ADD TO CART"}

                  </button>

                  <button
                    type="button"
                    className="pd-buy-now"
                    onClick={handleBuyNow}
                    disabled={
                      availableQuantity <= 0
                    }
                  >

                    BUY NOW ↗

                  </button>

                </div>

                {/* =========================================
                    PRODUCT WISHLIST BUTTON
                ========================================= */}

                <button
                  type="button"
                  className={`pd-wishlist-button ${
                    isSaved ? "wishlist-saved" : ""
                  }`}
                  aria-pressed={isSaved}
                  onClick={handleWishlist}
                  disabled={updating || wishlistLoading}
                >

                  <span className="pd-wishlist-icon">

                    {isSaved ? "♥" : "♡"}

                  </span>

                  {isSaved
                    ? "SAVED TO WISHLIST"
                    : "ADD TO WISHLIST"}

                </button>

                {/* WISHLIST MESSAGE */}

                {wishlistMessage?.productId === product._id && (

                  <div
                    className={`pd-message ${wishlistMessage.type}`}
                    role="status"
                  >

                    <span>

                      {wishlistMessage.text}

                    </span>

                    {wishlistMessage.type === "success" &&
                      isSaved && (

                        <Link to="/wishlist">

                          VIEW WISHLIST ↗

                        </Link>

                      )}

                  </div>

                )}

                {/* CART MESSAGE */}

                {message && (

                  <div
                    className={`pd-message ${messageType}`}
                    role="status"
                  >

                    <span>{message}</span>

                    {messageType === "success" && (

                      <Link to="/cart">

                        VIEW CART ↗

                      </Link>

                    )}

                  </div>

                )}

                {/* MAXIMUM STOCK WARNING */}

                {product.stock > 0 &&
                  availableQuantity === 0 && (

                    <p className="pd-stock-warning">

                      All available stock is already
                      in your shopping cart.

                      <Link to="/cart">

                        {" "}View Cart

                      </Link>

                    </p>

                  )}

                {/* =========================================
                    SHOPPING BENEFITS
                ========================================= */}

                <div className="pd-benefits">

                  <div className="pd-benefit">

                    <span>↗</span>

                    <div>

                      <strong>

                        INDIA DELIVERY

                      </strong>

                      <small>

                        Delivery within India

                      </small>

                    </div>

                  </div>

                  <div className="pd-benefit">

                    <span>◇</span>

                    <div>

                      <strong>

                        FREE SHIPPING

                      </strong>

                      <small>

                        Orders above ₹7,999

                      </small>

                    </div>

                  </div>

                  <div className="pd-benefit">

                    <span>▣</span>

                    <div>

                      <strong>

                        CASH ON DELIVERY

                      </strong>

                      <small>

                        Pay on delivery

                      </small>

                    </div>

                  </div>

                </div>

              </div>

            </section>

            {/* =========================================
                PRODUCT INFORMATION TABS
            ========================================= */}

            <section className="pd-details-section">

              <div className="pd-tabs">

                <button
                  type="button"
                  className={
                    activeTab === "description"
                      ? "active"
                      : ""
                  }
                  onClick={() =>
                    setActiveTab("description")
                  }
                  aria-pressed={
                    activeTab === "description"
                  }
                >

                  PRODUCT DESCRIPTION

                </button>

                <button
                  type="button"
                  className={
                    activeTab === "specifications"
                      ? "active"
                      : ""
                  }
                  onClick={() =>
                    setActiveTab("specifications")
                  }
                  aria-pressed={
                    activeTab === "specifications"
                  }
                >

                  SPECIFICATIONS

                </button>

                <button
                  type="button"
                  className={
                    activeTab === "delivery"
                      ? "active"
                      : ""
                  }
                  onClick={() =>
                    setActiveTab("delivery")
                  }
                  aria-pressed={
                    activeTab === "delivery"
                  }
                >

                  DELIVERY & PAYMENT

                </button>

              </div>

              <div className="pd-tab-content">

                {/* PRODUCT DESCRIPTION TAB */}

                {activeTab === "description" && (

                  <div>

                    <span className="pd-eyebrow">

                      THE PRODUCT

                    </span>

                    <h2>

                      ABOUT THIS <em>KIT.</em>

                    </h2>

                    <p>

                      {product.description?.trim() ||
                        "A football jersey from the Club 7 collection. Discover your favourite colours and represent your passion for the game."}

                    </p>

                  </div>

                )}

                {/* SPECIFICATIONS TAB */}

                {activeTab === "specifications" && (

                  <div>

                    <span className="pd-eyebrow">

                      PRODUCT INFORMATION

                    </span>

                    <h2>

                      KIT <em>DETAILS.</em>

                    </h2>

                    <div className="pd-specifications">

                      <div>

                        <span>Product Name</span>

                        <strong>{product.name}</strong>

                      </div>

                      <div>

                        <span>Team</span>

                        <strong>{product.team}</strong>

                      </div>

                      <div>

                        <span>Team Type</span>

                        <strong>{product.teamType}</strong>

                      </div>

                      <div>

                        <span>Category</span>

                        <strong>{product.category}</strong>

                      </div>

                      <div>

                        <span>Size Options</span>

                        <strong>S, M, L, XL, XXL</strong>

                      </div>

                      <div>

                        <span>Price</span>

                        <strong>{money(product.price)}</strong>

                      </div>

                      <div>

                        <span>Available Stock</span>

                        <strong>{product.stock} units</strong>

                      </div>

                    </div>

                  </div>

                )}

                {/* DELIVERY AND PAYMENT TAB */}

                {activeTab === "delivery" && (

                  <div>

                    <span className="pd-eyebrow">

                      SHOPPING INFORMATION

                    </span>

                    <h2>

                      DELIVERY & <em>PAYMENT.</em>

                    </h2>

                    <div className="pd-delivery-grid">

                      <article>

                        <h3>DELIVERY LOCATION</h3>

                        <p>

                          Our current checkout supports
                          delivery addresses within India.

                        </p>

                      </article>

                      <article>

                        <h3>SHIPPING CHARGES</h3>

                        <p>

                          Free shipping on orders above
                          ₹7,999. A ₹99 shipping charge
                          applies to orders of ₹7,999
                          or below.

                        </p>

                      </article>

                      <article>

                        <h3>PAYMENT METHOD</h3>

                        <p>

                          Cash on Delivery is currently
                          available. Online payment
                          options are not yet available.

                        </p>

                      </article>

                    </div>

                  </div>

                )}

              </div>

            </section>

            {/* =========================================
                RELATED PRODUCTS
            ========================================= */}

            {relatedProducts.length > 0 && (

              <section className="pd-related-section">

                <div className="pd-section-heading">

                  <div>

                    <span className="pd-eyebrow">

                      EXPLORE MORE

                    </span>

                    <h2>

                      YOU MAY <em>ALSO LIKE.</em>

                    </h2>

                  </div>

                  <Link
                    to="/collections"
                    className="pd-text-link"
                  >

                    VIEW ALL JERSEYS ↗

                  </Link>

                </div>

                <div className="pd-related-grid">

                  {relatedProducts.map((item) => (

                    <RelatedProduct
                      key={item._id}
                      product={item}
                    />

                  ))}

                </div>

              </section>

            )}

          </>

        )}

      </main>

      {/* =========================================
          GLOBAL FOOTER

          Rendered by CustomerLayout.jsx.
      ========================================= */}

    </div>

  );

}