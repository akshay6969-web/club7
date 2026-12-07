const TOKEN_KEY = "club7_token";
const USER_KEY = "club7_user";

// Notify the application when authentication changes
function notifySessionChange() {
  window.dispatchEvent(
    new Event("club7:auth-change")
  );
}

// Find the active session storage
function getActiveStorage() {
  if (sessionStorage.getItem(TOKEN_KEY)) {
    return sessionStorage;
  }

  if (localStorage.getItem(TOKEN_KEY)) {
    return localStorage;
  }

  return null;
}

// Get the current authentication token
export function getToken() {
  const storage = getActiveStorage();

  return storage
    ? storage.getItem(TOKEN_KEY)
    : null;
}

// Get the stored user
export function getUser() {
  const storage = getActiveStorage();

  if (!storage) return null;

  try {
    return JSON.parse(
      storage.getItem(USER_KEY) || "null"
    );
  } catch {
    return null;
  }
}

// Check whether Remember Me is enabled
export function isRemembered() {
  return getActiveStorage() === localStorage;
}

// Save a new login session
export function saveSession(
  token,
  user,
  rememberMe = false
) {
  if (
    typeof token !== "string" ||
    !token.trim() ||
    !user ||
    typeof user !== "object"
  ) {
    throw new Error("Invalid login session.");
  }

  // Remove previous authentication data
  clearSession(false);

  const storage = rememberMe
    ? localStorage
    : sessionStorage;

  storage.setItem(TOKEN_KEY, token);
  storage.setItem(USER_KEY, JSON.stringify(user));

  notifySessionChange();
}

// Update user information after backend validation
export function updateStoredUser(user) {
  const storage = getActiveStorage();

  if (!storage || !user) return;

  storage.setItem(USER_KEY, JSON.stringify(user));
}

// Check whether a token exists
export function hasSession() {
  return Boolean(getToken());
}

// Clear authentication data
export function clearSession(notify = true) {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);

  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);

  if (notify) {
    notifySessionChange();
  }
}