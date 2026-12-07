import React, { useEffect } from "react";

import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigationType
} from "react-router-dom";

// ========================================
// AUTHENTICATION PAGES
// ========================================

import Login from "./auth/login.jsx";
import Signup from "./auth/signup.jsx";
import VerifyEmail from "./auth/verifyEmail.jsx";
import ForgotPassword from "./auth/forgetPassword.jsx";

// ========================================
// CUSTOMER ACCOUNT PAGE
// ========================================

import Account from "./auth/account.jsx";

// ========================================
// CUSTOMER PAGES
// ========================================

import Home from "./pages/Home.jsx";
import Collections from "./pages/Collections.jsx";
import ClubRepertoire from "./pages/ClubRepertoire.jsx";
import NationalCollection from "./pages/NationalCollection.jsx";
import TrainingCollection from "./pages/TrainingCollection.jsx";
import RetroCollection from "./pages/RetroCollection.jsx";
import ProductDetails from "./pages/ProductDetails.jsx";
import Story from "./pages/Story.jsx";
import AboutUs from "./pages/AboutUs.jsx";
import Cart from "./pages/Cart.jsx";
import Checkout from "./pages/CheckOut.jsx";
import Wishlist from "./pages/Wishlist.jsx";
import MyOrders from "./pages/MyOrders.jsx";
import OrderDetails from "./pages/OrderDetails.jsx";

// ========================================
// GLOBAL CUSTOMER LAYOUT
// ========================================

import CustomerLayout from "./components/CustomerLayout.jsx";

// ========================================
// ADMIN PAGE
// ========================================

import AdminDashboard from "./pages/AdminDashboard.jsx";

// ========================================
// CONTEXT PROVIDERS
// ========================================

import {
  AuthProvider,
  useAuth
} from "./Context/AuthContext.jsx";

import { CartProvider } from "./Context/CartContext.jsx";

import { WishlistProvider } from "./Context/WishlistContext.jsx";

// ========================================
// GLOBAL SCROLL MANAGEMENT
// ========================================

function ScrollManager() {

  const { pathname, hash } = useLocation();

  const navigationType = useNavigationType();

  useEffect(() => {

    // Preserve section navigation, including
    // order tracking and saved addresses.

    if (hash) {

      let targetId;

      try {
        targetId = decodeURIComponent(hash.slice(1));
      } catch {
        targetId = hash.slice(1);
      }

      let observer;
      let timeout;

      function scrollToTarget() {

        const target = document.getElementById(targetId);

        if (!target) {
          return false;
        }

        target.scrollIntoView({
          behavior: "instant",
          block: "start"
        });

        observer?.disconnect();

        window.clearTimeout(timeout);

        return true;
      }

      if (scrollToTarget()) {
        return;
      }

      // Wait for sections rendered after API loading.

      observer = new MutationObserver(() => {
        scrollToTarget();
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["id"]
      });

      timeout = window.setTimeout(() => {
        observer.disconnect();
      }, 10000);

      return () => {
        observer.disconnect();
        window.clearTimeout(timeout);
      };

    }

    // Avoid forcing the page to the top when
    // using browser Back or Forward navigation.

    if (navigationType === "POP") {
      return;
    }

    // Start new pages from the top.

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant"
    });

  }, [pathname, hash, navigationType]);

  return null;
}

// ========================================
// SESSION LOADING SCREEN
// ========================================

function SessionLoading() {

  return (
    <div style={screenStyles.container}>

      <div style={screenStyles.logo}>
        7
      </div>

      <h2 style={screenStyles.heading}>
        CLUB 7
      </h2>

      <p
        style={screenStyles.description}
        role="status"
      >
        Validating your secure session...
      </p>

    </div>
  );
}

// ========================================
// SESSION CONNECTION ERROR
// ========================================

function SessionError() {

  const {
    sessionError,
    validateSession,
    logout
  } = useAuth();

  return (
    <div style={screenStyles.container}>

      <div style={screenStyles.logo}>
        7
      </div>

      <h2 style={screenStyles.heading}>
        CONNECTION UNAVAILABLE
      </h2>

      <p
        style={screenStyles.description}
        role="alert"
      >
        {sessionError}
      </p>

      <p style={screenStyles.description}>
        Your saved session has not been removed.
        Please check your connection and try again.
      </p>

      <button
        type="button"
        style={screenStyles.button}
        onClick={() => validateSession()}
      >
        TRY AGAIN
      </button>

      <button
        type="button"
        style={screenStyles.secondaryButton}
        onClick={logout}
      >
        RETURN TO LOGIN
      </button>

    </div>
  );
}

// ========================================
// SESSION VALIDATION GATE
// ========================================

function SessionGate({ children }) {

  const {
    loading,
    sessionError
  } = useAuth();

  if (loading) {
    return <SessionLoading />;
  }

  if (sessionError) {
    return <SessionError />;
  }

  return children;
}

// ========================================
// DEFAULT ROUTE
// ========================================

function DefaultRoute() {

  const { isAuthenticated } = useAuth();

  return (
    <Navigate
      to={isAuthenticated ? "/home" : "/login"}
      replace
    />
  );
}

// ========================================
// GUEST ONLY ROUTE
// ========================================

function GuestOnly({ children }) {

  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <Navigate to="/home" replace />;
  }

  return children;
}

// ========================================
// CUSTOMER PROTECTED ROUTE
// ========================================

function Protected({ children }) {

  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

// ========================================
// ADMIN PROTECTED ROUTE
// ========================================

function AdminProtected({ children }) {

  const {
    isAuthenticated,
    isAdmin
  } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/home" replace />;
  }

  return children;
}

// ========================================
// APPLICATION ROUTES
// ========================================

function AppRoutes() {

  return (
    <Routes>

      {/* ========================================
          DEFAULT ROUTE
      ======================================== */}

      <Route
        path="/"
        element={<DefaultRoute />}
      />

      {/* ========================================
          AUTHENTICATION ROUTES

          These pages do not use the global
          customer header or footer.
      ======================================== */}

      <Route
        path="/login"
        element={
          <GuestOnly>
            <Login />
          </GuestOnly>
        }
      />

      <Route
        path="/signup"
        element={
          <GuestOnly>
            <Signup />
          </GuestOnly>
        }
      />

      <Route
        path="/verify-email"
        element={
          <GuestOnly>
            <VerifyEmail />
          </GuestOnly>
        }
      />

      <Route
        path="/forgot-password"
        element={
          <GuestOnly>
            <ForgotPassword />
          </GuestOnly>
        }
      />

      {/* ========================================
          GLOBAL CUSTOMER WEBSITE LAYOUT

          All customer pages share one Header
          and one Footer.

          Only the Outlet content changes.
      ======================================== */}

      <Route
        element={
          <Protected>
            <CustomerLayout />
          </Protected>
        }
      >

        {/* HOME PAGE */}

        <Route
          path="/home"
          element={<Home />}
        />

        {/* SHOP - ALL COLLECTIONS */}

        <Route
          path="/collections"
          element={<Collections />}
        />

        {/* CLUB JERSEYS */}

        <Route
          path="/club-collection"
          element={<ClubRepertoire />}
        />

        {/* NATIONAL TEAMS */}

        <Route
          path="/national-collection"
          element={<NationalCollection />}
        />

        {/* TRAINING COLLECTION */}

        <Route
          path="/training-collection"
          element={<TrainingCollection />}
        />

        {/* RETRO COLLECTION */}

        <Route
          path="/retro-collection"
          element={<RetroCollection />}
        />

        {/* PRODUCT DETAILS */}

        <Route
          path="/product/:id"
          element={<ProductDetails />}
        />

        {/* OUR STORY */}

        <Route
          path="/story"
          element={<Story />}
        />

        {/* ABOUT US */}

        <Route
          path="/about-us"
          element={<AboutUs />}
        />

        {/* CUSTOMER ACCOUNT */}

        <Route
          path="/account"
          element={<Account />}
        />

        {/* SHOPPING CART */}

        <Route
          path="/cart"
          element={<Cart />}
        />

        {/* WISHLIST */}

        <Route
          path="/wishlist"
          element={<Wishlist />}
        />

        {/* CHECKOUT */}

        <Route
          path="/checkout"
          element={<Checkout />}
        />

        {/* CUSTOMER ORDER HISTORY */}

        <Route
          path="/my-orders"
          element={<MyOrders />}
        />

        {/* CUSTOMER ORDER DETAILS */}

        <Route
          path="/orders/:id"
          element={<OrderDetails />}
        />

      </Route>

      {/* ========================================
          ADMIN DASHBOARD

          Admin retains its own separate layout.
      ======================================== */}

      <Route
        path="/admin"
        element={
          <AdminProtected>
            <AdminDashboard />
          </AdminProtected>
        }
      />

      {/* ========================================
          CATCH-ALL ROUTE
      ======================================== */}

      <Route
        path="*"
        element={<DefaultRoute />}
      />

    </Routes>
  );
}

// ========================================
// MAIN APPLICATION
// ========================================

export default function App() {

  return (

    <AuthProvider>

      <CartProvider>

        <BrowserRouter>

          <SessionGate>

            <WishlistProvider>

              <ScrollManager />

              <AppRoutes />

            </WishlistProvider>

          </SessionGate>

        </BrowserRouter>

      </CartProvider>

    </AuthProvider>

  );
}

// ========================================
// SESSION SCREEN STYLES
// ========================================

const screenStyles = {

  container: {
    minHeight: "100vh",
    background: "#0b0b0b",
    color: "#ffffff",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    padding: "24px",
    boxSizing: "border-box",
    fontFamily: "Arial, sans-serif"
  },

  logo: {
    width: "70px",
    height: "70px",
    border: "1px solid #c9a66b",
    color: "#c9a66b",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "42px",
    fontWeight: "bold",
    marginBottom: "24px"
  },

  heading: {
    color: "#c9a66b",
    fontSize: "24px",
    letterSpacing: "4px",
    margin: "0 0 16px"
  },

  description: {
    color: "#aaaaaa",
    fontSize: "14px",
    lineHeight: "1.7",
    maxWidth: "420px",
    margin: "0 0 16px"
  },

  button: {
    background: "#c9a66b",
    color: "#111111",
    border: "none",
    padding: "14px 28px",
    fontWeight: "bold",
    letterSpacing: "1px",
    cursor: "pointer",
    marginTop: "12px"
  },

  secondaryButton: {
    background: "transparent",
    color: "#c9a66b",
    border: "1px solid #c9a66b",
    padding: "14px 28px",
    fontWeight: "bold",
    letterSpacing: "1px",
    cursor: "pointer",
    marginTop: "12px"
  }

};