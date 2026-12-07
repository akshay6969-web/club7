import React from "react";

import { Outlet } from "react-router-dom";

import Header from "./Header.jsx";

import Footer from "./Footer.jsx";

import "../style/CustomerLayout.css";

// ========================================
// GLOBAL CUSTOMER WEBSITE LAYOUT
// ========================================

export default function CustomerLayout() {
  return (
    <div className="club7-customer-layout">

      {/* ========================================
          PERMANENT GLOBAL HEADER
      ======================================== */}

      <Header />

      {/* ========================================
          DYNAMIC CUSTOMER PAGE CONTENT
      ======================================== */}

      <div
        className="club7-customer-content"
        id="club7-customer-content"
      >

        <Outlet />

      </div>

      {/* ========================================
          PERMANENT GLOBAL FOOTER
      ======================================== */}

      <Footer />

    </div>
  );
}