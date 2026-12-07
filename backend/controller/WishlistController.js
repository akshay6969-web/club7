
import mongoose from "mongoose";
import Wishlist from "../model/Wishlist.js";
import Product from "../model/product.js";

// GET CUSTOMER WISHLIST
export async function getWishlist(req, res, next) {
  try {
    const wishlist = await Wishlist.find({
      user: req.userId,
    })
      .populate({
        path: "product",
        match: { isActive: true },
      })
      .sort({ createdAt: -1 });

    // Exclude deleted or inactive products
    const products = wishlist
      .filter((item) => item.product !== null)
      .map((item) => item.product);

    return res.status(200).json({
      products,
      count: products.length,
    });
  } catch (error) {
    next(error);
  }
}

// ADD PRODUCT TO WISHLIST
export async function addToWishlist(req, res, next) {
  try {
    const { productId } = req.body;

    // Validate product ID
    if (!mongoose.isObjectIdOrHexString(productId)) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    // Check whether product exists and is active
    const product = await Product.findOne({
      _id: productId,
      isActive: true,
    });

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    // Check whether product is already saved
    const existingItem = await Wishlist.findOne({
      user: req.userId,
      product: productId,
    });

    if (existingItem) {
      return res.status(200).json({
        message: "Product is already in your wishlist.",
        product,
      });
    }

    // Save product to customer wishlist
    await Wishlist.create({
      user: req.userId,
      product: productId,
    });

    return res.status(201).json({
      message: "Product added to wishlist.",
      product,
    });
  } catch (error) {
    // Handle simultaneous duplicate requests
    if (error.code === 11000) {
      return res.status(200).json({
        message: "Product is already in your wishlist.",
      });
    }

    next(error);
  }
}

// REMOVE PRODUCT FROM WISHLIST
export async function removeFromWishlist(req, res, next) {
  try {
    const { productId } = req.params;

    if (!mongoose.isObjectIdOrHexString(productId)) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    await Wishlist.findOneAndDelete({
      user: req.userId,
      product: productId,
    });

    return res.status(200).json({
      message: "Product removed from wishlist.",
      productId,
    });
  } catch (error) {
    next(error);
  }
}

// CLEAR CUSTOMER WISHLIST
export async function clearWishlist(req, res, next) {
  try {
    await Wishlist.deleteMany({
      user: req.userId,
    });

    return res.status(200).json({
      message: "Wishlist cleared successfully.",
      products: [],
      count: 0,
    });
  } catch (error) {
    next(error);
  }
}
