
import mongoose from "mongoose";

const otpSchema = new mongoose.Schema(
  {
    // ========================================
    // ACCOUNT INFORMATION
    // ========================================

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    purpose: {
      type: String,
      enum: ["verification", "reset"],
      required: true,
    },

    // ========================================
    // OTP SECURITY
    // ========================================

    otpHash: {
      type: String,
      required: true,
    },

    attempts: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
      validate: {
        validator: Number.isSafeInteger,
        message: "Invalid OTP attempt count.",
      },
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    // ========================================
    // RESEND COOLDOWN
    // ========================================

    resendAvailableAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 60 * 1000),
    },

    // ========================================
    // SINGLE-USE OTP PROTECTION
    // ========================================

    consumedAt: {
      type: Date,
      default: null,
    },
  },

  {
    timestamps: true,
  }
);

// ========================================
// PREVENT DUPLICATE OTP RECORDS
// ========================================

otpSchema.index(
  {
    email: 1,
    purpose: 1,
  },
  {
    unique: true,
  }
);

// ========================================
// AUTOMATIC EXPIRED OTP CLEANUP
// ========================================

otpSchema.index(
  {
    expiresAt: 1,
  },
  {
    expireAfterSeconds: 0,
  }
);

// ========================================
// EXPORT OTP MODEL
// ========================================

export default mongoose.model("Otp", otpSchema);
