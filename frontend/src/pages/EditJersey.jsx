import React, {
  useState,
  useRef,
  useEffect,
} from "react";

import { useAuth } from "../Context/AuthContext.jsx";
import { getToken } from "../auth/session.js";
import { apiRequest } from "../auth/api.js";

import "../style/AddJersey.css";

const API = "http://localhost:5000";

// ========================================
// EDIT JERSEY COMPONENT
// ========================================

export default function EditJersey({
  product,
  onUpdated,
  onCancel,
}) {

  const {
    isAuthenticated,
    isAdmin,
  } = useAuth();

  // ========================================
  // EXISTING PRODUCT DETAILS
  // ========================================

  const [form, setForm] = useState({
    name: product.name || "",
    team: product.team || "",
    teamType: product.teamType || "",
    category: product.category || "home",
    price: String(product.price ?? ""),
    stock: String(product.stock ?? ""),
    description: product.description || "",
    isFeatured: Boolean(product.isFeatured),
    isActive: Boolean(product.isActive),
  });

  // ========================================
  // COMPONENT STATES
  // ========================================

  const [image, setImage] = useState(null);

  const [preview, setPreview] = useState(
    `${API}${product.image}`
  );

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const submitting = useRef(false);

  const mounted = useRef(false);

  // ========================================
  // COMPONENT LIFECYCLE
  // ========================================

  useEffect(() => {

    mounted.current = true;

    return () => {
      mounted.current = false;
    };

  }, []);

  // ========================================
  // IMAGE PREVIEW MANAGEMENT
  // ========================================

  useEffect(() => {

    // Preserve existing image

    if (!image) {

      setPreview(`${API}${product.image}`);

      return;

    }

    // Preview newly selected image

    const previewUrl = URL.createObjectURL(image);

    setPreview(previewUrl);

    // Release temporary image URL

    return () => {

      URL.revokeObjectURL(previewUrl);

    };

  }, [image, product.image]);

  // ========================================
  // HANDLE FORM CHANGES
  // ========================================

  function handleChange(e) {

    const {
      name,
      value,
      type,
      checked,
    } = e.target;

    setForm((previous) => ({
      ...previous,

      [name]: type === "checkbox"
        ? checked
        : value,
    }));

    setError("");

  }

  // ========================================
  // HANDLE OPTIONAL IMAGE REPLACEMENT
  // ========================================

  function handleImage(e) {

    const file = e.target.files?.[0];

    setError("");

    setImage(null);

    setPreview(`${API}${product.image}`);

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    // Validate image format

    if (!allowedTypes.includes(file.type)) {

      setError(
        "Only JPG, PNG and WEBP images are allowed."
      );

      e.target.value = "";

      return;

    }

    // Validate image size

    if (file.size > 5 * 1024 * 1024) {

      setError(
        "Image must not exceed 5 MB."
      );

      e.target.value = "";

      return;

    }

    // Reject empty files

    if (file.size === 0) {

      setError(
        "The selected image is empty."
      );

      e.target.value = "";

      return;

    }

    setImage(file);

  }

  // ========================================
  // UPDATE EXISTING JERSEY
  // ========================================

  async function handleSubmit(e) {

    e.preventDefault();

    // Prevent duplicate submissions

    if (submitting.current) return;

    setError("");

    const token = getToken();

    // Validate administrator session

    if (
      !isAuthenticated ||
      !isAdmin ||
      !token
    ) {

      setError(
        "Administrator access is required. Please log in again."
      );

      return;

    }

    // Validate product ID

    if (!product?._id) {

      setError("Invalid product.");

      return;

    }

    // Validate jersey name

    if (!form.name.trim()) {

      setError(
        "Please enter the jersey name."
      );

      return;

    }

    // Validate team name

    if (!form.team.trim()) {

      setError(
        "Please enter the team or club name."
      );

      return;

    }

    // Validate team classification

    if (
      !["club", "national"].includes(
        form.teamType
      )
    ) {

      setError(
        "Please select Club or National Team."
      );

      return;

    }

    // Validate jersey category

    const allowedCategories = [
      "home",
      "away",
      "third",
      "retro",
      "training",
    ];

    if (
      !allowedCategories.includes(
        form.category
      )
    ) {

      setError(
        "Please select a valid jersey category."
      );

      return;

    }

    // Validate price

    const price = Number(form.price);

    if (
      form.price.trim() === "" ||
      !Number.isFinite(price) ||
      price < 0
    ) {

      setError(
        "Please enter a valid jersey price."
      );

      return;

    }

    // Validate stock quantity

    const stock = Number(form.stock);

    if (
      form.stock.trim() === "" ||
      !Number.isSafeInteger(stock) ||
      stock < 0
    ) {

      setError(
        "Stock must be a valid non-negative whole number."
      );

      return;

    }

    // Lock submission

    submitting.current = true;

    setLoading(true);

    try {

      // Prepare updated product information

      const productData = {
        ...form,

        name: form.name.trim(),

        team: form.team.trim(),

        description: form.description.trim(),

        price,

        stock,
      };

      // Prepare multipart FormData

      const formData = new FormData();

      Object.entries(productData).forEach(
        ([key, value]) => {

          formData.append(
            key,
            String(value)
          );

        }
      );

      // Upload new image only when selected
      // Otherwise preserve the existing image

      if (image) {

        formData.append("image", image);

      }

      // Send authenticated update request
      // api.js automatically attaches JWT
      // Browser automatically sets multipart boundary

      const data = await apiRequest(
        `/products/${encodeURIComponent(product._id)}`,
        {
          method: "PUT",
          body: formData,
        }
      );

      // Ignore responses from outdated sessions

      if (
        !mounted.current ||
        getToken() !== token
      ) {

        return;

      }

      // Validate updated product response

      if (
        !data.product?._id ||
        data.product._id !== product._id
      ) {

        throw new Error(
          "Unable to confirm jersey update. Check your inventory before trying again."
        );

      }

      // Update parent AdminDashboard

      onUpdated?.(data.product);

    } catch (err) {

      if (
        !mounted.current ||
        getToken() !== token
      ) {

        return;

      }

      if (err.status === 0) {

        setError(
          "Connection interrupted. Your changes may have been saved. Check your inventory before trying again."
        );

      } else {

        setError(
          err.message ||
          "Failed to update jersey."
        );

      }

    } finally {

      submitting.current = false;

      if (mounted.current) {

        setLoading(false);

      }

    }

  }

  // ========================================
  // EDIT JERSEY PAGE DESIGN
  // ========================================

  return (

    <section className="c7-add-jersey">

      {/* PAGE HEADER */}

      <div className="c7-add-header">

        <div>

          <span className="c7-add-eyebrow">

            CLUB 7 / ARTIFACT MODIFICATION

          </span>

          <h2>EDIT JERSEY DETAILS</h2>

          <p>

            Update your existing football jersey information.

          </p>

        </div>

        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
        >

          Back to Inventory

        </button>

      </div>

      {/* EDIT PRODUCT FORM */}

      <form
        className="c7-add-form"
        onSubmit={handleSubmit}
        aria-busy={loading}
      >

        <div className="c7-add-fields">

          {/* JERSEY NAME */}

          <label>

            JERSEY NAME

            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              disabled={loading}
              required
            />

          </label>

          {/* TEAM NAME */}

          <label>

            TEAM / CLUB

            <input
              type="text"
              name="team"
              value={form.team}
              onChange={handleChange}
              disabled={loading}
              required
            />

          </label>

          {/* TEAM TYPE */}

          <label>

            TEAM TYPE

            <select
              name="teamType"
              value={form.teamType}
              onChange={handleChange}
              disabled={loading}
              required
            >

              <option value="" disabled>

                Select Team Type

              </option>

              <option value="club">

                Club Jersey

              </option>

              <option value="national">

                National Team Jersey

              </option>

            </select>

          </label>

          {/* JERSEY CATEGORY */}

          <label>

            CATEGORY

            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              disabled={loading}
            >

              <option value="home">

                Home Kit

              </option>

              <option value="away">

                Away Kit

              </option>

              <option value="third">

                Third Kit

              </option>

              <option value="retro">

                Retro Kit

              </option>

              <option value="training">

                Training Kit

              </option>

            </select>

          </label>

          {/* PRICE AND STOCK */}

          <div className="c7-add-two">

            <label>

              PRICE (₹)

              <input
                type="number"
                name="price"
                min="0"
                step="0.01"
                value={form.price}
                onChange={handleChange}
                disabled={loading}
                required
              />

            </label>

            <label>

              STOCK QUANTITY

              <input
                type="number"
                name="stock"
                min="0"
                step="1"
                value={form.stock}
                onChange={handleChange}
                disabled={loading}
                required
              />

            </label>

          </div>

          {/* PRODUCT DESCRIPTION */}

          <label>

            DESCRIPTION

            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={5}
              disabled={loading}
            />

          </label>

          {/* FEATURED STATUS */}

          <label className="c7-feature-check">

            <input
              type="checkbox"
              name="isFeatured"
              checked={form.isFeatured}
              onChange={handleChange}
              disabled={loading}
            />

            Mark as Featured Jersey

          </label>

          {/* ACTIVE STATUS */}

          <label className="c7-feature-check">

            <input
              type="checkbox"
              name="isActive"
              checked={form.isActive}
              onChange={handleChange}
              disabled={loading}
            />

            Active Product — Visible to Customers

          </label>

        </div>

        {/* IMAGE UPLOAD COLUMN */}

        <div className="c7-add-image-column">

          <label className="c7-image-upload">

            PRODUCT IMAGE

            <img
              src={preview}
              alt={form.name}
            />

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImage}
              disabled={loading}
            />

            <small>

              Choose a new image only if you want to
              replace the existing one.

            </small>

          </label>

          {/* ERROR MESSAGE */}

          {error && (

            <div
              className="c7-add-error"
              role="alert"
            >

              {error}

            </div>

          )}

          {/* SAVE CHANGES BUTTON */}

          <button
            type="submit"
            className="c7-save-jersey"
            disabled={loading}
          >

            {loading
              ? "UPDATING JERSEY..."
              : "SAVE JERSEY CHANGES"}

          </button>

          {/* CANCEL BUTTON */}

          <button
            type="button"
            className="c7-inv-reset"
            onClick={onCancel}
            disabled={loading}
          >

            Cancel Changes

          </button>

        </div>

      </form>

    </section>

  );

}