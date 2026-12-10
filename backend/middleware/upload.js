
import multer from "multer";
import path from "node:path";
import { mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

// ========================================
// UPLOAD DIRECTORY
// ========================================

const currentFile = fileURLToPath(import.meta.url);
const currentDir = path.dirname(currentFile);

const uploadDirectory = path.resolve(
  currentDir,
  "../uploads/products"
);

// Create directory if it does not exist.

mkdirSync(uploadDirectory, {
  recursive: true,
});

// ========================================
// ALLOWED IMAGE FORMATS
// ========================================

const allowedFormats = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
};

// ========================================
// STORAGE CONFIGURATION
// ========================================

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadDirectory);
  },

  filename: (_req, file, callback) => {
    const extension =
      path.extname(file.originalname).toLowerCase();

    callback(
      null,
      `${randomUUID()}${extension}`
    );
  },
});

// ========================================
// FILE VALIDATION
// ========================================

const fileFilter = (_req, file, callback) => {
  const extension =
    path.extname(file.originalname).toLowerCase();

  const validExtensions =
    allowedFormats[file.mimetype];

  if (
    !Array.isArray(validExtensions) ||
    !validExtensions.includes(extension)
  ) {
    return callback(
      new Error(
        "Only JPG, PNG and WEBP images are allowed."
      )
    );
  }

  return callback(null, true);
};

// ========================================
// UPLOAD SECURITY LIMITS
// ========================================

const upload = multer({
  storage,

  fileFilter,

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 30,
    fieldSize: 16 * 1024,
    parts: 31,
  },
});

// ========================================
// EXPORT UPLOAD MIDDLEWARE
// ========================================

export default upload;
