import React, {
  useState,
  useRef,
  useEffect,
} from "react";

import { useAuth } from "../Context/AuthContext.jsx";
import { getToken } from "../auth/session.js";
import { apiRequest } from "../auth/api.js";

import "../style/AddJersey.css";

// ========================================
// ADD JERSEY COMPONENT
// ========================================

export default function AddJersey({
  onCreated,
  onCancel,
}) {
  const {
    isAuthenticated,
    isAdmin,
  } = useAuth();

  // ========================================
  // FORM STATES
  // ========================================

  const [form, setForm] = useState({
    name: "",
    team: "",
    teamType: "",
    category: "home",
    price: "",
    stock: "",
    description: "",
    isFeatured: false,
  });

  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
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
  // IMAGE PREVIEW
  // ========================================

  useEffect(() => {
    if (!image) {
      setPreview("");
      return;
    }

    const previewUrl = URL.createObjectURL(image);

    setPreview(previewUrl);

    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [image]);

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
  // HANDLE IMAGE UPLOAD
  // ========================================

  function handleImage(e) {
    const file = e.target.files?.[0];

    setImage(null);
    setPreview("");
    setError("");

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError(
        "Only JPG, PNG and WEBP images are allowed."
      );

      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError(
        "Image must not exceed 5 MB."
      );

      e.target.value = "";
      return;
    }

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
  // CREATE NEW JERSEY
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

    // Validate product image

    if (!image) {
      setError(
        "Please upload a jersey image."
      );

      return;
    }

    // Lock submission

    submitting.current = true;
    setLoading(true);

    try {
      // Prepare product information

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

      formData.append("image", image);

      // Send authenticated product request
      // api.js automatically attaches JWT
      // Browser automatically sets multipart boundary

      const data = await apiRequest(
        "/products",
        {
          method: "POST",
          body: formData,
        }
      );

      // Ignore responses from old sessions

      if (
        !mounted.current ||
        getToken() !== token
      ) {
        return;
      }

      // Validate product creation response

      if (!data.product?._id) {
        throw new Error(
          "Unable to confirm jersey creation. Check your inventory before trying again."
        );
      }

      // Update parent AdminDashboard

      onCreated?.(data.product);

    } catch (err) {
      if (
        !mounted.current ||
        getToken() !== token
      ) {
        return;
      }

      if (err.status === 0) {
        setError(
          "Connection interrupted. The jersey may have been created. Check your inventory before trying again."
        );
      } else {
        setError(
          err.message ||
          "Failed to add jersey."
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
  // ADD JERSEY PAGE DESIGN
  // ========================================

  return (
    <section className="c7-add-jersey">

      {/* PAGE HEADER */}

      <div className="c7-add-header">
        <div>
          <span className="c7-add-eyebrow">
            CLUB 7 / VAULT INVENTORY
          </span>

          <h2>REGISTER NEW JERSEY</h2>

          <p>
            Add a new football jersey to your vault inventory.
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

      {/* PRODUCT FORM */}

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
              placeholder="Real Madrid Home Jersey"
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
              placeholder="Real Madrid"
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
                placeholder="1999"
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
                placeholder="25"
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
              placeholder="Enter jersey details..."
              rows={5}
              disabled={loading}
            />
          </label>

          {/* FEATURED JERSEY */}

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

        </div>

        {/* IMAGE UPLOAD COLUMN */}

        <div className="c7-add-image-column">

          <label className="c7-image-upload">

            PRODUCT IMAGE

            {preview ? (
              <img
                src={preview}
                alt="Jersey preview"
              />
            ) : (
              <div className="c7-image-placeholder">

                <span className="material-symbols-outlined">
                  cloud_upload
                </span>

                <strong>
                  UPLOAD JERSEY IMAGE
                </strong>

                <small>
                  JPG, PNG or WEBP · Maximum 5 MB
                </small>

              </div>
            )}

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImage}
              disabled={loading}
            />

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

          {/* SAVE JERSEY BUTTON */}

          <button
            type="submit"
            className="c7-save-jersey"
            disabled={loading}
          >
            {loading
              ? "SAVING JERSEY..."
              : "+ ADD JERSEY TO VAULT"}
          </button>

        </div>

      </form>

    </section>
  );
}