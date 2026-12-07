
import express from "express";

import {
  getProducts,
  getAdminProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controller/ProductController.js";

import {
  protect,
  adminOnly,
} from "../middleware/authMiddleware.js";

import upload from "../middleware/upload.js";

const router = express.Router();

// PUBLIC ROUTES

// Get all active products
router.get("/", getProducts);

// ADMIN ROUTE

// Get all products for admin
router.get(
  "/admin",
  protect,
  adminOnly,
  getAdminProducts
);

// Get a single active product
router.get("/:id", getProductById);

// Create a new product
router.post(
  "/",
  protect,
  adminOnly,
  upload.single("image"),
  createProduct
);

// Update an existing product
router.put(
  "/:id",
  protect,
  adminOnly,
  upload.single("image"),
  updateProduct
);

// Delete a product
router.delete(
  "/:id",
  protect,
  adminOnly,
  deleteProduct
);

export default router;
