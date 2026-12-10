
import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import path from "node:path";
import { fileURLToPath } from "node:url";

import { connectDB } from "./config/db.js";

import User from "./model/User.js";
import Otp from "./model/otp.js";

import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import wishlistRoutes from "./routes/WishlistRoutes.js";

// NEW: CUSTOMER PROFILE ROUTES

import profileRoutes from "./routes/profileRoutes.js";

// ========================================
// SERVER CONFIGURATION
// ========================================

const app = express();

const PORT = process.env.PORT || 5000;

const currentFile = fileURLToPath(import.meta.url);
const currentDir = path.dirname(currentFile);

// ========================================
// ENVIRONMENT VALIDATION
// ========================================

if (!process.env.JWT_SECRET) {
  throw new Error(
    "JWT_SECRET is missing in backend/.env"
  );
}

if (
  Buffer.byteLength(
    process.env.JWT_SECRET,
    "utf8"
  ) < 32
) {
  throw new Error(
    "JWT_SECRET must contain at least 32 bytes."
  );
}

// ========================================
// SECURITY HEADERS
// ========================================

app.disable("x-powered-by");

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  })
);

// ========================================
// CORS CONFIGURATION
// ========================================


const isProduction =
  process.env.NODE_ENV === "production";

const configuredOrigins = (
  process.env.FRONTEND_ORIGINS || ""
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const developmentOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
  "http://localhost:5176",
];

if (isProduction && configuredOrigins.length === 0) {
  throw new Error(
    "FRONTEND_ORIGINS must be configured in production."
  );
}

const allowedOrigins = isProduction
  ? configuredOrigins
  : [
      ...new Set([
        ...developmentOrigins,
        ...configuredOrigins,
      ]),
    ];

app.use(
  cors({
    origin: allowedOrigins,
  })
);

// ========================================
// BODY PARSER
// ========================================

app.use(
  express.json({
    limit: "10kb",
  })
);

// ========================================
// RATE LIMIT CONFIGURATION
// ========================================

const FIFTEEN_MINUTES = 15 * 60 * 1000;

function createApiLimiter(limit, message) {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES,

    limit,

    standardHeaders: "draft-7",

    legacyHeaders: false,

    message: {
      message,
    },
  });
}

// ========================================
// AUTHENTICATION RATE LIMITER
// ========================================

const authLimiter = createApiLimiter(
  100,
  "Too many authentication requests. Please try again later."
);

// ========================================
// PRODUCT RATE LIMITER
// ========================================

const productLimiter = createApiLimiter(
  300,
  "Too many product requests. Please try again later."
);

// ========================================
// ORDER RATE LIMITER
// ========================================

const orderLimiter = createApiLimiter(
  60,
  "Too many order requests. Please try again later."
);

// ========================================
// WISHLIST RATE LIMITER
// ========================================

const wishlistLimiter = createApiLimiter(
  120,
  "Too many wishlist requests. Please try again later."
);

// ========================================
// NEW: PROFILE RATE LIMITER
// ========================================

const profileLimiter = createApiLimiter(
  100,
  "Too many profile requests. Please try again later."
);

// ========================================
// HEALTH CHECK
// ========================================

app.get("/api/health", (_req, res) => {
  return res.json({
    status: "ok",
    service: "Club 7 API",
  });
});

// ========================================
// SERVE UPLOADED PRODUCT IMAGES
// ========================================

app.use(
  "/uploads",
  express.static(
    path.join(currentDir, "uploads")
  )
);

// ========================================
// AUTHENTICATION ROUTES
// ========================================

app.use(
  "/api/auth",
  authLimiter,
  authRoutes
);

// ========================================
// PRODUCT ROUTES
// ========================================

app.use(
  "/api/products",
  productLimiter,
  productRoutes
);

// ========================================
// ORDER ROUTES
// ========================================

app.use(
  "/api/orders",
  orderLimiter,
  orderRoutes
);

// ========================================
// WISHLIST ROUTES
// ========================================

app.use(
  "/api/wishlist",
  wishlistLimiter,
  wishlistRoutes
);

// ========================================
// NEW: CUSTOMER PROFILE ROUTES
// ========================================

app.use(
  "/api/profile",
  profileLimiter,
  profileRoutes
);

// ========================================
// 404 ERROR HANDLER
// ========================================

app.use((_req, res) => {
  return res.status(404).json({
    message: "API route not found.",
  });
});

// ========================================
// CENTRALIZED ERROR HANDLER
// ========================================

app.use((err, _req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  // Invalid JSON request
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Invalid JSON request.",
    });
  }

  // Oversized JSON request
  if (err.type === "entity.too.large") {
    return res.status(413).json({
      message: "Request body is too large.",
    });
  }

  // MongoDB validation error
  if (err.name === "ValidationError") {
    return res.status(400).json({
      message:
        "Invalid data. Please check your input.",
    });
  }

  // Invalid MongoDB ID
  if (err.name === "CastError") {
    return res.status(400).json({
      message: "Invalid resource ID.",
    });
  }

  // Duplicate database record
  if (err.code === 11000) {
    return res.status(409).json({
      message: "This record already exists.",
    });
  }

  // Multer image size error
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({
      message: "Image must be smaller than 5 MB.",
    });
  }

  // Invalid image type
  if (
    err.message ===
    "Only JPG, PNG and WEBP images are allowed."
  ) {
    return res.status(400).json({
      message: err.message,
    });
  }

  // Avoid logging passwords, OTPs,
  // reset tokens and full request bodies.
  console.error("Server error:", {
    name: err.name || "Error",
    code: err.code || "UNKNOWN",
  });

  return res.status(500).json({
    message: "Unexpected server error.",
  });
});

// ========================================
// START SERVER
// ========================================

try {
  // Connect MongoDB
  await connectDB();

  // Ensure authentication indexes exist
  // before accepting API requests.
  await User.createIndexes();
  await Otp.createIndexes();

  console.log(
    "Authentication database indexes ready"
  );

  app.listen(PORT, () => {
    console.log(
      `Club 7 API listening on http://localhost:${PORT}`
    );
  });
} catch (err) {
  console.error("Server startup failed:", {
    name: err.name || "Error",
    code: err.code || "UNKNOWN",
  });

  process.exit(1);
}
