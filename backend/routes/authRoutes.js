import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
  register,
  login,
  getMe,
  verifyEmail,
  resendOtp,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
  changePassword,
} from "../controller/authController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = Router();

const FIFTEEN_MINUTES = 15 * 60 * 1000;

// ========================================
// RATE LIMIT CONFIGURATION
// ========================================

function createAuthLimiter(
  limit,
  message,
  skipSuccessfulRequests = false
) {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests,
    message: {
      message,
    },
  });
}

const registerLimiter = createAuthLimiter(
  5,
  "Too many registration requests. Please try again after 15 minutes."
);

const loginLimiter = createAuthLimiter(
  10,
  "Too many unsuccessful login attempts. Please try again after 15 minutes.",
  true
);

const verifyEmailLimiter = createAuthLimiter(
  15,
  "Too many email verification requests. Please try again after 15 minutes."
);

const resendOtpLimiter = createAuthLimiter(
  5,
  "Too many OTP resend requests. Please try again after 15 minutes."
);

const forgotPasswordLimiter = createAuthLimiter(
  5,
  "Too many password recovery requests. Please try again after 15 minutes."
);

const verifyResetOtpLimiter = createAuthLimiter(
  15,
  "Too many reset OTP verification requests. Please try again after 15 minutes."
);

const resetPasswordLimiter = createAuthLimiter(
  5,
  "Too many password reset requests. Please try again after 15 minutes."
);

const changePasswordLimiter = createAuthLimiter(
  5,
  "Too many password change requests. Please try again after 15 minutes."
);

// ========================================
// REGISTRATION AND EMAIL VERIFICATION
// ========================================

router.post("/register", registerLimiter, register);

router.post(
  "/verify-email",
  verifyEmailLimiter,
  verifyEmail
);

router.post("/resend-otp", resendOtpLimiter, resendOtp);

// ========================================
// LOGIN AND CURRENT USER
// ========================================

router.post("/login", loginLimiter, login);

router.get("/me", protect, getMe);

// ========================================
// AUTHENTICATED PASSWORD CHANGE
// ========================================

router.post(
  "/change-password",
  changePasswordLimiter,
  protect,
  changePassword
);

// ========================================
// FORGOT PASSWORD AND PASSWORD RESET
// ========================================

router.post(
  "/forgot-password",
  forgotPasswordLimiter,
  forgotPassword
);

router.post(
  "/verify-reset-otp",
  verifyResetOtpLimiter,
  verifyResetOtp
);

router.post(
  "/reset-password",
  resetPasswordLimiter,
  resetPassword
);

export default router;