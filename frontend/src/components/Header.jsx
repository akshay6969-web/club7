import React from "react";

import {
  Link,
  NavLink,
  useNavigate,
} from "react-router-dom";

import { useAuth } from "../Context/AuthContext.jsx";

import { useCart } from "../Context/CartContext.jsx";

import { useWishlist } from "../Context/WishlistContext.jsx";

import "../style/Header.css";

// ========================================
// GLOBAL NAVIGATION LINKS
// ========================================

const NAVIGATION_LINKS = [
  {
    name: "Home",
    path: "/home",
  },
  {
    name: "Shop",
    path: "/collections",
  },
  {
    name: "Club Jerseys",
    path: "/club-collection",
  },
  {
    name: "National Teams",
    path: "/national-collection",
  },
  {
    name: "Training",
    path: "/training-collection",
  },
  {
    name: "Retro",
    path: "/retro-collection",
  },
];

// ========================================
// REUSABLE HEADER ICON
// ========================================

function HeaderIcon({ name, filled = false }) {
  const icons = {
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m16 16 5 5" />
      </>
    ),

    account: (
      <>
        <circle cx="12" cy="7" r="4" />
        <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
      </>
    ),

    wishlist: (
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z" />
    ),

    cart: (
      <>
        <path d="M2 3h3l3 13h11l3-10H6" />
        <circle cx="9" cy="21" r="1" />
        <circle cx="19" cy="21" r="1" />
      </>
    ),

    orders: (
      <>
        <path d="M4 3h16v18l-4-2-4 2-4-2-4 2V3Z" />
        <path d="M8 8h8" />
        <path d="M8 12h8" />
        <path d="M8 16h5" />
      </>
    ),
  };

  return (
    <svg
      className="club7-header-icon"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {icons[name]}
    </svg>
  );
}

// ========================================
// HEADER COUNT BADGE
// ========================================

function HeaderCount({ count }) {
  if (!Number.isFinite(count) || count <= 0) {
    return null;
  }

  return (
    <span
      className="club7-header-count"
      aria-hidden="true"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

// ========================================
// GLOBAL HEADER COMPONENT
// ========================================

export default function Header() {
  const navigate = useNavigate();

  // ========================================
  // CENTRALIZED AUTHENTICATION
  // ========================================

  const { logout } = useAuth();

  // ========================================
  // SHOPPING CART CONTEXT
  // ========================================

  const { cartCount = 0 } = useCart();

  // ========================================
  // WISHLIST CONTEXT
  // ========================================

  const { wishlistCount = 0 } = useWishlist();

  // ========================================
  // LOGOUT FUNCTION
  // ========================================

  function handleLogout() {
    logout();

    navigate("/login", {
      replace: true,
    });
  }

  // ========================================
  // ACTIVE NAVIGATION CLASS
  // ========================================

  function navigationClass({ isActive }) {
    return isActive
      ? "club7-header-nav-link active"
      : "club7-header-nav-link";
  }

  // ========================================
  // ACTIVE ACTION CLASS
  // ========================================

  function actionClass({ isActive }) {
    return isActive
      ? "club7-header-action active"
      : "club7-header-action";
  }

  // ========================================
  // GLOBAL HEADER DESIGN
  // ========================================

  return (
    <div className="club7-header-wrapper">

      {/* ========================================
          ANNOUNCEMENT BAR
      ======================================== */}

      <div className="club7-header-announcement">

        <span>
          ✦ &nbsp; FOR THE LOVE OF FOOTBALL.
          &nbsp; FREE SHIPPING ON ORDERS ABOVE ₹7,999.
        </span>

      </div>

      {/* ========================================
          MAIN HEADER
      ======================================== */}

      <header className="club7-header">

        {/* ========================================
            CLUB 7 LOGO
        ======================================== */}

        <Link
          to="/home"
          className="club7-header-logo"
          aria-label="Club 7 Store Home"
        >

          <span className="club7-header-seven">
            7
          </span>

          <span className="club7-header-brand">

            CLUB 7

            <small>STORE</small>

          </span>

        </Link>

        {/* ========================================
            GLOBAL NAVIGATION
        ======================================== */}

        <nav
          className="club7-header-nav"
          aria-label="Main navigation"
        >

          {NAVIGATION_LINKS.map((item) => (

            <NavLink
              key={item.path}
              to={item.path}
              end
              className={navigationClass}
            >

              {item.name}

            </NavLink>

          ))}

        </nav>

        {/* ========================================
            HEADER ACTIONS
        ======================================== */}

        <div className="club7-header-actions">

          {/* SEARCH BUTTON */}

          <button
            type="button"
            className="club7-header-action club7-header-search"
            aria-label="Search coming soon"
            title="Global search coming soon"
            disabled
          >

            <HeaderIcon name="search" />

          </button>

          {/* MY ACCOUNT BUTTON */}

          <NavLink
            to="/account"
            className={actionClass}
            aria-label="My Account"
            title="My Account"
          >

            <HeaderIcon name="account" />

          </NavLink>

          {/* WISHLIST BUTTON */}

          <NavLink
            to="/wishlist"
            className={actionClass}
            aria-label={
              `Wishlist, ${wishlistCount} saved jerseys`
            }
            title="My Wishlist"
          >

            <span
              className={
                wishlistCount > 0
                  ? "club7-header-wishlist-icon filled"
                  : "club7-header-wishlist-icon"
              }
            >

              <HeaderIcon
                name="wishlist"
                filled={wishlistCount > 0}
              />

            </span>

            <HeaderCount count={wishlistCount} />

          </NavLink>

          {/* SHOPPING CART BUTTON */}

          <NavLink
            to="/cart"
            className={actionClass}
            aria-label={
              `Shopping cart, ${cartCount} items`
            }
            title="Shopping Cart"
          >

            <HeaderIcon name="cart" />

            <HeaderCount count={cartCount} />

          </NavLink>

          {/* MY ORDERS BUTTON */}

          <NavLink
            to="/my-orders"
            className={actionClass}
            aria-label="My Orders"
            title="My Orders"
          >

            <HeaderIcon name="orders" />

          </NavLink>

          {/* LOGOUT BUTTON */}

          <button
            type="button"
            className="club7-header-logout"
            onClick={handleLogout}
            aria-label="Sign out of Club 7"
            title="Logout"
          >

            Logout

          </button>

        </div>

      </header>

    </div>
  );
}