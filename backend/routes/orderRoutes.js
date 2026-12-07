import express from "express";

import {
  createOrder,
  getMyOrders,
  getOrderById,
  getAdminOrders,
  updateOrderStatus,
} from "../controller/orderController.js";

import {
  protect,
  adminOnly,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// ========================================
// CUSTOMER ORDER ROUTES
// ========================================

// Create a new customer order

router.post(
  "/",
  protect,
  createOrder
);

// Get logged-in customer's orders

router.get(
  "/my-orders",
  protect,
  getMyOrders
);

// ========================================
// ADMIN ORDER ROUTES
// ========================================

// Get all customer orders

router.get(
  "/admin",
  protect,
  adminOnly,
  getAdminOrders
);

// Update order status and tracking information

router.patch(
  "/admin/:id/status",
  protect,
  adminOnly,
  updateOrderStatus
);

// ========================================
// SINGLE CUSTOMER ORDER
// ========================================

router.get(
  "/:id",
  protect,
  getOrderById
);

// ========================================
// EXPORT ROUTER
// ========================================

export default router;