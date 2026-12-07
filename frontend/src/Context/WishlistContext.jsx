import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import { useAuth } from "./AuthContext.jsx";
import { getToken } from "../auth/session.js";
import { apiRequest } from "../auth/api.js";

// ========================================
// WISHLIST CONTEXT
// ========================================

const WishlistContext = createContext(null);

// ========================================
// WISHLIST API REQUEST
// ========================================

async function wishlistRequest(
  path = "",
  options = {},
  token = getToken()
) {
  if (!token || getToken() !== token) {
    throw new Error(
      "Please login to access your wishlist."
    );
  }

  const headers = new Headers(options.headers || {});

  headers.set(
    "Authorization",
    `Bearer ${token}`
  );

  return apiRequest(`/wishlist${path}`, {
    ...options,
    headers,
  });
}

// ========================================
// WISHLIST PROVIDER
// ========================================

export function WishlistProvider({ children }) {

  const {
    user,
    isAuthenticated,
  } = useAuth();

  const token = isAuthenticated
    ? getToken()
    : null;

  const userId = user?.id || null;

  // ========================================
  // WISHLIST STATES
  // ========================================

  const [wishlistItems, setWishlistItems] =
    useState([]);

  const [loading, setLoading] =
    useState(false);

  const [updating, setUpdating] =
    useState(false);

  const [error, setError] =
    useState("");

  const [ownerToken, setOwnerToken] =
    useState(null);

  const requestVersion = useRef(0);

  const mutationLock = useRef(null);

  const mounted = useRef(false);

  // ========================================
  // COMPONENT LIFECYCLE
  // ========================================

  useEffect(() => {

    mounted.current = true;

    return () => {

      mounted.current = false;

      requestVersion.current += 1;

      mutationLock.current = null;

    };

  }, []);

  // ========================================
  // VALIDATE CURRENT REQUEST
  // ========================================

  const isCurrentRequest = useCallback(
    (currentToken, version) => {

      return (
        mounted.current &&
        getToken() === currentToken &&
        requestVersion.current === version
      );

    },
    []
  );

  // ========================================
  // FETCH WISHLIST FROM MONGODB
  // ========================================

  const fetchWishlist = useCallback(async () => {

    const currentToken = token;

    if (
      !isAuthenticated ||
      !currentToken ||
      getToken() !== currentToken
    ) {

      setWishlistItems([]);

      setOwnerToken(null);

      setLoading(false);

      setError("");

      return [];

    }

    // Do not interrupt an active mutation

    if (mutationLock.current) {
      return [];
    }

    const version = ++requestVersion.current;

    setLoading(true);

    setError("");

    try {

      const data = await wishlistRequest(
        "",
        {
          method: "GET",
        },
        currentToken
      );

      const products = Array.isArray(data.products)
        ? data.products
        : [];

      if (
        !isCurrentRequest(currentToken, version)
      ) {
        return [];
      }

      setWishlistItems(products);

      setOwnerToken(currentToken);

      return products;

    } catch (err) {

      if (
        isCurrentRequest(currentToken, version)
      ) {

        setWishlistItems([]);

        setOwnerToken(null);

        setError(
          err.message ||
          "Unable to load your wishlist."
        );

      }

      return [];

    } finally {

      if (
        isCurrentRequest(currentToken, version)
      ) {

        setLoading(false);

      }

    }

  }, [
    token,
    isAuthenticated,
    isCurrentRequest,
  ]);

  // ========================================
  // AUTHENTICATION CHANGE HANDLER
  // ========================================

  useEffect(() => {

    requestVersion.current += 1;

    mutationLock.current = null;

    setWishlistItems([]);

    setOwnerToken(null);

    setError("");

    setLoading(false);

    setUpdating(false);

    if (
      isAuthenticated &&
      token &&
      userId
    ) {

      fetchWishlist();

    }

    return () => {

      requestVersion.current += 1;

      mutationLock.current = null;

    };

  }, [
    token,
    userId,
    isAuthenticated,
    fetchWishlist,
  ]);

  // ========================================
  // ACCOUNT-SPECIFIC WISHLIST
  // ========================================

  const visibleItems =
    isAuthenticated &&
    token &&
    ownerToken === token
      ? wishlistItems
      : [];

  // ========================================
  // CHECK IF PRODUCT IS SAVED
  // ========================================

  function isInWishlist(productId) {

    return visibleItems.some(
      (product) =>
        String(product._id) === String(productId)
    );

  }

  // ========================================
  // SHARED WISHLIST UPDATE HANDLER
  // ========================================

  async function updateWishlist(path, options) {

    const currentToken = token;

    if (
      !isAuthenticated ||
      !currentToken ||
      getToken() !== currentToken
    ) {

      const message =
        "Please login to access your wishlist.";

      setError(message);

      return {
        success: false,
        message,
      };

    }

    // Prevent duplicate requests

    if (mutationLock.current) {

      return {
        success: false,
        message:
          "Please wait for the current request.",
      };

    }

    const lock = {};

    mutationLock.current = lock;

    setUpdating(true);

    setError("");

    // Invalidate older GET requests

    const version = ++requestVersion.current;

    let mutationSucceeded = false;

    try {

      const data = await wishlistRequest(
        path,
        options,
        currentToken
      );

      mutationSucceeded = true;

      // Check whether the account changed

      if (
        !isCurrentRequest(currentToken, version)
      ) {

        return {
          success: false,
          message:
            "Account changed. Please try again.",
        };

      }

      // Retrieve latest wishlist products

      const latest = await wishlistRequest(
        "",
        {
          method: "GET",
        },
        currentToken
      );

      if (
        !isCurrentRequest(currentToken, version)
      ) {

        return {
          success: false,
          message:
            "Account changed. Please try again.",
        };

      }

      setWishlistItems(
        Array.isArray(latest.products)
          ? latest.products
          : []
      );

      setOwnerToken(currentToken);

      return {
        success: true,
        message:
          data.message || "Wishlist updated.",
      };

    } catch (err) {

      const message = mutationSucceeded
        ? "Wishlist saved, but refresh failed. Please reload your wishlist."
        : err.message ||
          "Unable to update your wishlist.";

      if (
        isCurrentRequest(currentToken, version)
      ) {

        setError(message);

      }

      return {
        success: false,
        message,
      };

    } finally {

      // An old request must not unlock
      // another account's active request

      if (mutationLock.current === lock) {

        mutationLock.current = null;

        if (
          isCurrentRequest(currentToken, version)
        ) {

          setUpdating(false);

          setLoading(false);

        }

      }

    }

  }

  // ========================================
  // ADD PRODUCT TO WISHLIST
  // ========================================

  async function addToWishlist(productOrId) {

    const productId =
      typeof productOrId === "object"
        ? productOrId?._id
        : productOrId;

    if (!productId) {

      return {
        success: false,
        message: "Invalid product.",
      };

    }

    return updateWishlist("", {
      method: "POST",
      body: JSON.stringify({
        productId,
      }),
    });

  }

  // ========================================
  // REMOVE INDIVIDUAL PRODUCT
  // ========================================

  async function removeFromWishlist(productId) {

    if (!productId) {

      return {
        success: false,
        message: "Invalid product.",
      };

    }

    return updateWishlist(
      `/${encodeURIComponent(productId)}`,
      {
        method: "DELETE",
      }
    );

  }

  // ========================================
  // TOGGLE WISHLIST HEART
  // ========================================

  async function toggleWishlist(productOrId) {

    const productId =
      typeof productOrId === "object"
        ? productOrId?._id
        : productOrId;

    if (!productId) {

      return {
        success: false,
        message: "Invalid product.",
      };

    }

    if (isInWishlist(productId)) {

      return removeFromWishlist(productId);

    }

    return addToWishlist(productId);

  }

  // ========================================
  // CLEAR ENTIRE WISHLIST
  // ========================================

  async function clearWishlist() {

    return updateWishlist("", {
      method: "DELETE",
    });

  }

  // ========================================
  // CLEAR ERROR MESSAGE
  // ========================================

  function clearError() {

    setError("");

  }

  // ========================================
  // TOTAL SAVED JERSEYS
  // ========================================

  const wishlistCount = visibleItems.length;

  // ========================================
  // CONTEXT PROVIDER
  // ========================================

  return (

    <WishlistContext.Provider
      value={{
        wishlistItems: visibleItems,
        wishlistCount,
        loading,
        updating,
        error,
        fetchWishlist,
        addToWishlist,
        removeFromWishlist,
        toggleWishlist,
        clearWishlist,
        isInWishlist,
        clearError,
      }}
    >

      {children}

    </WishlistContext.Provider>

  );

}

// ========================================
// CUSTOM WISHLIST HOOK
// ========================================

export function useWishlist() {

  const context = useContext(WishlistContext);

  if (!context) {

    throw new Error(
      "useWishlist must be used inside WishlistProvider"
    );

  }

  return context;

}