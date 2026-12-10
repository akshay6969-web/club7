import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

import Product from "../model/product.js";
import Order from "../model/Order.js";
import User from "../model/User.js";

import { sendOrderEmail } from "../config/email.js";

// ========================================
// CONFIGURATION
// ========================================

const VALID_SIZES = ["S", "M", "L", "XL", "XXL"];

const VALID_ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

// ========================================
// ALLOWED ORDER STATUS TRANSITIONS
// ========================================

const STATUS_TRANSITIONS = {
  pending: ["confirmed", "cancelled"],

  confirmed: ["processing", "cancelled"],

  processing: ["shipped", "cancelled"],

  shipped: ["delivered"],

  delivered: [],

  cancelled: [],
};

// ========================================
// ORDER ERROR HELPER
// ========================================

function orderError(message, status = 400) {
  const error = new Error(message);

  error.status = status;

  return error;
}

// ========================================
// SEND ORDER NOTIFICATION
// ========================================

async function notifyOrderCustomer(
  order,
  event,
  email = null
) {
  try {
    let recipient = email;

    // Retrieve customer's account email
    // when notification is triggered by admin.

    if (!recipient) {
      const customer = await User.findById(
        order.user
      )
        .select("email isVerified")
        .lean();

      if (!customer || !customer.isVerified) {
        console.warn(
          "Order notification skipped: Customer unavailable."
        );

        return;
      }

      recipient = customer.email;
    }

    if (!recipient) {
      console.warn(
        "Order notification skipped: Missing email."
      );

      return;
    }

    const result = await sendOrderEmail(
      recipient,
      order,
      event
    );

    if (!result.success) {
      console.warn(
        `Order notification failed [${event}]:`,
        order.orderNumber
      );
    }

  } catch (error) {
    console.error(
      `Order notification error [${event}]:`,
      error.message
    );
  }
}

// ========================================
// CREATE CUSTOMER ORDER
// ========================================

export async function createOrder(req, res, next) {
  let session;

  try {
    const {
      items,
      shippingAddress,
      paymentMethod = "cod",
    } = req.body;

    // ========================================
    // VALIDATE CART
    // ========================================

    if (!Array.isArray(items) || items.length === 0) {
      throw orderError("Your cart is empty.");
    }

    if (items.length > 100) {
      throw orderError(
        "Too many items in your order."
      );
    }

    // ========================================
    // VALIDATE PAYMENT METHOD
    // ========================================

    if (paymentMethod !== "cod") {
      throw orderError(
        "Only Cash on Delivery is currently available."
      );
    }

    // ========================================
    // VALIDATE SHIPPING ADDRESS
    // ========================================

    if (
      !shippingAddress ||
      typeof shippingAddress !== "object"
    ) {
      throw orderError(
        "Shipping address is required."
      );
    }

    const requiredFields = [
      "name",
      "email",
      "phone",
      "address",
      "city",
      "state",
      "pincode",
    ];

    for (const field of requiredFields) {
      if (
        typeof shippingAddress[field] !== "string" ||
        !shippingAddress[field].trim()
      ) {
        throw orderError(`${field} is required.`);
      }
    }

    // ========================================
    // NORMALIZE SHIPPING ADDRESS
    // ========================================

    const delivery = {};

    for (const field of requiredFields) {
      delivery[field] =
        shippingAddress[field].trim();
    }

    delivery.email =
      delivery.email.toLowerCase();

    delivery.landmark =
      typeof shippingAddress.landmark === "string"
        ? shippingAddress.landmark.trim()
        : "";

    delivery.country = "India";

    // ========================================
    // VALIDATE CUSTOMER INFORMATION
    // ========================================

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        delivery.email
      )
    ) {
      throw orderError(
        "Enter a valid email address."
      );
    }

    if (!/^[6-9][0-9]{9}$/.test(delivery.phone)) {
      throw orderError(
        "Enter a valid 10-digit mobile number."
      );
    }

    if (!/^[1-9][0-9]{5}$/.test(delivery.pincode)) {
      throw orderError(
        "Enter a valid 6-digit PIN code."
      );
    }

    // ========================================
    // COMBINE DUPLICATE CART ITEMS
    // ========================================

    const groupedItems = new Map();

    for (const item of items) {
      if (
        !item ||
        typeof item.productId !== "string" ||
        !mongoose.isValidObjectId(item.productId)
      ) {
        throw orderError("Invalid product ID.");
      }

      if (!VALID_SIZES.includes(item.size)) {
        throw orderError("Invalid jersey size.");
      }

      if (
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 1000
      ) {
        throw orderError(
          "Invalid product quantity."
        );
      }

      const productId =
        item.productId.toLowerCase();

      const key = `${productId}-${item.size}`;

      const existing = groupedItems.get(key);

      groupedItems.set(key, {
        productId,

        size: item.size,

        quantity:
          (existing?.quantity || 0) +
          item.quantity,
      });
    }

    // ========================================
    // CALCULATE PRODUCT QUANTITIES
    // ========================================

    const productQuantities = new Map();

    for (const item of groupedItems.values()) {
      productQuantities.set(
        item.productId,

        (productQuantities.get(item.productId) || 0) +
          item.quantity
      );
    }

    // ========================================
    // GENERATE ORDER NUMBER
    // ========================================

    const orderNumber =
      `C7-${randomUUID().toUpperCase()}`;

    session = await mongoose.startSession();

    let createdOrder;

    // ========================================
    // MONGODB ORDER TRANSACTION
    // ========================================

    await session.withTransaction(async () => {
      const productMap = new Map();

      const orderItems = [];

      let subtotalPaise = 0;

      // ========================================
      // VALIDATE AND DEDUCT STOCK
      // ========================================

      for (
        const [productId, quantity]
        of productQuantities
      ) {
        const product =
          await Product.findOneAndUpdate(
            {
              _id: productId,

              isActive: true,

              stock: {
                $gte: quantity,
              },
            },

            {
              $inc: {
                stock: -quantity,
              },
            },

            {
              new: true,

              session,
            }
          );

        if (!product) {
          throw orderError(
            "A jersey is unavailable or has insufficient stock.",
            409
          );
        }

        if (
          !Number.isFinite(product.price) ||
          product.price < 0
        ) {
          throw orderError(
            "Invalid product price.",
            409
          );
        }

        productMap.set(productId, product);
      }

      // ========================================
      // CALCULATE ACTUAL PRODUCT PRICES
      // ========================================

      for (const item of groupedItems.values()) {
        const product = productMap.get(
          item.productId
        );

        const pricePaise = Math.round(
          product.price * 100
        );

        subtotalPaise +=
          pricePaise * item.quantity;

        orderItems.push({
          productId: product._id,

          name: product.name,

          team: product.team,

          image: product.image,

          size: item.size,

          quantity: item.quantity,

          price: pricePaise / 100,
        });
      }

      // ========================================
      // SHIPPING AND TOTAL AMOUNT
      // ========================================

      const shippingPaise =
        subtotalPaise > 799900
          ? 0
          : 9900;

      const subtotal =
        subtotalPaise / 100;

      const shippingCharge =
        shippingPaise / 100;

      const totalAmount =
        (subtotalPaise + shippingPaise) / 100;

      // ========================================
      // SAVE ORDER
      // ========================================

      const orders = await Order.create(
        [
          {
            orderNumber,

            user: req.userId,

            items: orderItems,

            shippingAddress: delivery,

            subtotal,

            shippingCharge,

            totalAmount,

            paymentMethod: "cod",

            paymentStatus: "pending",

            orderStatus: "pending",
          },
        ],

        { session }
      );

      createdOrder = orders[0];
    });

    // ========================================
    // RETURN SUCCESSFUL ORDER
    // ========================================

    res.status(201).json({
      message: "Order placed successfully.",

      order: createdOrder,
    });

    // Email only after transaction commits.

    void notifyOrderCustomer(
      createdOrder,
      "placed",
      req.user?.email
    );

    return;

  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({
        message: error.message,
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    next(error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
}

// ========================================
// GET CUSTOMER ORDERS
// ========================================

export async function getMyOrders(req, res, next) {
  try {
    const orders = await Order.find({
      user: req.userId,
    }).sort({
      createdAt: -1,
    });

    return res.json({ orders });

  } catch (error) {
    next(error);
  }
}

// ========================================
// GET SINGLE CUSTOMER ORDER
// ========================================

export async function getOrderById(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid order ID.",
      });
    }

    const order = await Order.findOne({
      _id: req.params.id,

      user: req.userId,
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    return res.json({ order });

  } catch (error) {
    next(error);
  }
}

// ========================================
// GET ALL ORDERS FOR ADMIN
// ========================================

export async function getAdminOrders(req, res, next) {
  try {
    const orders = await Order.find()

      .populate(
        "user",
        "name email membership"
      )

      .sort({
        createdAt: -1,
      });

    return res.json({ orders });

  } catch (error) {
    next(error);
  }
}

// ========================================
// RESTORE INVENTORY FOR CANCELLED ORDERS
// ========================================

async function restoreCancelledOrderStock(
  order,
  session
) {
  const productQuantities = new Map();

  const missingProducts = [];

  // Combine quantities across jersey sizes.

  for (const item of order.items) {
    const productId = String(item.productId);

    productQuantities.set(
      productId,

      (productQuantities.get(productId) || 0) +
        item.quantity
    );
  }

  // Restore inventory inside the transaction.

  for (
    const [productId, quantity]
    of productQuantities
  ) {
    const result = await Product.updateOne(
      {
        _id: productId,
      },

      {
        $inc: {
          stock: quantity,
        },
      },

      {
        session,
      }
    );

    // A deleted product cannot have stock restored.
    // Its historical order information is retained.

    if (result.matchedCount === 0) {
      missingProducts.push(productId);
    }
  }

  return missingProducts;
}

// ========================================
// ADMIN UPDATE ORDER STATUS
// ========================================

export async function updateOrderStatus(
  req,
  res,
  next
) {
  let session;

  try {
    // ========================================
    // VALIDATE ORDER ID
    // ========================================

    if (!mongoose.isValidObjectId(req.params.id)) {
      throw orderError(
        "Invalid order ID."
      );
    }

    const {
      orderStatus,
      trackingNumber,
    } = req.body || {};

    // ========================================
    // VALIDATE REQUESTED STATUS
    // ========================================

    if (!VALID_ORDER_STATUSES.includes(orderStatus)) {
      throw orderError(
        "Invalid order status."
      );
    }

    let normalizedTrackingNumber;

    // ========================================
    // VALIDATE TRACKING NUMBER
    // ========================================

    if (trackingNumber !== undefined) {
      if (
        typeof trackingNumber !== "string" ||
        trackingNumber.trim().length > 120
      ) {
        throw orderError(
          "Invalid tracking number."
        );
      }

      normalizedTrackingNumber =
        trackingNumber.trim();
    }

    session = await mongoose.startSession();

    let updatedOrder;

    let statusChanged = false;

    let missingProducts = [];

    // ========================================
    // ORDER STATUS TRANSACTION
    // ========================================

    await session.withTransaction(async () => {
      // Reset per-attempt results because
      // MongoDB may retry the transaction.

      updatedOrder = null;

      statusChanged = false;

      missingProducts = [];

      const order = await Order.findById(
        req.params.id
      ).session(session);

      if (!order) {
        throw orderError(
          "Order not found.",
          404
        );
      }

      const previousStatus = order.orderStatus;

      statusChanged =
        previousStatus !== orderStatus;

      // ========================================
      // VALIDATE STATUS TRANSITION
      // ========================================

      if (statusChanged) {
        const allowedStatuses =
          STATUS_TRANSITIONS[previousStatus] || [];

        if (!allowedStatuses.includes(orderStatus)) {
          throw orderError(
            `Cannot change order status from ${previousStatus} to ${orderStatus}.`,
            409
          );
        }
      }

      // ========================================
      // TRACKING NUMBER UPDATE
      // ========================================

      if (
        normalizedTrackingNumber !== undefined &&
        normalizedTrackingNumber !== order.trackingNumber
      ) {
        if (
          !["processing", "shipped"].includes(
            orderStatus
          )
        ) {
          throw orderError(
            "Tracking information can only be updated for processing or shipped orders.",
            409
          );
        }

        order.trackingNumber =
          normalizedTrackingNumber;
      }

      // ========================================
      // CANCEL ORDER AND RESTORE STOCK
      // ========================================

      if (
        statusChanged &&
        orderStatus === "cancelled"
      ) {
        // Do not cancel a paid order without
        // a proper refund workflow.

        if (order.paymentStatus === "paid") {
          throw orderError(
            "Paid orders require payment resolution before cancellation.",
            409
          );
        }

        missingProducts =
          await restoreCancelledOrderStock(
            order,
            session
          );

        order.cancelledAt = new Date();
      }

      // ========================================
      // SET DELIVERY DATE
      // ========================================

      if (
        statusChanged &&
        orderStatus === "delivered"
      ) {
        order.deliveredAt = new Date();

        // Payment status remains unchanged.
        // Delivery alone does not prove payment
        // was collected.
      }

      // ========================================
      // SAVE UPDATED ORDER
      // ========================================

      if (statusChanged) {
        order.orderStatus = orderStatus;
      }

      if (order.isModified()) {
        await order.save({ session });
      }

      updatedOrder = order;
    });

    // ========================================
    // LOG MISSING INVENTORY REFERENCES
    // ========================================

    if (missingProducts.length > 0) {
      console.warn(
        "Cancelled order contains deleted products:",
        updatedOrder.orderNumber,
        missingProducts
      );
    }

    // ========================================
    // RETURN SUCCESS RESPONSE
    // ========================================

    res.json({
      message: statusChanged
        ? "Order status updated successfully."
        : "Order information saved.",

      order: updatedOrder,

      ...(missingProducts.length > 0
        ? {
            warning:
              "Some deleted products could not have their stock restored.",
          }
        : {}),
    });

    // ========================================
    // AUTOMATIC CUSTOMER NOTIFICATION
    //
    // Email only after successful transaction.
    // No duplicate email for unchanged status.
    // ========================================

    if (statusChanged) {
      void notifyOrderCustomer(
        updatedOrder,
        orderStatus
      );
    }

    return;

  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({
        message: error.message,
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    next(error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
}


// ========================================
// ADMIN - CONFIRM CASH ON DELIVERY PAYMENT
// ========================================

export async function markCodPaymentPaid(
  req,
  res,
  next
) {
  try {
    const { id } = req.params;

    // Validate order ID

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid order ID.",
      });
    }

    // Atomically record COD payment.
    // Only delivered and unpaid COD orders are eligible.

    const order = await Order.findOneAndUpdate(
      {
        _id: id,
        paymentMethod: "cod",
        paymentStatus: "pending",
        orderStatus: "delivered",
      },
      {
        $set: {
          paymentStatus: "paid",
          paidAt: new Date(),
          paidBy: req.userId,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (order) {
      return res.status(200).json({
        message:
          "Cash on Delivery payment recorded successfully.",
        order,
      });
    }

    // Check why the order could not be updated

    const existingOrder = await Order.findById(id);

    if (!existingOrder) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    // Only COD orders are supported

    if (existingOrder.paymentMethod !== "cod") {
      return res.status(400).json({
        message:
          "This operation is only available for Cash on Delivery orders.",
      });
    }

    // Prevent payment confirmation before delivery

    if (existingOrder.orderStatus !== "delivered") {
      return res.status(409).json({
        message:
          "Payment can only be recorded after the order is delivered.",
      });
    }

    // Handle duplicate requests without recording twice

    if (existingOrder.paymentStatus === "paid") {
      return res.status(200).json({
        message:
          "Payment has already been recorded.",
        order: existingOrder,
      });
    }

    return res.status(409).json({
      message:
        "This order is not eligible for payment confirmation.",
    });

  } catch (error) {
    next(error);
  }
}