
import express from "express";

import {
  getProfile,
  updateProfile,
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} from "../controller/profileController.js";

import {
  protect,
} from "../middleware/authMiddleware.js";

// ========================================
// CREATE PROFILE ROUTER
// ========================================

const router = express.Router();

// ========================================
// PROTECT ALL PROFILE ROUTES
// ========================================

router.use(protect);

// ========================================
// CUSTOMER PROFILE ROUTES
// ========================================

// GET CUSTOMER PROFILE

router.get(
  "/",
  getProfile
);

// UPDATE PERSONAL INFORMATION

router.patch(
  "/",
  updateProfile
);

// ========================================
// SAVED DELIVERY ADDRESS ROUTES
// ========================================

// GET ALL SAVED ADDRESSES

router.get(
  "/addresses",
  getAddresses
);

// ADD NEW DELIVERY ADDRESS

router.post(
  "/addresses",
  addAddress
);

// SET DEFAULT DELIVERY ADDRESS

router.patch(
  "/addresses/:id/default",
  setDefaultAddress
);

// UPDATE EXISTING DELIVERY ADDRESS

router.put(
  "/addresses/:id",
  updateAddress
);

// DELETE DELIVERY ADDRESS

router.delete(
  "/addresses/:id",
  deleteAddress
);

// ========================================
// EXPORT PROFILE ROUTER
// ========================================

export default router;
