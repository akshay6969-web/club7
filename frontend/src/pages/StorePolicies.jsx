
import React from "react";
import { Link } from "react-router-dom";

import "../style/Policies.css";

// ========================================
// STORE CONTACT CONFIGURATION
// ========================================

const STORE = {
  name: "Club 7",

  email:
    import.meta.env.VITE_SUPPORT_EMAIL?.trim() || "",

  phone:
    import.meta.env.VITE_SUPPORT_PHONE?.trim() || "",

  address: "Business address to be confirmed",

  hours: "Support hours to be confirmed",

  grievanceOfficer: "To be appointed",

  grievanceContact: "To be confirmed",
};

// ========================================
// STORE POLICIES
// ========================================

const POLICIES = {

  // SHIPPING POLICY

  shipping: {

    title: "Shipping Policy",

    subtitle: "FROM OUR CLUB TO YOUR DOORSTEP.",

    sections: [
      {
        title: "Delivery Coverage",
        text: "Club 7 offers football jerseys for delivery within India, subject to delivery service availability.",
      },
      {
        title: "Order Processing",
        text: "Order processing and dispatch timelines will be confirmed before launch.",
      },
      {
        title: "Shipping Charges",
        text: "Standard shipping charges are ₹99. Free shipping is available on orders above ₹7,999.",
      },
      {
        title: "Order Tracking",
        text: "Customers can view their order status and available shipment tracking information through the My Orders section.",
      },
      {
        title: "Delivery Delays",
        text: "Delivery may be affected by holidays, logistics disruptions or other unexpected circumstances. Contact customer support for assistance.",
      },
    ],
  },

  // RETURNS AND REFUNDS

  returns: {

    title: "Returns & Refunds",

    subtitle: "YOUR SATISFACTION MATTERS.",

    sections: [
      {
        title: "Return Eligibility",
        text: "Our voluntary return conditions and return request period will be confirmed before launch. Applicable consumer rights remain unaffected.",
      },
      {
        title: "Damaged or Incorrect Products",
        text: "If you receive a damaged, defective or incorrect jersey, contact customer support with your order details and any available supporting photographs.",
      },
      {
        title: "Size Exchanges",
        text: "Size exchange availability, applicable conditions and shipping costs will be confirmed before launch.",
      },
      {
        title: "Refunds",
        text: "Refund procedures, payment methods and processing timelines will be confirmed before launch.",
      },
      {
        title: "Request Assistance",
        text: "Contact Club 7 customer support with your order number for assistance with returns, refunds or exchanges.",
      },
    ],
  },

  // CANCELLATION POLICY

  cancellation: {

    title: "Cancellation Policy",

    subtitle: "MANAGE YOUR ORDERS WITH CONFIDENCE.",

    sections: [
      {
        title: "Cancellation Requests",
        text: "Contact Club 7 customer support with your order number to request an order cancellation.",
      },
      {
        title: "Order Processing",
        text: "Cancellation availability depends on the current processing and shipment status of your order.",
      },
      {
        title: "Dispatched Orders",
        text: "For orders that have already been dispatched, contact customer support to discuss available options.",
      },
      {
        title: "Cancellation by Club 7",
        text: "Orders may be affected by product availability, incorrect product information or delivery limitations. Customers will be informed of relevant changes and available remedies.",
      },
    ],
  },

  // PRIVACY POLICY

  privacy: {

    title: "Privacy Policy",

    subtitle: "YOUR INFORMATION. YOUR PRIVACY.",

    sections: [
      {
        title: "Information We Collect",
        text: "Club 7 collects account information such as your name and email address, along with shipping details and order information needed to provide store services.",
      },
      {
        title: "Use of Information",
        text: "Information is used to manage accounts, verify email addresses, process orders, arrange deliveries and provide customer support.",
      },
      {
        title: "Account Security",
        text: "Passwords are stored in hashed form. Authentication and email verification help protect customer accounts.",
      },
      {
        title: "Information Sharing",
        text: "Relevant information may be shared with service providers where necessary to operate store services and fulfil orders. Provider details will be documented before launch.",
      },
      {
        title: "Browser Storage",
        text: "Club 7 uses browser storage to support account sessions and website functionality.",
      },
      {
        title: "Data Retention and Privacy Requests",
        text: "Data retention periods and procedures for privacy-related requests will be confirmed before launch.",
      },
    ],
  },

  // CONTACT US

  contact: {

    title: "Contact Us",

    subtitle: "WE ARE HERE FOR THE LOVE OF FOOTBALL.",

    sections: [
      {
        title: "Customer Support",
        text: "Contact the Club 7 team for assistance with jerseys, orders, deliveries, returns and account-related enquiries.",
      },
      {
        title: "Email",
        text: STORE.email,
      },
      {
        title: "Phone",
        text: STORE.phone,
      },
      {
        title: "Business Address",
        text: STORE.address,
      },
      {
        title: "Support Hours",
        text: STORE.hours,
      },
      {
        title: "Grievance Officer",
        text: STORE.grievanceOfficer,
      },
      {
        title: "Grievance Contact",
        text: STORE.grievanceContact,
      },
    ],
  },

};

// ========================================
// POLICY NAVIGATION LINKS
// ========================================

const POLICY_LINKS = [
  {
    key: "shipping",
    title: "Shipping Policy",
    path: "/shipping-policy",
  },
  {
    key: "returns",
    title: "Returns & Refunds",
    path: "/return-policy",
  },
  {
    key: "cancellation",
    title: "Cancellation Policy",
    path: "/cancellation-policy",
  },
  {
    key: "privacy",
    title: "Privacy Policy",
    path: "/privacy-policy",
  },
  {
    key: "contact",
    title: "Contact Us",
    path: "/contact-us",
  },
];

// ========================================
// MAIN STORE POLICIES PAGE
// ========================================

export default function StorePolicies({ policy }) {

  const content = POLICIES[policy];

  // INVALID POLICY

  if (!content) {

    return (
      <div className="sp-page">

        <div className="sp-container">

          <h1>PAGE NOT AVAILABLE</h1>

          <div className="sp-back">

            <Link to="/">
              RETURN TO CLUB 7
            </Link>

          </div>

        </div>

      </div>
    );

  }

  return (

    <div className="sp-page">

      <div className="sp-container">

        {/* PAGE HEADING */}

        <header className="sp-heading">

          <span className="sp-eyebrow">

            ● CLUB 7 CUSTOMER CARE

          </span>

          <h1>{content.title}</h1>

          <p>{content.subtitle}</p>

        </header>

        {/* MAIN POLICY LAYOUT */}

        <div className="sp-layout">

          {/* CUSTOMER CARE SIDEBAR */}

          <aside className="sp-sidebar">

            <h2>CUSTOMER CARE</h2>

            <nav aria-label="Store policies">

              {POLICY_LINKS.map((item) => (

                <Link
                  key={item.key}
                  to={item.path}
                  className={
                    policy === item.key
                      ? "sp-nav-link active"
                      : "sp-nav-link"
                  }
                  aria-current={
                    policy === item.key
                      ? "page"
                      : undefined
                  }
                >

                  <span>{item.title}</span>

                  <span aria-hidden="true">›</span>

                </Link>

              ))}

            </nav>

          </aside>

          {/* POLICY CONTENT */}

          <article className="sp-content">

            {/* DEVELOPMENT NOTICE */}

            <div className="sp-draft-notice">

              Development draft — store details and
              policies are awaiting final confirmation.

            </div>

            {content.sections.map((section, index) => (

              <section
                className="sp-section"
                key={section.title}
              >

                <h2>

                  <span className="sp-number">

                    {String(index + 1).padStart(2, "0")}

                  </span>

                  {section.title}

                </h2>

                {/* CLICKABLE SUPPORT EMAIL */}

                {policy === "contact" &&
                section.title === "Email" ? (

                  STORE.email ? (

                    <a
                      className="sp-contact-link"
                      href={`mailto:${STORE.email}?subject=Club%207%20Customer%20Support`}
                    >

                      {STORE.email}

                    </a>

                  ) : (

                    <p>
                      Support email to be confirmed.
                    </p>

                  )

                ) : policy === "contact" &&
                  section.title === "Phone" ? (

                  /* CLICKABLE PHONE NUMBER */

                  STORE.phone ? (

                    <a
                      className="sp-contact-link"
                      href={`tel:${STORE.phone.replace(/[^\d+]/g, "")}`}
                    >

                      {STORE.phone}

                    </a>

                  ) : (

                    <p>
                      Contact number to be confirmed.
                    </p>

                  )

                ) : (

                  /* NORMAL POLICY INFORMATION */

                  <p>{section.text}</p>

                )}

              </section>

            ))}

            {/* CUSTOMER SUPPORT PANEL */}

            {policy !== "contact" && (

              <div className="sp-support">

                <span>CLUB 7 SUPPORT</span>

                <h3>STILL HAVE QUESTIONS?</h3>

                <p>

                  We're here to help with your
                  matchday experience.

                </p>

                <Link to="/contact-us">

                  CONTACT US →

                </Link>

              </div>

            )}

          </article>

        </div>

        {/* RETURN TO WEBSITE */}

        <div className="sp-back">

          <Link to="/">

            ← RETURN TO CLUB 7

          </Link>

        </div>

      </div>

    </div>

  );

}
