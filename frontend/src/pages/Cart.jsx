import React from "react";
import { Link, useNavigate } from "react-router-dom";

import { useCart } from "../Context/CartContext.jsx";

import "../style/Cart.css";

const API = "http://localhost:5000";

/* =========================================
   CART PAGE

   Global Header and Footer are rendered
   by CustomerLayout.jsx.
========================================= */

export default function Cart() {

  const navigate = useNavigate();

  const {
    cartItems,
    cartCount,
    cartTotal,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
  } = useCart();

  /* =========================================
     FORMAT PRICE
  ========================================= */

  const money = (value) =>
    `₹${Number(value).toLocaleString("en-IN")}`;

  return (

    <div className="c7-cart-page">

      <main className="c7-cart-main">

        {/* =========================================
            CONTINUE SHOPPING
        ========================================= */}

        <div className="c7-cart-navigation">

          <Link
            to="/home"
            className="c7-cart-back"
          >
            ← CONTINUE SHOPPING
          </Link>

        </div>

        {/* =========================================
            CART HEADING
        ========================================= */}

        <div className="c7-cart-heading">

          <span>
            CLUB 7 / YOUR COLLECTION
          </span>

          <h1>
            YOUR <em>VAULT.</em>
          </h1>

          <p>
            {cartCount}{" "}
            {cartCount === 1 ? "item" : "items"}{" "}
            in your shopping cart
          </p>

        </div>

        {/* =========================================
            EMPTY CART
        ========================================= */}

        {cartItems.length === 0 ? (

          <div className="c7-cart-empty">

            <span aria-hidden="true">
              🛒
            </span>

            <h2>
              YOUR CART IS EMPTY
            </h2>

            <p>
              Your next favourite jersey is waiting for you.
            </p>

            <Link
              to="/home"
              className="c7-cart-shop"
            >
              EXPLORE JERSEYS →
            </Link>

          </div>

        ) : (

          /* =========================================
             CART CONTENT
          ========================================= */

          <div className="c7-cart-layout">

            {/* =========================================
                CART ITEMS
            ========================================= */}

            <section className="c7-cart-items">

              <div className="c7-cart-table-heading">

                <span>
                  JERSEY / ARTIFACT
                </span>

                <span>
                  QUANTITY
                </span>

                <span>
                  TOTAL
                </span>

              </div>

              {cartItems.map((item) => {

                /* TOTAL QUANTITY ACROSS ALL SIZES */

                const totalQuantity = cartItems
                  .filter(
                    (p) => p.productId === item.productId
                  )
                  .reduce(
                    (sum, p) => sum + p.quantity,
                    0
                  );

                return (

                  <article
                    className="c7-cart-item"
                    key={`${item.productId}-${item.size}`}
                  >

                    {/* =========================================
                        PRODUCT INFORMATION
                    ========================================= */}

                    <div className="c7-cart-product">

                      <img
                        src={`${API}${item.image}`}
                        alt={item.name}
                      />

                      <div className="c7-cart-product-info">

                        <small>
                          {item.team}
                        </small>

                        <h3>
                          {item.name}
                        </h3>

                        <p>
                          Size: {item.size}
                        </p>

                        <strong>
                          {money(item.price)}
                        </strong>

                        {/* REMOVE PRODUCT */}

                        <button
                          type="button"
                          className="c7-cart-remove"
                          aria-label={`Remove ${item.name}, size ${item.size}`}
                          onClick={() =>
                            removeFromCart(
                              item.productId,
                              item.size
                            )
                          }
                        >
                          Remove
                        </button>

                      </div>

                    </div>

                    {/* =========================================
                        QUANTITY CONTROLS
                    ========================================= */}

                    <div className="c7-cart-quantity">

                      {/* DECREASE QUANTITY */}

                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.name}, size ${item.size}`}
                        disabled={item.quantity <= 1}
                        onClick={() =>
                          decreaseQuantity(
                            item.productId,
                            item.size
                          )
                        }
                      >
                        −
                      </button>

                      <span>
                        {item.quantity}
                      </span>

                      {/* INCREASE QUANTITY */}

                      <button
                        type="button"
                        aria-label={`Increase quantity of ${item.name}, size ${item.size}`}
                        disabled={
                          totalQuantity >= item.stock
                        }
                        onClick={() =>
                          increaseQuantity(
                            item.productId,
                            item.size
                          )
                        }
                      >
                        +
                      </button>

                    </div>

                    {/* =========================================
                        INDIVIDUAL ITEM TOTAL
                    ========================================= */}

                    <strong className="c7-cart-item-total">

                      {money(
                        item.price * item.quantity
                      )}

                    </strong>

                  </article>

                );

              })}

            </section>

            {/* =========================================
                ORDER SUMMARY
            ========================================= */}

            <aside className="c7-cart-summary">

              <span>
                YOUR PURCHASE
              </span>

              <h2>
                ORDER SUMMARY
              </h2>

              {/* SUBTOTAL */}

              <div className="c7-cart-summary-row">

                <span>
                  Subtotal
                </span>

                <strong>
                  {money(cartTotal)}
                </strong>

              </div>

              {/* SHIPPING */}

              <div className="c7-cart-summary-row">

                <span>
                  Shipping
                </span>

                <strong>

                  {cartTotal > 7999
                    ? "FREE"
                    : "Calculated at checkout"}

                </strong>

              </div>

              {/* TOTAL ITEMS */}

              <div className="c7-cart-summary-row">

                <span>
                  Total items
                </span>

                <strong>
                  {cartCount}
                </strong>

              </div>

              {/* GRAND SUBTOTAL */}

              <div className="c7-cart-grand-total">

                <span>
                  SUBTOTAL
                </span>

                <strong>
                  {money(cartTotal)}
                </strong>

              </div>

              {/* =========================================
                  PROCEED TO CHECKOUT
              ========================================= */}

              <button
                className="c7-cart-checkout"
                type="button"
                onClick={() =>
                  navigate("/checkout")
                }
              >
                PROCEED TO CHECKOUT →
              </button>

              <p className="c7-cart-secure">

                Continue to delivery and payment details.

              </p>

            </aside>

          </div>

        )}

      </main>

      {/* =========================================
          GLOBAL FOOTER

          Rendered by CustomerLayout.jsx.
      ========================================= */}

    </div>

  );

}