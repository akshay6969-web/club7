import React from "react";

import { Link } from "react-router-dom";

import "../style/Footer.css";

// ========================================
// GLOBAL FOOTER SHOP LINKS
// ========================================

const SHOP_LINKS = [
  {
    name: "Shop All",
    path: "/collections",
  },
  {
    name: "Club Jerseys",
    path: "/club-collection",
  },
  {
    name: "National Teams",
    path: "/national-collection",
  },
  {
    name: "Training",
    path: "/training-collection",
  },
  {
    name: "Retro",
    path: "/retro-collection",
  },
];

// ========================================
// CUSTOMER CARE LINKS
// ========================================

const CUSTOMER_LINKS = [
  {
    name: "My Account",
    path: "/account",
  },
  {
    name: "My Orders",
    path: "/my-orders",
  },
  {
    name: "My Wishlist",
    path: "/wishlist",
  },
  {
    name: "Shopping Cart",
    path: "/cart",
  },
];

// ========================================
// CLUB INFORMATION LINKS
// ========================================

const CLUB_LINKS = [
  {
    name: "Our Story",
    path: "/story",
  },
  {
    name: "About Us",
    path: "/about-us",
  },
];

// ========================================
// REUSABLE FOOTER LINK COLUMN
// ========================================

function FooterColumn({
  title,
  links,
}) {
  return (
    <div className="club7-footer-column">

      <h3 className="club7-footer-column-title">
        {title}
      </h3>

      <ul className="club7-footer-links">

        {links.map((item) => (

          <li key={item.path}>

            <Link
              to={item.path}
              className="club7-footer-link"
            >

              {item.name}

            </Link>

          </li>

        ))}

      </ul>

    </div>
  );
}

// ========================================
// GLOBAL FOOTER COMPONENT
// ========================================

export default function Footer() {

  const currentYear = new Date().getFullYear();

  return (
    <footer className="club7-footer-wrapper">

      {/* ========================================
          MAIN FOOTER CONTAINER
      ======================================== */}

      <div className="club7-footer-container">

        {/* ========================================
            FOOTER COLUMNS
        ======================================== */}

        <div className="club7-footer-columns">

          {/* ========================================
              CLUB 7 BRAND INFORMATION
          ======================================== */}

          <div className="club7-footer-brand">

            {/* CLUB 7 LOGO */}

            <Link
              to="/home"
              className="club7-footer-logo"
              aria-label="Club 7 Store Home"
            >

              <span className="club7-footer-seven">
                7
              </span>

              <span className="club7-footer-brand-name">

                CLUB 7

                <small>STORE</small>

              </span>

            </Link>

            {/* BRAND DESCRIPTION */}

            <p className="club7-footer-description">

              For the love of the beautiful game.
              Premium football jerseys for passionate
              fans who live and breathe football.

            </p>

            {/* BRAND TAGLINE */}

            <span className="club7-footer-tagline">

              MORE THAN A JERSEY.

            </span>

          </div>

          {/* ========================================
              EXPLORE THE STORE
          ======================================== */}

          <FooterColumn
            title="EXPLORE THE STORE"
            links={SHOP_LINKS}
          />

          {/* ========================================
              CUSTOMER CARE
          ======================================== */}

          <FooterColumn
            title="CUSTOMER CARE"
            links={CUSTOMER_LINKS}
          />

          {/* ========================================
              THE CLUB
          ======================================== */}

          <FooterColumn
            title="THE CLUB"
            links={CLUB_LINKS}
          />

        </div>

        {/* ========================================
            LARGE CLUB 7 WATERMARK
        ======================================== */}

        <div
          className="club7-footer-watermark"
          aria-hidden="true"
        >

          CLUB 7

        </div>

        {/* ========================================
            FOOTER BOTTOM SECTION
        ======================================== */}

        <div className="club7-footer-bottom">

          {/* COPYRIGHT */}

          <p className="club7-footer-copyright">

            © {currentYear} Club 7.
            All rights reserved.

          </p>

          {/* FOOTER SIGNATURE */}

          <p className="club7-footer-signature">

            FOR THE LOVE OF FOOTBALL.

          </p>

        </div>

      </div>

    </footer>
  );
}