
import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Link,
  NavLink,
  useLocation,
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
  { name: "Home", path: "/home" },
  { name: "Shop", path: "/collections" },
  { name: "Club Jerseys", path: "/club-collection" },
  { name: "National Teams", path: "/national-collection" },
  { name: "Training", path: "/training-collection" },
  { name: "Retro", path: "/retro-collection" },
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

    menu: (
      <>
        <path d="M3 6h18" />
        <path d="M3 12h18" />
        <path d="M3 18h18" />
      </>
    ),

    close: (
      <>
        <path d="m6 6 12 12" />
        <path d="M18 6 6 18" />
      </>
    ),

    logout: (
      <>
        <path d="M10 17l5-5-5-5" />
        <path d="M15 12H3" />
        <path d="M15 3h6v18h-6" />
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

  const location = useLocation();

  const menuButtonRef = useRef(null);

  // ========================================
  // MOBILE MENU STATE
  // ========================================

  const [mobileMenuOpen, setMobileMenuOpen] =
    useState(false);

  // ========================================
  // AUTHENTICATION AND CONTEXTS
  // ========================================

  const { logout } = useAuth();

  const { cartCount = 0 } = useCart();

  const { wishlistCount = 0 } = useWishlist();

  // ========================================
  // CLOSE MENU WHEN ROUTE CHANGES
  // ========================================

  useEffect(() => {

    setMobileMenuOpen(false);

  }, [location.pathname, location.search, location.hash]);

  // ========================================
  // ESCAPE KEY SUPPORT
  // ========================================

  useEffect(() => {

    if (!mobileMenuOpen) return;

    function handleEscape(event) {

      if (event.key === "Escape") {

        setMobileMenuOpen(false);

        menuButtonRef.current?.focus();

      }

    }

    document.addEventListener("keydown", handleEscape);

    return () => {

      document.removeEventListener(
        "keydown",
        handleEscape
      );

    };

  }, [mobileMenuOpen]);

  // ========================================
  // CLOSE MOBILE MENU
  // ========================================

  function closeMobileMenu() {

    setMobileMenuOpen(false);

  }

  // ========================================
  // LOGOUT
  // ========================================

  function handleLogout() {

    closeMobileMenu();

    logout();

    navigate("/login", {
      replace: true,
    });

  }

  // ========================================
  // ACTIVE NAVIGATION CLASSES
  // ========================================

  function navigationClass({ isActive }) {

    return isActive
      ? "club7-header-nav-link active"
      : "club7-header-nav-link";

  }

  function actionClass({ isActive }) {

    return isActive
      ? "club7-header-action active"
      : "club7-header-action";

  }

  function desktopActionClass(state) {

    return `${actionClass(state)} club7-header-desktop-only`;

  }

  function mobileNavigationClass({ isActive }) {

    return isActive
      ? "club7-mobile-nav-link active"
      : "club7-mobile-nav-link";

  }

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

        {/* CLUB 7 LOGO */}

        <Link
          to="/home"
          className="club7-header-logo"
          aria-label="Club 7 Store Home"
          onClick={closeMobileMenu}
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
            DESKTOP NAVIGATION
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

          {/* GLOBAL SEARCH */}

          <button
            type="button"
            className="club7-header-action club7-header-search"
            aria-label="Search coming soon"
            title="Global search coming soon"
            disabled
          >

            <HeaderIcon name="search" />

          </button>

          {/* MY ACCOUNT */}

          <NavLink
            to="/account"
            className={desktopActionClass}
            aria-label="My Account"
            title="My Account"
          >

            <HeaderIcon name="account" />

          </NavLink>

          {/* WISHLIST */}

          <NavLink
            to="/wishlist"
            className={actionClass}
            aria-label={`Wishlist, ${wishlistCount} saved jerseys`}
            title="My Wishlist"
            onClick={closeMobileMenu}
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

          {/* SHOPPING CART */}

          <NavLink
            to="/cart"
            className={actionClass}
            aria-label={`Shopping cart, ${cartCount} items`}
            title="Shopping Cart"
            onClick={closeMobileMenu}
          >

            <HeaderIcon name="cart" />

            <HeaderCount count={cartCount} />

          </NavLink>

          {/* MY ORDERS */}

          <NavLink
            to="/my-orders"
            className={desktopActionClass}
            aria-label="My Orders"
            title="My Orders"
          >

            <HeaderIcon name="orders" />

          </NavLink>

          {/* DESKTOP LOGOUT */}

          <button
            type="button"
            className="club7-header-logout"
            onClick={handleLogout}
            aria-label="Sign out of Club 7"
            title="Logout"
          >

            Logout

          </button>

          {/* ========================================
              MOBILE HAMBURGER BUTTON
          ======================================== */}

          <button
            ref={menuButtonRef}
            type="button"
            className="club7-mobile-toggle"
            aria-label={
              mobileMenuOpen
                ? "Close navigation menu"
                : "Open navigation menu"
            }
            aria-expanded={mobileMenuOpen}
            aria-controls="club7-mobile-navigation"
            onClick={() =>
              setMobileMenuOpen((previous) => !previous)
            }
          >

            <HeaderIcon
              name={mobileMenuOpen ? "close" : "menu"}
            />

          </button>

        </div>

      </header>

      {/* ========================================
          MOBILE NAVIGATION MENU
      ======================================== */}

      <nav
        id="club7-mobile-navigation"
        className="club7-mobile-nav"
        aria-label="Mobile navigation"
        hidden={!mobileMenuOpen}
      >

        <div className="club7-mobile-heading">

          EXPLORE THE STORE

        </div>

        {NAVIGATION_LINKS.map((item) => (

          <NavLink
            key={item.path}
            to={item.path}
            end
            className={mobileNavigationClass}
            onClick={closeMobileMenu}
          >

            <span>{item.name}</span>

            <span aria-hidden="true">›</span>

          </NavLink>

        ))}

        {/* CUSTOMER ACCOUNT LINKS */}

        <div className="club7-mobile-heading">

          MY CLUB 7

        </div>

        <NavLink
          to="/account"
          className={mobileNavigationClass}
          onClick={closeMobileMenu}
        >

          <span className="club7-mobile-link-content">

            <HeaderIcon name="account" />

            My Account

          </span>

          <span aria-hidden="true">›</span>

        </NavLink>

        <NavLink
          to="/my-orders"
          className={mobileNavigationClass}
          onClick={closeMobileMenu}
        >

          <span className="club7-mobile-link-content">

            <HeaderIcon name="orders" />

            My Orders

          </span>

          <span aria-hidden="true">›</span>

        </NavLink>

        <NavLink
          to="/contact-us"
          className={mobileNavigationClass}
          onClick={closeMobileMenu}
        >

          <span>Contact Us</span>

          <span aria-hidden="true">›</span>

        </NavLink>

        {/* MOBILE LOGOUT */}

        <button
          type="button"
          className="club7-mobile-logout"
          onClick={handleLogout}
        >

          <HeaderIcon name="logout" />

          LOGOUT

        </button>

      </nav>

    </div>

  );

}
