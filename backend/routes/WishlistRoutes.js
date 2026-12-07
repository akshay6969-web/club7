
import express from "express";

import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  clearWishlist,
} from "../controller/WishlistController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// All wishlist routes require authentication
router.use(protect);

// Get customer's wishlist
router.get("/", getWishlist);

// Add product to wishlist
router.post("/", addToWishlist);

// Clear customer's wishlist
router.delete("/", clearWishlist);

// Remove a specific product from wishlist
router.delete("/:productId", removeFromWishlist);

export default router;
