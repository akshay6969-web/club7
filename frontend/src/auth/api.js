import {
  getToken,
  clearSession,
} from "./session.js";

const API =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api";

// Public authentication endpoints
const PUBLIC_AUTH_ROUTES = [
  "/auth/login",
  "/auth/register",
  "/auth/verify-email",
  "/auth/resend-otp",
  "/auth/forgot-password",
  "/auth/verify-reset-otp",
  "/auth/reset-password",
];

// Custom API error
export class ApiError extends Error {
  constructor(message, status, data = {}) {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

// Centralized API request helper
export async function apiRequest(path, options = {}) {
  const {
    auth = true,
    headers: customHeaders,
    ...fetchOptions
  } = options;

  const route = path.split("?")[0];

  const isPublicAuthRoute =
    PUBLIC_AUTH_ROUTES.includes(route);

  const token =
    auth && !isPublicAuthRoute
      ? getToken()
      : null;

  const headers = new Headers(customHeaders || {});

  // Support JSON and FormData requests
  if (
    !(fetchOptions.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  // Automatically attach authentication token
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response;

  try {
    response = await fetch(`${API}${path}`, {
      ...fetchOptions,
      headers,
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }

    throw new ApiError(
      "Unable to connect to the server. Please try again.",
      0
    );
  }

  const data = await response.json().catch(() => ({}));

  // Clear invalid authenticated sessions
  if (
    response.status === 401 &&
    token &&
    !isPublicAuthRoute &&
    getToken() === token &&
    headers.get("Authorization") === `Bearer ${token}`
  ) {
    clearSession();
  }

  // Handle unsuccessful API responses
  if (!response.ok) {
    throw new ApiError(
      data.message || "Request failed. Please try again.",
      response.status,
      data
    );
  }

  return data;
}