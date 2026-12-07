
import React, { useState } from "react";
import "../style/Inventory.css";

const API = "http://localhost:5000";

function Icon({ name }) {
  return (
    <span className="material-symbols-outlined">
      {name}
    </span>
  );
}

export default function Inventory({
  products = [],
  loading = false,
  onAdd,
  onEdit,
  onDelete,
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");

  const totalStock = products.reduce(
    (total, product) => total + Number(product.stock || 0),
    0
  );

  const lowStock = products.filter(
    (product) => product.stock > 0 && product.stock <= 5
  ).length;

  const outOfStock = products.filter(
    (product) => product.stock === 0
  ).length;

  const inventoryValue = products.reduce(
    (total, product) =>
      total + Number(product.price) * Number(product.stock),
    0
  );

  function money(value) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);
  }

  const filteredProducts = products.filter((product) => {
    const keyword = search.toLowerCase().trim();

    const matchesSearch =
      product.name.toLowerCase().includes(keyword) ||
      product.team.toLowerCase().includes(keyword);

    const matchesCategory =
      category === "all" || product.category === category;

    const matchesStock =
      stockFilter === "all" ||
      (stockFilter === "available" && product.stock > 5) ||
      (stockFilter === "low" &&
        product.stock > 0 &&
        product.stock <= 5) ||
      (stockFilter === "out" && product.stock === 0);

    return matchesSearch && matchesCategory && matchesStock;
  });

  function getStockStatus(stock) {
    if (stock === 0) {
      return {
        label: "Out of Stock",
        className: "out",
      };
    }

    if (stock <= 5) {
      return {
        label: "Low Stock",
        className: "low",
      };
    }

    return {
      label: "Optimal",
      className: "optimal",
    };
  }

  return (
    <section className="c7-inventory">

      {/* Inventory header */}

      <div className="c7-inv-header">

        <div>
          <span className="c7-inv-eyebrow">
            CLUB 7 / ARCHIVE MANAGEMENT
          </span>

          <h2>VAULT INVENTORY CONTROL</h2>

          <p>
            Manage football jerseys, stock levels and pricing.
          </p>
        </div>

        <button
          className="c7-inv-add"
          onClick={onAdd}
          disabled={!onAdd}
        >
          <Icon name="add_circle" />
          ADD KIT
        </button>

      </div>

      {/* Inventory statistics */}

      <div className="c7-inv-stats">

        <div className="c7-inv-stat">
          <span>TOTAL JERSEYS</span>
          <Icon name="checkroom" />
          <strong>{products.length}</strong>
          <small>Registered products</small>
        </div>

        <div className="c7-inv-stat">
          <span>TOTAL VAULT STOCK</span>
          <Icon name="inventory_2" />
          <strong>{totalStock}</strong>
          <small>Units in inventory</small>
        </div>

        <div className="c7-inv-stat">
          <span>LOW STOCK ALERTS</span>
          <Icon name="warning" />
          <strong>{lowStock}</strong>
          <small>{outOfStock} products out of stock</small>
        </div>

        <div className="c7-inv-stat">
          <span>INVENTORY VALUE</span>
          <Icon name="payments" />
          <strong>{money(inventoryValue)}</strong>
          <small>Total stock at selling price</small>
        </div>

      </div>

      {/* Search and filters */}

      <div className="c7-inv-panel">

        <div className="c7-inv-toolbar">

          <div className="c7-inv-search">

            <Icon name="search" />

            <input
              type="text"
              placeholder="Search jersey or club..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="all">All Categories</option>
            <option value="home">Home Kit</option>
            <option value="away">Away Kit</option>
            <option value="third">Third Kit</option>
            <option value="retro">Retro Kit</option>
            <option value="training">Training Kit</option>
          </select>

          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
          >
            <option value="all">All Stock Levels</option>
            <option value="available">Optimal Stock</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>

          <button
            className="c7-inv-reset"
            onClick={() => {
              setSearch("");
              setCategory("all");
              setStockFilter("all");
            }}
          >
            <Icon name="filter_alt_off" />
            Reset
          </button>

        </div>

        {/* Product table */}

        <div className="c7-inv-table-wrapper">

          <table className="c7-inv-table">

            <thead>
              <tr>
                <th>JERSEY / ARTIFACT</th>
                <th>CATEGORY</th>
                <th>VAULT STOCK</th>
                <th>SELLING PRICE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (

                <tr>
                  <td colSpan="6" className="c7-inv-empty">
                    Loading inventory...
                  </td>
                </tr>

              ) : filteredProducts.length === 0 ? (

                <tr>
                  <td colSpan="6" className="c7-inv-empty">

                    <Icon name="inventory_2" />

                    <h3>No jerseys found</h3>

                    <p>
                      Add a new kit or change your search filters.
                    </p>

                  </td>
                </tr>

              ) : (

                filteredProducts.map((product) => {

                  const stockStatus = getStockStatus(product.stock);

                  return (

                    <tr key={product._id}>

                      <td>

                        <div className="c7-inv-product">

                          <img
                            src={`${API}${product.image}`}
                            alt={product.name}
                          />

                          <div>
                            <strong>{product.name}</strong>

                            <small>{product.team}</small>

                            {product.isFeatured && (
                              <span className="c7-inv-featured">
                                FEATURED
                              </span>
                            )}
                          </div>

                        </div>

                      </td>

                      <td>
                        <span className="c7-inv-category">
                          {product.category}
                        </span>
                      </td>

                      <td>

                        <div className="c7-inv-stock">

                          <strong>{product.stock} units</strong>

                          <span
                            className={`c7-inv-stock-label ${stockStatus.className}`}
                          >
                            {stockStatus.label}
                          </span>

                        </div>

                      </td>

                      <td>
                        <strong className="c7-inv-price">
                          {money(product.price)}
                        </strong>
                      </td>

                      <td>

                        <span
                          className={`c7-inv-status ${
                            product.isActive
                              ? "active"
                              : "inactive"
                          }`}
                        >
                          <Icon
                            name={
                              product.isActive
                                ? "check_circle"
                                : "cancel"
                            }
                          />

                          {product.isActive
                            ? "Active"
                            : "Inactive"}

                        </span>

                      </td>

                      <td>

                        <div className="c7-inv-actions">

                          <button
                            className="c7-inv-edit"
                            title="Edit jersey"
                            aria-label="Edit jersey"
                            disabled={!onEdit}
                            onClick={() => onEdit?.(product)}
                          >
                            <Icon name="edit" />
                          </button>

                          <button
                            className="c7-inv-delete"
                            title="Delete jersey"
                            aria-label="Delete jersey"
                            disabled={!onDelete}
                            onClick={() => onDelete?.(product)}
                          >
                            <Icon name="delete" />
                          </button>

                        </div>

                      </td>

                    </tr>

                  );

                })

              )}

            </tbody>

          </table>

        </div>

        {/* Table footer */}

        <div className="c7-inv-footer">

          <span>
            Displaying {filteredProducts.length} of{" "}
            {products.length} jerseys
          </span>

          <span>
            <Icon name="database" />
            MONGODB INVENTORY
          </span>

        </div>

      </div>

    </section>
  );
}
