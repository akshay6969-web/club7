
import mongoose from "mongoose";

import User from "../model/User.js";

// ========================================
// PROFILE CONFIGURATION
// ========================================

const MAX_ADDRESSES = 5;

const PHONE_REGEX = /^[6-9][0-9]{9}$/;

const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

const ADDRESS_LABELS = [
  "Home",
  "Work",
  "Other",
];

// ========================================
// ERROR HELPER
// ========================================

function profileError(message, status = 400) {
  const error = new Error(message);

  error.status = status;

  return error;
}

// ========================================
// ERROR RESPONSE
// ========================================

function handleError(error, res, next) {
  if ([400, 401, 404, 409].includes(error.status)) {
    return res.status(error.status).json({
      message: error.message,
    });
  }

  if (error.name === "ValidationError") {
    return res.status(400).json({
      message: "Invalid profile information.",
    });
  }

  return next(error);
}

// ========================================
// SAFE CUSTOMER PROFILE
// ========================================

function safeProfile(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    membership: user.membership,
    role: user.role,
    isVerified: user.isVerified,
    addresses: user.addresses || [],
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

// ========================================
// VALIDATE REQUEST BODY
// ========================================

function validateBody(body, allowedFields) {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    throw profileError("Invalid request body.");
  }

  const keys = Object.keys(body);

  if (keys.length === 0) {
    throw profileError("No information provided.");
  }

  if (
    keys.some(
      (key) => !allowedFields.includes(key)
    )
  ) {
    throw profileError(
      "Request contains unsupported fields."
    );
  }
}

// ========================================
// VALIDATE TEXT
// ========================================

function validateText(
  value,
  label,
  min,
  max
) {
  if (typeof value !== "string") {
    throw profileError(
      `${label} must be text.`
    );
  }

  const text = value.trim();

  if (
    text.length < min ||
    text.length > max
  ) {
    throw profileError(
      `${label} must contain ${min} to ${max} characters.`
    );
  }

  return text;
}

// ========================================
// VALIDATE MOBILE NUMBER
// ========================================

function validatePhone(
  value,
  optional = false
) {
  if (typeof value !== "string") {
    throw profileError(
      "Phone number must be text."
    );
  }

  const phone = value.trim();

  if (optional && phone === "") {
    return "";
  }

  if (!PHONE_REGEX.test(phone)) {
    throw profileError(
      "Enter a valid 10-digit mobile number."
    );
  }

  return phone;
}

// ========================================
// VALIDATE ADDRESS ID
// ========================================

function validateAddressId(id) {
  if (
    !mongoose.isObjectIdOrHexString(id)
  ) {
    throw profileError(
      "Invalid address ID."
    );
  }
}

// ========================================
// VALIDATE DELIVERY ADDRESS
// ========================================

function validateAddress(body) {
  validateBody(body, [
    "label",
    "name",
    "phone",
    "address",
    "landmark",
    "city",
    "state",
    "pincode",
    "country",
    "isDefault",
  ]);

  const label = body.label ?? "Home";

  if (!ADDRESS_LABELS.includes(label)) {
    throw profileError(
      "Invalid address label."
    );
  }

  const name = validateText(
    body.name,
    "Full name",
    2,
    80
  );

  const phone = validatePhone(body.phone);

  const address = validateText(
    body.address,
    "Delivery address",
    5,
    300
  );

  const landmark = validateText(
    body.landmark ?? "",
    "Landmark",
    0,
    150
  );

  const city = validateText(
    body.city,
    "City",
    1,
    80
  );

  const state = validateText(
    body.state,
    "State",
    1,
    80
  );

  const pincode = validateText(
    body.pincode,
    "PIN code",
    6,
    6
  );

  if (!PINCODE_REGEX.test(pincode)) {
    throw profileError(
      "Enter a valid 6-digit PIN code."
    );
  }

  const country = body.country ?? "India";

  if (country !== "India") {
    throw profileError(
      "Delivery is currently available only in India."
    );
  }

  if (
    body.isDefault !== undefined &&
    typeof body.isDefault !== "boolean"
  ) {
    throw profileError(
      "Invalid default address value."
    );
  }

  return {
    label,
    name,
    phone,
    address,
    landmark,
    city,
    state,
    pincode,
    country,
    isDefault: body.isDefault === true,
  };
}

// ========================================
// AUTHENTICATED USER FILTER
// ========================================

function userFilter(req) {
  return {
    _id: req.userId,
    isVerified: true,
    sessionVersion:
      req.user.sessionVersion ?? 0,
  };
}

// ========================================
// LOAD CURRENT CUSTOMER
// ========================================

async function loadCustomer(
  req,
  session = null
) {
  const query = User.findOne(
    userFilter(req)
  ).select(
    "-password -resetTokenHash -resetTokenExpiresAt"
  );

  if (session) {
    query.session(session);
  }

  const user = await query;

  if (!user) {
    throw profileError(
      "Session expired. Please sign in again.",
      401
    );
  }

  return user;
}

// ========================================
// ADDRESS TRANSACTION HELPER
// ========================================

async function updateAddresses(
  req,
  callback
) {
  const session =
    await mongoose.startSession();

  let result;

  try {
    await session.withTransaction(
      async () => {
        const user = await loadCustomer(
          req,
          session
        );

        await callback(user);

        // Ensure a default address exists
        // whenever the list is not empty.

        if (
          user.addresses.length > 0 &&
          !user.addresses.some(
            (address) => address.isDefault
          )
        ) {
          user.addresses[0].isDefault = true;
        }

        // Validate the complete address array.

        user.markModified("addresses");

        await user.save({ session });

        result = safeProfile(user);
      }
    );

    return result;
  } finally {
    await session.endSession();
  }
}

// ========================================
// GET CUSTOMER PROFILE
// GET /api/profile
// ========================================

export async function getProfile(
  req,
  res,
  next
) {
  try {
    const user = await loadCustomer(req);

    return res.json({
      profile: safeProfile(user),
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// ========================================
// UPDATE PERSONAL INFORMATION
// PATCH /api/profile
// ========================================

export async function updateProfile(
  req,
  res,
  next
) {
  try {
    validateBody(req.body, [
      "name",
      "phone",
    ]);

    const updates = {};

    if (req.body.name !== undefined) {
      updates.name = validateText(
        req.body.name,
        "Full name",
        2,
        80
      );
    }

    if (req.body.phone !== undefined) {
      updates.phone = validatePhone(
        req.body.phone,
        true
      );
    }

    const user =
      await User.findOneAndUpdate(
        userFilter(req),
        {
          $set: updates,
        },
        {
          new: true,
          runValidators: true,
        }
      ).select(
        "-password -resetTokenHash -resetTokenExpiresAt"
      );

    if (!user) {
      throw profileError(
        "Session expired. Please sign in again.",
        401
      );
    }

    return res.json({
      message:
        "Profile updated successfully.",
      profile: safeProfile(user),
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// ========================================
// GET SAVED ADDRESSES
// GET /api/profile/addresses
// ========================================

export async function getAddresses(
  req,
  res,
  next
) {
  try {
    const user = await loadCustomer(req);

    return res.json({
      addresses: user.addresses || [],
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// ========================================
// ADD DELIVERY ADDRESS
// POST /api/profile/addresses
// ========================================

export async function addAddress(
  req,
  res,
  next
) {
  try {
    const data = validateAddress(req.body);

    const profile = await updateAddresses(
      req,
      (user) => {
        if (
          user.addresses.length >=
          MAX_ADDRESSES
        ) {
          throw profileError(
            "You can save a maximum of 5 addresses.",
            409
          );
        }

        const makeDefault =
          user.addresses.length === 0 ||
          data.isDefault;

        if (makeDefault) {
          user.addresses.forEach(
            (address) => {
              address.isDefault = false;
            }
          );
        }

        user.addresses.push({
          ...data,
          isDefault: makeDefault,
        });
      }
    );

    return res.status(201).json({
      message:
        "Delivery address added successfully.",
      addresses: profile.addresses,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// ========================================
// UPDATE DELIVERY ADDRESS
// PUT /api/profile/addresses/:id
// ========================================

export async function updateAddress(
  req,
  res,
  next
) {
  try {
    validateAddressId(req.params.id);

    const data = validateAddress(req.body);

    const profile = await updateAddresses(
      req,
      (user) => {
        const address =
          user.addresses.id(req.params.id);

        if (!address) {
          throw profileError(
            "Delivery address not found.",
            404
          );
        }

        const makeDefault =
          address.isDefault ||
          data.isDefault;

        if (makeDefault) {
          user.addresses.forEach(
            (item) => {
              item.isDefault = false;
            }
          );
        }

        address.set({
          ...data,
          isDefault: makeDefault,
        });
      }
    );

    return res.json({
      message:
        "Delivery address updated successfully.",
      addresses: profile.addresses,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// ========================================
// DELETE DELIVERY ADDRESS
// DELETE /api/profile/addresses/:id
// ========================================

export async function deleteAddress(
  req,
  res,
  next
) {
  try {
    validateAddressId(req.params.id);

    const profile = await updateAddresses(
      req,
      (user) => {
        const address =
          user.addresses.id(req.params.id);

        if (!address) {
          throw profileError(
            "Delivery address not found.",
            404
          );
        }

        user.addresses.pull(
          address._id
        );
      }
    );

    return res.json({
      message:
        "Delivery address deleted successfully.",
      addresses: profile.addresses,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// ========================================
// SET DEFAULT DELIVERY ADDRESS
// PATCH /api/profile/addresses/:id/default
// ========================================

export async function setDefaultAddress(
  req,
  res,
  next
) {
  try {
    validateAddressId(req.params.id);

    const profile = await updateAddresses(
      req,
      (user) => {
        const selectedAddress =
          user.addresses.id(req.params.id);

        if (!selectedAddress) {
          throw profileError(
            "Delivery address not found.",
            404
          );
        }

        user.addresses.forEach(
          (address) => {
            address.isDefault =
              address._id.equals(
                selectedAddress._id
              );
          }
        );
      }
    );

    return res.json({
      message:
        "Default delivery address updated.",
      addresses: profile.addresses,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}
