import React, { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import "../style/Home.css";

import { useCart } from "../Context/CartContext.jsx";
import { useWishlist } from "../Context/WishlistContext.jsx";

const API = "http://localhost:5000";

// ========================================
// COLLECTIONS
// ========================================

const collections = [
  {
    title: "Club Jerseys",
    subtitle: "Wear your colours",
    image: "https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=900&q=85",
    className: "collection-one",
    path: "/club-collection",
  },
  {
    title: "National Team Jerseys",
    subtitle: "One nation. One dream.",
    image: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=900&q=85",
    className: "collection-two",
    path: "/national-collection",
  },
  {
    title: "Retro Football Kits",
    subtitle: "Legends never fade",
    image: "https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=900&q=85",
    className: "collection-three",
    path: "/retro-collection",
  },
  {
    title: "Training & Lifestyle",
    subtitle: "Beyond the pitch",
    image: "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=900&q=85",
    className: "collection-four",
    path: "/training-collection",
  },
];

// ========================================
// JERSEY ART
// ========================================

function JerseyArt({ color, accent }) {
  return (
    <svg
      className="jersey-art"
      viewBox="0 0 220 220"
      role="img"
      aria-label="Football jersey illustration"
    >
      <path
        d="M72 28 91 18h38l19 10 35 25-20 35-19-12v112H56V76L37 88 17 53l35-25 20 0Z"
        fill={color}
        stroke="#242424"
        strokeWidth="3"
      />

      <path
        d="M91 18c2 17 36 17 38 0"
        fill="none"
        stroke={accent}
        strokeWidth="8"
      />

      <path
        d="M56 76 37 88M164 76l19 12"
        stroke={accent}
        strokeWidth="5"
      />

      <path
        d="M56 100h108M56 112h108"
        stroke={accent}
        strokeWidth="2"
        opacity=".45"
      />

      <path
        d="M102 65h16v30h-16z"
        fill={accent}
        opacity=".9"
      />

      <text
        x="110"
        y="128"
        textAnchor="middle"
        fontSize="10"
        fontWeight="bold"
        fill={accent}
      >
        CLUB 7
      </text>

      <path
        d="M65 180h90"
        stroke={accent}
        strokeWidth="2"
        opacity=".6"
      />
    </svg>
  );
}

// ========================================
// PRODUCT CARD
// ========================================

function ProductCard({ product }) {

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

  const [cartMessage, setCartMessage] =
    useState("");

  const sizes = ["S", "M", "L", "XL", "XXL"];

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

    if (!selectedSize) {

      setCartMessage("Please select a jersey size.");

      return;

    }

    const totalQuantity = cartItems
      .filter(
        (item) => item.productId === product._id
      )
      .reduce(
        (sum, item) => sum + item.quantity,
        0
      );

    if (totalQuantity >= product.stock) {

      setCartMessage(
        "Maximum available stock reached."
      );

      return;

    }

    addToCart(product, selectedSize);

    setCartMessage(
      `Size ${selectedSize} added to cart successfully!`
    );

  }

  return (

    <article className="product-card">

      <div className="product-image">

        <span className="product-label">

          {product.isFeatured
            ? "FEATURED"
            : product.category.toUpperCase() + " KIT"}

        </span>

        {/* WISHLIST BUTTON */}

        <button
          type="button"
          className={`wishlist ${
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
          style={{
            color: isSaved ? "#ef4444" : undefined,
          }}
        >

          {isSaved ? "♥" : "♡"}

        </button>

        {/* PRODUCT IMAGE */}

        <Link to={`/product/${product._id}`}>

          <img
            className="jersey-product-image"
            src={`${API}${product.image}`}
            alt={product.name}
            loading="lazy"
          />

        </Link>

      </div>

      <div className="product-info">

        <span className="product-club">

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

        <div className="product-price">

          <strong>

            ₹{Number(product.price).toLocaleString("en-IN")}

          </strong>

        </div>

        {/* STOCK STATUS */}

        <p
          className={
            product.stock > 0
              ? "product-in-stock"
              : "product-out-of-stock"
          }
        >

          {product.stock > 0
            ? `${product.stock} in stock`
            : "Out of stock"}

        </p>

        {/* SIZE SELECTOR */}

        <div className="jersey-size-selector">

          <span>SELECT SIZE</span>

          <div className="jersey-size-options">

            {sizes.map((size) => (

              <button
                key={size}
                type="button"
                className={
                  selectedSize === size
                    ? "jersey-size active"
                    : "jersey-size"
                }
                onClick={() => {

                  setSelectedSize(size);

                  setCartMessage("");

                }}
                aria-pressed={selectedSize === size}
              >

                {size}

              </button>

            ))}

          </div>

        </div>

        {/* ADD TO CART */}

        <button
          className="add-cart"
          type="button"
          onClick={handleAddToCart}
          disabled={product.stock <= 0}
        >

          {product.stock > 0
            ? "＋ ADD TO CART"
            : "SOLD OUT"}

        </button>

        {/* CART MESSAGE */}

        {cartMessage && (

          <p className="cart-message" role="status">

            {cartMessage}

          </p>

        )}

        {/* WISHLIST MESSAGE */}

        {wishlistMessage && (

          <p className="cart-message" role="status">

            {wishlistMessage}

          </p>

        )}

      </div>

    </article>

  );

}

// ========================================
// MAIN HOME COMPONENT
// ========================================

export default function Home() {

  // ========================================
  // PRODUCT STATES
  // ========================================

  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  // ========================================
  // LOAD PRODUCTS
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
  // HOME PAGE DESIGN
  //
  // Global Header and Footer are now
  // managed by CustomerLayout.jsx.
  // ========================================

  return (

    <div className="store-page">

      {/* MAIN CONTENT */}

      <main>

        {/* ========================================
            HERO SECTION
        ======================================== */}

        <section
          className="store-hero"
          id="home"
        >

          <div className="hero-overlay" />

          <div className="hero-content">

            <span className="gold-eyebrow">

              THE BEAUTIFUL GAME STARTS HERE

            </span>

            <h1>

              WEAR YOUR

              <br />

              <em>PASSION.</em>

            </h1>

            <p>

              Represent your club.
              Celebrate your legends.
              Own the game.

            </p>

            <span className="hero-small">

              THE BEAUTIFUL GAME STARTS HERE.

            </span>

            <div className="hero-buttons">

              <Link
                to="/collections"
                className="gold-link"
              >

                SHOP COLLECTIONS ↗

              </Link>

              <a
                href="#retro"
                className="outline-link"
              >

                EXPLORE JERSEYS ↗

              </a>

            </div>

          </div>

          <div className="hero-caption">

            MADE FOR FOOTBALL.

          </div>

        </section>

        {/* ========================================
            STORE TICKER
        ======================================== */}

        <div className="store-ticker">

          <span>
            ✦ &nbsp; YOUR CLUB. YOUR COLOURS.
          </span>

          <span>
            ✦ &nbsp; EVERY GENERATION. EVERY GAME.
          </span>

          <span>
            ✦ &nbsp; FOOTBALL IS A WAY OF LIFE.
          </span>

        </div>

        {/* ========================================
            COLLECTIONS SECTION
        ======================================== */}

        <section
          className="collections-section page-section"
          id="collections"
        >

          <div className="section-topline">

            <span>SHOP ALL COLLECTIONS</span>

            <Link to="/collections">

              VIEW ALL ↗

            </Link>

          </div>

          <div className="collection-grid">

            {collections.map((item) => {

              const CardLink = item.path
                ? Link
                : "a";

              const linkProps = item.path
                ? { to: item.path }
                : { href: "#products" };

              return (

                <CardLink
                  {...linkProps}
                  className={`collection-card ${item.className}`}
                  key={item.title}
                >

                  <img
                    src={item.image}
                    alt={item.title}
                  />

                  <div className="collection-shade" />

                  <div className="collection-copy">

                    <small>

                      EXPLORE COLLECTION

                    </small>

                    <h2>

                      {item.title}

                    </h2>

                    <span>

                      {item.subtitle} ↗

                    </span>

                  </div>

                </CardLink>

              );

            })}

          </div>

        </section>

        {/* ========================================
            PRODUCTS SECTION
        ======================================== */}

        <section
          className="products-section page-section"
          id="products"
        >

          <div className="section-heading">

            <div>

              <span className="gold-eyebrow">

                THE LATEST DROPS

              </span>

              <h2>

                SHOP THE <em>JERSEYS.</em>

              </h2>

            </div>

            <Link to="/collections">

              VIEW ALL JERSEYS ↗

            </Link>

          </div>

          {/* PRODUCT CATEGORY TABS */}

          <div className="product-tabs">

            <a
              className="selected"
              href="#products"
            >

              ALL JERSEYS

            </a>

            <Link to="/club-collection">

              CLUB

            </Link>

            <Link to="/national-collection">

              NATIONAL

            </Link>

            <Link to="/retro-collection">

              RETRO

            </Link>

            <Link to="/training-collection">

              TRAINING

            </Link>

          </div>

          {/* PRODUCT LOADING AND ERROR STATES */}

          {loading ? (

            <p className="products-message">

              Loading jerseys...

            </p>

          ) : error ? (

            <p className="products-error">

              {error}

            </p>

          ) : products.length === 0 ? (

            <p className="products-message">

              No jerseys available yet.
              Stay tuned for new drops!

            </p>

          ) : (

            <div className="product-grid">

              {products.map((product) => (

                <ProductCard
                  product={product}
                  key={product._id}
                />

              ))}

            </div>

          )}

          <div className="center-button">

            <Link
              to="/collections"
              className="outline-link"
            >

              SHOP ALL JERSEYS ↗

            </Link>

          </div>

        </section>

        {/* ========================================
            RETRO FEATURE
        ======================================== */}

        <section
          className="retro-feature"
          id="retro"
        >

          <div className="retro-photo" />

          <div className="retro-copy">

            <span className="gold-eyebrow">

              ORIGINAL KITS. ICONIC ERA. NO REWIND.

            </span>

            <h2>

              OLD SCHOOL.

              <br />

              <em>ETERNAL CLASS.</em>

            </h2>

            <p>

              Some jerseys are more than fabric.
              They're memories, moments, and stories
              that live on. Discover the timeless
              pieces that shaped football history.

            </p>

            <Link
              to="/retro-collection"
              className="gold-link"
            >

              SHOP RETRO KITS ↗

            </Link>

          </div>

        </section>

        {/* ========================================
            STORY SECTION
        ======================================== */}

        <section
          className="story-section page-section"
          id="story"
        >

          <div className="story-photo" />

          <div className="story-copy">

            <span className="gold-eyebrow">

              THIS IS CLUB 7

            </span>

            <h2>

              NOT JUST A KIT.

              <br />

              <em>A CONNECTION.</em>

            </h2>

            <p>

              To your club. To your heroes.
              To the strangers celebrating beside you.
              Football brings us together — and the
              right jersey says it all.

            </p>

            <p>

              We celebrate clubs, country and stories
              told for a lifetime. From classic editions
              to modern-day pride.

            </p>

            <Link to="/story">

              THE STORY BEHIND THE SEVEN ↗

            </Link>

          </div>

        </section>

        {/* ========================================
            JOURNAL SECTION
        ======================================== */}

        <section
          className="journal-section page-section"
          id="about"
        >

          <div className="section-heading">

            <div>

              <span className="gold-eyebrow">

                INSIDE THE CLUB

              </span>

              <h2>

                BEYOND THE <em>90 MINUTES.</em>

              </h2>

            </div>

            <a href="#about">

              EXPLORE THE JOURNAL ↗

            </a>

          </div>

          <div className="journal-grid">

            <article>

              <img
                src="https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=900&q=85"
                alt="Football jerseys"
              />

              <span>

                01 / FOOTBALL CULTURE

              </span>

              <h3>

                The shirts that defined a generation.

              </h3>

              <p>

                A love letter to football's most iconic kits.

              </p>

            </article>

            <article>

              <img
                src="https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=900&q=85"
                alt="Football match"
              />

              <span>

                02 / MATCHDAY ENERGY

              </span>

              <h3>

                Matchday energy. Everyday style.

              </h3>

              <p>

                Taking your club colours beyond the stadium.

              </p>

            </article>

            <article>

              <img
                src="https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=900&q=85"
                alt="Football pitch"
              />

              <span>

                03 / YOUR GAME

              </span>

              <h3>

                Find your fit. Own your game.

              </h3>

              <p>

                Your guide to choosing the jersey that's yours.

              </p>

            </article>

          </div>

        </section>

      </main>

      {/* ========================================
          STORE SERVICES
      ======================================== */}

      <section className="store-services">

        <div>

          <span>♧</span>

          <b>ALL INDIA DELIVERY</b>

          <p>

            Free shipping on orders above ₹7,999.

          </p>

        </div>

        <div>

          <span>♢</span>

          <b>FIND YOUR PERFECT FIT</b>

          <p>

            Detailed sizing guidance with every jersey.

          </p>

        </div>

        <div>

          <span>↻</span>

          <b>EASY EXCHANGES</b>

          <p>

            A hassle-free exchange process.

          </p>

        </div>

        <div>

          <span>◎</span>

          <b>SECURE CHECKOUT</b>

          <p>

            Pay securely with trusted payment options.

          </p>

        </div>

      </section>

      {/* ========================================
          NEWSLETTER
      ======================================== */}

      <section className="store-newsletter">

        <div>

          <span className="gold-eyebrow">

            THE CLUB YOU WANT TO BE IN.

          </span>

          <h2>

            FIRST TO KNOW. FIRST TO WEAR.

          </h2>

          <p>

            New drops, retro finds and exclusive offers.
            Straight to your inbox.

          </p>

        </div>

        <form
          onSubmit={(e) => e.preventDefault()}
        >

          <input
            type="email"
            placeholder="Enter your email address"
            aria-label="Email address"
          />

          <button type="submit">

            JOIN US ↗

          </button>

        </form>

      </section>

      {/* Global Footer is rendered by CustomerLayout */}

    </div>

  );

}