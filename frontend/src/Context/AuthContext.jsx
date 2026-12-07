
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";

import {
  getToken,
  getUser,
  saveSession,
  clearSession,
  updateStoredUser,
} from "../auth/session.js";

const AuthContext = createContext(null);

const API =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api";

// ========================================
// AUTHENTICATION PROVIDER
// ========================================

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(true);

  const [sessionError, setSessionError] =
    useState("");

  const requestId = useRef(0);

  const authenticatedToken = useRef(null);

  // ========================================
  // VALIDATE STORED SESSION
  // ========================================

  const validateSession = useCallback(async () => {
    const currentRequest = ++requestId.current;

    const token = getToken();

    setSessionError("");

    if (!token) {
      authenticatedToken.current = null;

      setUser(null);
      setLoading(false);

      return false;
    }

    setLoading(true);

    const isCurrent = () =>
      currentRequest === requestId.current &&
      getToken() === token;

    try {
      const response = await fetch(
        `${API}/auth/me`,
        {
          method: "GET",

          headers: {
            Authorization: `Bearer ${token}`,
          },

          cache: "no-store",
        }
      );

      const data = await response
        .json()
        .catch(() => ({}));

      // Ignore outdated requests

      if (!isCurrent()) return false;

      // Invalid or expired authentication

      if (response.status === 401) {
        authenticatedToken.current = null;

        clearSession(false);

        setUser(null);

        return false;
      }

      // Temporary server errors

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Unable to validate your session."
        );
      }

      // Validate backend response

      if (!data.user || !data.user.id) {
        throw new Error(
          "Invalid session response."
        );
      }

      // Update stored user

      updateStoredUser(data.user);

      authenticatedToken.current = token;

      setUser(data.user);

      return true;

    } catch (error) {

      if (!isCurrent()) return false;

      authenticatedToken.current = null;

      setUser(null);

      // Preserve token during temporary errors

      setSessionError(
        error.message ||
          "Unable to connect to the server."
      );

      return false;

    } finally {

      if (
        currentRequest === requestId.current
      ) {
        setLoading(false);
      }

    }
  }, []);

  // ========================================
  // SYNCHRONIZE UPDATED PERSONAL INFORMATION
  // ========================================

  const updateUserProfile = useCallback(
    (updatedProfile, expectedToken) => {

      // Require a validated active session

      if (
        loading ||
        sessionError ||
        !user ||
        !expectedToken ||
        getToken() !== expectedToken ||
        authenticatedToken.current !== expectedToken
      ) {
        return false;
      }

      // Validate updated customer information

      if (
        !updatedProfile ||
        updatedProfile.id !== user.id ||
        typeof updatedProfile.name !== "string"
      ) {
        return false;
      }

      const name = updatedProfile.name.trim();

      if (
        name.length < 2 ||
        name.length > 80
      ) {
        return false;
      }

      try {
        const storedUser = getUser();

        // Ensure browser storage belongs
        // to the same authenticated customer

        if (
          !storedUser ||
          storedUser.id !== user.id ||
          getToken() !== expectedToken
        ) {
          return false;
        }

        // Only synchronize the permitted name.
        // Preserve all authentication fields.

        const nextUser = {
          ...user,
          name,
        };

        // Update the active browser storage

        updateStoredUser(nextUser);

        // Ignore older validation responses

        requestId.current += 1;

        // Update React authentication state

        setUser(nextUser);

        return true;

      } catch {

        // The profile may already be saved
        // in MongoDB even if storage fails.

        return false;
      }
    },
    [user, loading, sessionError]
  );

  // ========================================
  // LOGIN SESSION
  // ========================================

  const login = useCallback(
    (token, userData, rememberMe = false) => {

      requestId.current += 1;

      authenticatedToken.current = null;

      saveSession(
        token,
        userData,
        rememberMe
      );
    },
    []
  );

  // ========================================
  // LOGOUT SESSION
  // ========================================

  const logout = useCallback(() => {
    requestId.current += 1;

    authenticatedToken.current = null;

    clearSession(false);

    setUser(null);
    setSessionError("");
    setLoading(false);

    window.dispatchEvent(
      new Event("club7:auth-change")
    );
  }, []);

  // ========================================
  // SESSION CHANGE LISTENERS
  // ========================================

  useEffect(() => {
    validateSession();

    function handleAuthChange() {
      validateSession();
    }

    function handleStorageChange(event) {
      if (
        event.key === "club7_token" ||
        event.key === "club7_user" ||
        event.key === null
      ) {
        validateSession();
      }
    }

    window.addEventListener(
      "club7:auth-change",
      handleAuthChange
    );

    window.addEventListener(
      "storage",
      handleStorageChange
    );

    return () => {
      requestId.current += 1;

      authenticatedToken.current = null;

      window.removeEventListener(
        "club7:auth-change",
        handleAuthChange
      );

      window.removeEventListener(
        "storage",
        handleStorageChange
      );
    };

  }, [validateSession]);

  // ========================================
  // AUTHENTICATION CONTEXT VALUE
  // ========================================

  const value = {
    user,

    loading,

    sessionError,

    isAuthenticated: Boolean(
      user &&
      getToken() &&
      authenticatedToken.current === getToken()
    ),

    isAdmin: user?.role === "admin",

    login,

    logout,

    validateSession,

    updateUserProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// ========================================
// CUSTOM AUTHENTICATION HOOK
// ========================================

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider."
    );
  }

  return context;
}
