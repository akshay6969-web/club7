
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// ========================================
// SAVED DELIVERY ADDRESS SCHEMA
// ========================================

const addressSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      enum: ["Home", "Work", "Other"],
      default: "Home",
    },

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
      match: [
        /^[6-9][0-9]{9}$/,
        "Enter a valid 10-digit mobile number.",
      ],
    },

    address: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 300,
    },

    landmark: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },

    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    state: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    pincode: {
      type: String,
      required: true,
      trim: true,
      match: [
        /^[1-9][0-9]{5}$/,
        "Enter a valid 6-digit PIN code.",
      ],
    },

    country: {
      type: String,
      enum: ["India"],
      default: "India",
      required: true,
    },

    isDefault: {
      type: Boolean,
      default: false,
    },
  },

  {
    timestamps: true,
  }
);

// ========================================
// MAIN USER SCHEMA
// ========================================

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false,
      validate: {
        validator: function (value) {
          return (
            typeof value === "string" &&
            value.trim().length > 0 &&
            Buffer.byteLength(value, "utf8") <= 72
          );
        },
        message:
          "Password must not contain only spaces or exceed 72 bytes.",
      },
    },

    // ========================================
    // CUSTOMER PROFILE INFORMATION
    // ========================================

    phone: {
      type: String,
      trim: true,
      default: "",
      validate: {
        validator: function (value) {
          return (
            value === "" ||
            (
              typeof value === "string" &&
              /^[6-9][0-9]{9}$/.test(value)
            )
          );
        },
        message:
          "Enter a valid 10-digit mobile number.",
      },
    },

    // ========================================
    // SAVED DELIVERY ADDRESSES
    // ========================================

    addresses: {
      type: [addressSchema],
      default: [],
      validate: [
        {
          validator: function (addresses) {
            return (
              Array.isArray(addresses) &&
              addresses.length <= 5
            );
          },
          message:
            "You can save a maximum of 5 addresses.",
        },

        {
          validator: function (addresses) {
            return (
              Array.isArray(addresses) &&
              addresses.filter(
                (address) =>
                  address.isDefault === true
              ).length <= 1
            );
          },
          message:
            "Only one address can be set as default.",
        },
      ],
    },

    // ========================================
    // EMAIL VERIFICATION
    // ========================================

    isVerified: {
      type: Boolean,
      default: false,
    },

    // ========================================
    // CUSTOMER MEMBERSHIP
    // ========================================

    membership: {
      type: String,
      enum: ["standard", "gold", "elite"],
      default: "standard",
    },

    // ========================================
    // USER ACCESS PERMISSIONS
    // ========================================

    role: {
      type: String,
      enum: ["customer", "admin"],
      default: "customer",
    },

    // ========================================
    // SESSION SECURITY
    // ========================================

    sessionVersion: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Invalid session version.",
      },
    },

    passwordChangedAt: {
      type: Date,
      default: null,
    },

    // ========================================
    // PASSWORD RESET SECURITY
    // ========================================

    resetTokenHash: {
      type: String,
      default: null,
      select: false,
    },

    resetTokenExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
  },

  {
    timestamps: true,
  }
);

// ========================================
// HASH PASSWORD BEFORE SAVING
// ========================================

userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }

  this.password = await bcrypt.hash(
    this.password,
    12
  );
});

// ========================================
// COMPARE PASSWORD DURING LOGIN
// ========================================

userSchema.methods.comparePassword = function (
  value
) {
  if (
    typeof value !== "string" ||
    typeof this.password !== "string"
  ) {
    return Promise.resolve(false);
  }

  return bcrypt.compare(
    value,
    this.password
  );
};

// ========================================
// EXPORT USER MODEL
// ========================================

export default mongoose.model(
  "User",
  userSchema
);
