
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import User from "../model/User.js";

// ========================================
// AUTHENTICATION ERROR RESPONSE
// ========================================

function invalidSession(res) {
  return res.status(401).json({
    message:
      "Session expired or invalid. Please sign in again.",
  });
}

// ========================================
// PROTECTED API MIDDLEWARE
// ========================================

export async function protect(req, res, next) {
  const header = req.headers.authorization || "";

  const match = /^Bearer\s+(\S+)$/i.exec(header);

  const token = match ? match[1] : null;

  // ========================================
  // CHECK AUTHORIZATION TOKEN
  // ========================================

  if (!token) {
    return res.status(401).json({
      message: "Authentication required.",
    });
  }

  // ========================================
  // VERIFY JWT SIGNATURE AND EXPIRATION
  // ========================================

  let decoded;

  try {
    decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      {
        algorithms: ["HS256"],
      }
    );
  } catch {
    return invalidSession(res);
  }

  // ========================================
  // VALIDATE TOKEN PAYLOAD
  // ========================================

  if (
    !decoded ||
    typeof decoded !== "object" ||
    decoded.purpose !== "access" ||
    typeof decoded.userId !== "string" ||
    !mongoose.isObjectIdOrHexString(decoded.userId) ||
    !Number.isSafeInteger(decoded.sessionVersion) ||
    decoded.sessionVersion < 0 ||
    !Number.isFinite(decoded.exp)
  ) {
    return invalidSession(res);
  }

  try {
    // ========================================
    // LOAD CURRENT USER FROM MONGODB
    // ========================================

    const user = await User.findById(
      decoded.userId
    ).select(
      "-password -resetTokenHash -resetTokenExpiresAt"
    );

    // ========================================
    // CHECK USER ACCOUNT
    // ========================================

    if (!user) {
      return invalidSession(res);
    }

    // ========================================
    // CHECK EMAIL VERIFICATION
    // ========================================

    if (!user.isVerified) {
      return invalidSession(res);
    }

    // ========================================
    // VALIDATE CURRENT SESSION VERSION
    // ========================================

    const currentSessionVersion =
      user.sessionVersion ?? 0;

    if (
      decoded.sessionVersion !==
      currentSessionVersion
    ) {
      return invalidSession(res);
    }

    // ========================================
    // ATTACH AUTHENTICATED USER
    // ========================================

    req.userId = user._id.toString();
    req.user = user;

    return next();
  } catch (error) {
    // Database errors are handled by the
    // centralized server error handler.

    return next(error);
  }
}

// ========================================
// ADMIN-ONLY PERMISSION
// ========================================

export function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      message:
        "Access denied. Admin permission required.",
    });
  }

  return next();
}
