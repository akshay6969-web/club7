import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import {
  randomInt,
  randomBytes,
  createHash,
} from "node:crypto";

import mongoose from "mongoose";

import User from "../model/User.js";
import Otp from "../model/otp.js";
import { sendOtpEmail } from "../config/email.js";

// ========================================
// SECURITY CONFIGURATION
// ========================================

const OTP_EXPIRY = 5 * 60 * 1000;
const OTP_COOLDOWN = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const RESET_TOKEN_EXPIRY = 10 * 60 * 1000;

const RESET_MESSAGE =
  "If a verified account exists, a reset OTP will be sent.";

// ========================================
// HELPER FUNCTIONS
// ========================================

function safeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    membership: user.membership,
    role: user.role,
  };
}

function normalizeEmail(email) {
  return typeof email === "string"
    ? email.trim().toLowerCase()
    : "";
}

function isValidEmail(email) {
  return (
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

function isValidPassword(password) {
  return (
    typeof password === "string" &&
    password.length >= 8 &&
    password.trim().length > 0 &&
    Buffer.byteLength(password, "utf8") <= 72
  );
}

function normalizeOtp(otp) {
  return typeof otp === "string"
    ? otp.trim()
    : "";
}

function hashToken(token) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;

  return error;
}

function handleError(error, res, next) {
  if (
    Number.isInteger(error.status) &&
    error.status >= 400 &&
    error.status < 500
  ) {
    return res.status(error.status).json({
      message: error.message,
    });
  }

  return next(error);
}

// ========================================
// GENERATE ACCESS TOKEN
// ========================================

function tokenFor(user) {
  return jwt.sign(
    {
      userId: user._id.toString(),
      purpose: "access",
      sessionVersion: user.sessionVersion ?? 0,
    },
    process.env.JWT_SECRET,
    {
      algorithm: "HS256",
      expiresIn: "7d",
    }
  );
}

// ========================================
// CREATE AND SEND OTP
// ========================================

async function createAndSendOtp(email, purpose) {
  const otp = String(randomInt(100000, 1000000));
  const otpHash = await bcrypt.hash(otp, 10);
  const now = new Date();

  let record;

  try {
    record = await Otp.findOneAndUpdate(
      {
        email,
        purpose,
        $or: [
          {
            resendAvailableAt: { $lte: now },
          },
          {
            resendAvailableAt: { $exists: false },
          },
        ],
      },
      {
        $set: {
          email,
          purpose,
          otpHash,
          attempts: 0,
          expiresAt: new Date(
            now.getTime() + OTP_EXPIRY
          ),
          resendAvailableAt: new Date(
            now.getTime() + OTP_COOLDOWN
          ),
          consumedAt: null,
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );
  } catch (error) {
    if (error.code === 11000) {
      throw httpError(
        429,
        "Please wait 60 seconds before requesting another OTP."
      );
    }

    throw error;
  }

  try {
    await sendOtpEmail(email, otp, purpose);
  } catch (error) {
    await Otp.updateOne(
      {
        _id: record._id,
        otpHash,
        consumedAt: null,
      },
      {
        $set: {
          consumedAt: new Date(),
        },
      }
    );

    throw error;
  }
}

// ========================================
// CHECK OTP
// ========================================

async function checkOtp(email, purpose, otp) {
  const record = await Otp.findOne({
    email,
    purpose,
  });

  if (
    !record ||
    record.expiresAt.getTime() <= Date.now()
  ) {
    throw httpError(
      400,
      "OTP expired. Please request a new OTP."
    );
  }

  if (record.consumedAt) {
    throw httpError(
      400,
      "OTP is no longer valid. Please request a new OTP."
    );
  }

  if (record.attempts >= MAX_OTP_ATTEMPTS) {
    throw httpError(
      429,
      "Too many incorrect attempts. Please request a new OTP."
    );
  }

  const isCorrect = await bcrypt.compare(
    otp,
    record.otpHash
  );

  if (!isCorrect) {
    const updated = await Otp.findOneAndUpdate(
      {
        _id: record._id,
        otpHash: record.otpHash,
        consumedAt: null,
        expiresAt: { $gt: new Date() },
        attempts: { $lt: MAX_OTP_ATTEMPTS },
      },
      {
        $inc: {
          attempts: 1,
        },
      },
      {
        new: true,
      }
    );

    if (!updated) {
      throw httpError(
        400,
        "OTP is no longer valid. Please request a new OTP."
      );
    }

    if (updated.attempts >= MAX_OTP_ATTEMPTS) {
      throw httpError(
        429,
        "Too many incorrect attempts. Please request a new OTP."
      );
    }

    throw httpError(400, "Incorrect OTP.");
  }

  return record;
}

// ========================================
// ATOMIC OTP CONSUMPTION
// ========================================

async function consumeOtp(record, session) {
  const consumed = await Otp.findOneAndUpdate(
    {
      _id: record._id,
      otpHash: record.otpHash,
      consumedAt: null,
      expiresAt: { $gt: new Date() },
      attempts: { $lt: MAX_OTP_ATTEMPTS },
    },
    {
      $set: {
        consumedAt: new Date(),
      },
    },
    {
      new: true,
      session,
    }
  );

  if (!consumed) {
    throw httpError(
      400,
      "OTP is no longer valid. Please request a new OTP."
    );
  }
}

// ========================================
// REGISTER
// ========================================

export async function register(req, res, next) {
  try {
    const {
      name,
      email,
      password,
      membership,
      acceptedTerms,
    } = req.body || {};

    const normalizedEmail = normalizeEmail(email);

    const normalizedName =
      typeof name === "string" ? name.trim() : "";

    if (
      normalizedName.length < 2 ||
      normalizedName.length > 80
    ) {
      return res.status(400).json({
        message:
          "Name must contain between 2 and 80 characters.",
      });
    }

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address.",
      });
    }

    if (!isValidPassword(password)) {
      return res.status(400).json({
        message:
          "Password must contain at least 8 characters, cannot contain only spaces, and must not exceed 72 bytes.",
      });
    }

    if (acceptedTerms !== true) {
      return res.status(400).json({
        message:
          "Please accept the terms and conditions.",
      });
    }

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message:
          "An account with this email already exists.",
      });
    }

    const selectedMembership = [
      "standard",
      "gold",
      "elite",
    ].includes(membership)
      ? membership
      : "standard";

    await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password,
      membership: selectedMembership,
      role: "customer",
      isVerified: false,
      sessionVersion: 0,
    });

    try {
      await createAndSendOtp(
        normalizedEmail,
        "verification"
      );
    } catch (error) {
      console.error(
        "Registration OTP delivery failed."
      );

      return res.status(201).json({
        message:
          "Account created, but OTP delivery failed. Please request a new OTP.",
        email: normalizedEmail,
        requiresVerification: true,
      });
    }

    return res.status(201).json({
      message:
        "OTP sent to your email. Please verify your account.",
      email: normalizedEmail,
      requiresVerification: true,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message:
          "An account with this email already exists.",
      });
    }

    return handleError(error, res, next);
  }
}

// ========================================
// VERIFY EMAIL
// ========================================

export async function verifyEmail(req, res, next) {
  try {
    const email = normalizeEmail(req.body?.email);
    const otp = normalizeOtp(req.body?.otp);

    if (
      !isValidEmail(email) ||
      !/^\d{6}$/.test(otp)
    ) {
      return res.status(400).json({
        message:
          "Please enter a valid email and 6-digit OTP.",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        message: "User account not found.",
      });
    }

    if (user.isVerified) {
      return res.json({
        message: "Email is already verified.",
      });
    }

    const record = await checkOtp(
      email,
      "verification",
      otp
    );

    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        await consumeOtp(record, session);

        const updatedUser = await User.findOneAndUpdate(
          {
            _id: user._id,
            email,
            isVerified: false,
          },
          {
            $set: {
              isVerified: true,
            },
          },
          {
            new: true,
            session,
          }
        );

        if (!updatedUser) {
          throw httpError(
            400,
            "Unable to verify this account."
          );
        }
      });
    } finally {
      await session.endSession();
    }

    return res.json({
      message:
        "Email verified successfully. You can now sign in.",
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// ========================================
// RESEND VERIFICATION OTP
// ========================================

export async function resendOtp(req, res, next) {
  try {
    const email = normalizeEmail(req.body?.email);

    if (!isValidEmail(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address.",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        message: "User account not found.",
      });
    }

    if (user.isVerified) {
      return res.status(400).json({
        message: "Email is already verified.",
      });
    }

    await createAndSendOtp(email, "verification");

    return res.json({
      message:
        "A new OTP has been sent to your email.",
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// ========================================
// LOGIN
// ========================================

export async function login(req, res, next) {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;

    if (
      !isValidEmail(email) ||
      typeof password !== "string" ||
      !password.trim() ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message:
          "Please enter a valid email and password.",
      });
    }

    const user = await User.findOne({
      email,
    }).select("+password");

    if (
      !user ||
      !(await user.comparePassword(password))
    ) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        message:
          "Please verify your email before logging in.",
        requiresVerification: true,
        email: user.email,
      });
    }

    return res.json({
      message: "Login successful.",
      token: tokenFor(user),
      user: safeUser(user),
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// ========================================
// FORGOT PASSWORD
// ========================================

export async function forgotPassword(req, res, next) {
  try {
    const email = normalizeEmail(req.body?.email);

    if (!isValidEmail(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address.",
      });
    }

    const user = await User.findOne({
      email,
      isVerified: true,
    });

    if (user) {
      try {
        await createAndSendOtp(email, "reset");
      } catch (error) {
        if (error.status !== 429) {
          console.error(
            "Password reset OTP request failed."
          );
        }
      }
    }

    return res.json({
      message: RESET_MESSAGE,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// ========================================
// VERIFY PASSWORD RESET OTP
// ========================================

export async function verifyResetOtp(req, res, next) {
  try {
    const email = normalizeEmail(req.body?.email);
    const otp = normalizeOtp(req.body?.otp);

    if (
      !isValidEmail(email) ||
      !/^\d{6}$/.test(otp)
    ) {
      return res.status(400).json({
        message:
          "Please enter a valid email and 6-digit OTP.",
      });
    }

    const record = await checkOtp(email, "reset", otp);

    const resetToken = randomBytes(32).toString("hex");

    const resetTokenHash = hashToken(resetToken);

    const resetTokenExpiresAt = new Date(
      Date.now() + RESET_TOKEN_EXPIRY
    );

    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        await consumeOtp(record, session);

        const user = await User.findOneAndUpdate(
          {
            email,
            isVerified: true,
          },
          {
            $set: {
              resetTokenHash,
              resetTokenExpiresAt,
            },
          },
          {
            new: true,
            session,
          }
        );

        if (!user) {
          throw httpError(
            400,
            "Unable to verify the reset request."
          );
        }
      });
    } finally {
      await session.endSession();
    }

    return res.json({
      message:
        "OTP verified successfully. You can now reset your password.",
      resetToken,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// ========================================
// RESET PASSWORD
// ========================================

export async function resetPassword(req, res, next) {
  try {
    const { resetToken, newPassword } = req.body || {};

    if (
      typeof resetToken !== "string" ||
      !/^[a-f0-9]{64}$/.test(resetToken)
    ) {
      return res.status(401).json({
        message:
          "Reset session expired or invalid. Please verify OTP again.",
      });
    }

    if (!isValidPassword(newPassword)) {
      return res.status(400).json({
        message:
          "Password must contain at least 8 characters, cannot contain only spaces, and must not exceed 72 bytes.",
      });
    }

    const resetTokenHash = hashToken(resetToken);

    const user = await User.findOne({
      resetTokenHash,
      resetTokenExpiresAt: {
        $gt: new Date(),
      },
      isVerified: true,
    }).select("+resetTokenHash");

    if (!user) {
      return res.status(401).json({
        message:
          "Reset session expired or invalid. Please verify OTP again.",
      });
    }

    const hashedPassword = await bcrypt.hash(
      newPassword,
      12
    );

    const updatedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        resetTokenHash,
        resetTokenExpiresAt: {
          $gt: new Date(),
        },
        isVerified: true,
      },
      {
        $set: {
          password: hashedPassword,
          passwordChangedAt: new Date(),
          resetTokenHash: null,
          resetTokenExpiresAt: null,
        },
        $inc: {
          sessionVersion: 1,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedUser) {
      return res.status(401).json({
        message:
          "Reset session expired or already used. Please verify OTP again.",
      });
    }

    return res.json({
      message:
        "Password reset successfully. Please sign in again.",
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// ========================================
// CHANGE PASSWORD
// POST /api/auth/change-password
// ========================================

export async function changePassword(req, res, next) {
  try {
    res.set("Cache-Control", "no-store");

    const {
      currentPassword,
      newPassword,
    } = req.body || {};

    // Validate current password input.

    if (
      typeof currentPassword !== "string" ||
      !currentPassword.trim() ||
      Buffer.byteLength(currentPassword, "utf8") > 72
    ) {
      throw httpError(
        400,
        "Please enter your current password."
      );
    }

    // Validate new password input.

    if (!isValidPassword(newPassword)) {
      throw httpError(
        400,
        "New password must contain at least 8 characters, cannot contain only spaces, and must not exceed 72 bytes."
      );
    }

    // Verify authenticated access token.

    const authorization =
      req.get("Authorization") || "";

    const match = authorization.match(
      /^Bearer\s+(\S+)$/i
    );

    let claims;

    try {
      if (!match) {
        throw new Error("Missing access token");
      }

      claims = jwt.verify(
        match[1],
        process.env.JWT_SECRET,
        {
          algorithms: ["HS256"],
        }
      );
    } catch {
      throw httpError(
        401,
        "Session expired or invalid. Please sign in again."
      );
    }

    if (
      !req.userId ||
      claims.purpose !== "access" ||
      String(claims.userId) !== String(req.userId) ||
      !Number.isSafeInteger(claims.sessionVersion) ||
      claims.sessionVersion < 0
    ) {
      throw httpError(
        401,
        "Session expired or invalid. Please sign in again."
      );
    }

    // Match the session version.

    const versionFilter =
      claims.sessionVersion === 0
        ? {
            $or: [
              { sessionVersion: 0 },
              { sessionVersion: { $exists: false } },
            ],
          }
        : {
            sessionVersion: claims.sessionVersion,
          };

    const userFilter = {
      _id: req.userId,
      isVerified: true,
      ...versionFilter,
    };

    const user = await User.findOne(
      userFilter
    ).select("+password");

    if (!user) {
      throw httpError(
        401,
        "Session expired or invalid. Please sign in again."
      );
    }

    // Verify existing password.

    const correctPassword =
      await user.comparePassword(currentPassword);

    if (!correctPassword) {
      throw httpError(
        400,
        "Current password is incorrect."
      );
    }

    // Prevent password reuse.

    if (await user.comparePassword(newPassword)) {
      throw httpError(
        400,
        "Choose a password different from your current password."
      );
    }

    // Hash the new password.

    const hashedPassword = await bcrypt.hash(
      newPassword,
      12
    );

    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        const changedAt = new Date();

        const updatedUser = await User.findOneAndUpdate(
          {
            ...userFilter,
            password: user.password,
          },
          {
            $set: {
              password: hashedPassword,
              passwordChangedAt: changedAt,
              resetTokenHash: null,
              resetTokenExpiresAt: null,
            },
            $inc: {
              sessionVersion: 1,
            },
          },
          {
            new: true,
            runValidators: true,
            session,
          }
        );

        if (!updatedUser) {
          throw httpError(
            401,
            "Your session has changed. Please sign in again."
          );
        }

        // Invalidate outstanding reset OTPs.

        await Otp.updateMany(
          {
            email: user.email,
            purpose: "reset",
            consumedAt: null,
          },
          {
            $set: {
              consumedAt: changedAt,
            },
          },
          {
            session,
          }
        );
      });
    } finally {
      await session.endSession();
    }

    return res.json({
      passwordChanged: true,
      message:
        "Password changed successfully. Please sign in again.",
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// ========================================
// GET CURRENT USER
// ========================================

export async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.userId);

    if (!user || !user.isVerified) {
      return res.status(401).json({
        message:
          "Session expired or invalid. Please sign in again.",
      });
    }

    return res.json({
      user: safeUser(user),
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}