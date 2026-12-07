import mongoose from "mongoose";
import Product from "../model/product.js";

// GET ALL ACTIVE PRODUCTS (for homepage)
export async function getProducts(req, res, next) {
  try {
    const products = await Product.find({ isActive: true })
      .sort({ createdAt: -1 });

    return res.json({ products });
  } catch (error) {
    next(error);
  }
}

// GET ALL PRODUCTS (for admin panel)
export async function getAdminProducts(req, res, next) {
  try {
    const products = await Product.find()
      .sort({ createdAt: -1 });

    return res.json({ products });
  } catch (error) {
    next(error);
  }
}

// ADD NEW PRODUCT
export async function createProduct(req, res, next) {
  try {
        const {
  name,
  description,
  team,
  teamType,
  category,
  price,
  stock,
  isFeatured,
} = req.body;


     if (!["club", "national"].includes(teamType)) {
  return res.status(400).json({
    message: "Please select Club or National team.",
  });
}

    if (!name || !team || price === undefined || stock === undefined) {
      return res.status(400).json({
        message: "Name, team, price and stock are required.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Please upload a product image.",
      });
    }

     const product = await Product.create({
  name,
  description,
  team,
  teamType,
  category,
  price: Number(price),
  stock: Number(stock),
  image: `/uploads/products/${req.file.filename}`,
  isFeatured: isFeatured === "true",
});

    return res.status(201).json({
      message: "Product created successfully.",
      product,
    });
  } catch (error) {
    next(error);
  }
}

// UPDATE PRODUCT
export async function updateProduct(req, res, next) {
  try {
    const updates = {};
         const allowedFields = [
  "name",
  "description",
  "team",
  "teamType",
  "category",
  "price",
  "stock",
  "isFeatured",
  "isActive",
];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.price !== undefined) {
      updates.price = Number(updates.price);
    }

    if (updates.stock !== undefined) {
      updates.stock = Number(updates.stock);
    }

    if (updates.isFeatured !== undefined) {
      updates.isFeatured = updates.isFeatured === "true";
    }

    if (updates.isActive !== undefined) {
      updates.isActive = updates.isActive === "true";
    }

    if (req.file) {
      updates.image = `/uploads/products/${req.file.filename}`;
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    return res.json({
      message: "Product updated successfully.",
      product,
    });
  } catch (error) {
    next(error);
  }
}

// DELETE PRODUCT
export async function deleteProduct(req, res, next) {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    return res.json({
      message: "Product deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
}




export async function getProductById(req, res, next) {
  try {

    const { id } = req.params;

    // Validate MongoDB product ID
    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    // Find an active product
    const product = await Product.findOne({
      _id: id,
      isActive: true,
    });

    // Product not found
    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    // Return product details
    return res.status(200).json({
      product,
    });

  } catch (error) {
    next(error);
  }
}

