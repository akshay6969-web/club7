import React from "react";
import { Link } from "react-router-dom";
import "../style/AboutUs.css";

/* =========================================
   CLUB 7 COLLECTIONS
========================================= */

const collections = [
  {
    number: "01",
    title: "CLUB JERSEYS",
    description:
      "Represent your favourite football club with pride.",
    image:
      "https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=900&q=85",
    path: "/club-collection",
  },
  {
    number: "02",
    title: "NATIONAL TEAMS",
    description:
      "Celebrate the colours that unite an entire nation.",
    image:
      "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=900&q=85",
    path: "/national-collection",
  },
  {
    number: "03",
    title: "RETRO COLLECTION",
    description:
      "Rediscover the iconic eras of the beautiful game.",
    image:
      "https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=900&q=85",
    path: "/retro-collection",
  },
  {
    number: "04",
    title: "TRAINING & LIFESTYLE",
    description:
      "Take your football passion beyond the pitch.",
    image:
      "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=900&q=85",
    path: "/training-collection",
  },
];

/* =========================================
   CLUB 7 SERVICES
========================================= */

const services = [
  {
    icon: "◎",
    title: "FOOTBALL FOCUSED",
    description:
      "A dedicated store for football jerseys, retro kits and training apparel.",
  },
  {
    icon: "◇",
    title: "YOUR PERFECT FIT",
    description:
      "Explore available jersey sizes and choose the fit that suits you.",
  },
  {
    icon: "↗",
    title: "DELIVERY ACROSS INDIA",
    description:
      "Shop from anywhere in India with free shipping on orders above ₹7,999.",
  },
  {
    icon: "▣",
    title: "CASH ON DELIVERY",
    description:
      "Place your order online and pay when your order is delivered.",
  },
];

/* =========================================
   ABOUT US PAGE

   Global Header and Footer are rendered
   by CustomerLayout.jsx.
========================================= */

export default function AboutUs() {

  return (

    <div className="au-page">

      <main>

        {/* =========================================
            HERO SECTION
        ========================================= */}

        <section className="au-hero">

          <div className="au-hero-overlay" />

          <div className="au-hero-content">

            {/* BREADCRUMB */}

            <div className="au-breadcrumb">

              <Link to="/home">
                HOME
              </Link>

              <span>/</span>

              <span>ABOUT US</span>

            </div>

            <span className="au-eyebrow">
              WELCOME TO CLUB 7 STORE
            </span>

            <h1>
              BUILT FOR
              <br />
              THE LOVE OF
              <br />
              <em>FOOTBALL.</em>
            </h1>

            <p>
              Your destination for football jerseys,
              iconic retro kits and everyday
              football-inspired apparel.
            </p>

            <Link
              to="/about-us#au-introduction"
              className="au-gold-button"
            >
              GET TO KNOW US ↓
            </Link>

          </div>

          <span
            className="au-hero-seven"
            aria-hidden="true"
          >
            7
          </span>

        </section>

        {/* =========================================
            BUSINESS INTRODUCTION
        ========================================= */}

        <section
          className="au-introduction"
          id="au-introduction"
        >

          {/* INTRODUCTION IMAGE */}

          <div className="au-intro-image">

            <img
              src="https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1200&q=85"
              alt="Football on a pitch"
              loading="lazy"
            />

            <div className="au-image-caption">

              <span>CLUB 7 STORE</span>

              <strong>
                YOUR GAME. YOUR COLOURS.
              </strong>

            </div>

          </div>

          {/* INTRODUCTION CONTENT */}

          <div className="au-intro-content">

            <span className="au-eyebrow">
              WHO WE ARE
            </span>

            <h2>
              ONE STORE.
              <br />
              <em>ONE BEAUTIFUL GAME.</em>
            </h2>

            <p>
              Club 7 is a football-focused online
              store created for people who love
              the beautiful game.
            </p>

            <p>
              We bring together club jerseys,
              national team kits, retro collections
              and training apparel in one dedicated
              shopping destination.
            </p>

            <p>
              Our aim is to make discovering and
              purchasing your favourite football
              jerseys a simple and enjoyable
              experience.
            </p>

            <Link
              to="/story"
              className="au-text-link"
            >
              DISCOVER OUR STORY ↗
            </Link>

          </div>

        </section>

        {/* =========================================
            MISSION SECTION
        ========================================= */}

        <section className="au-mission">

          <span className="au-eyebrow">
            OUR MISSION
          </span>

          <h2>
            BRINGING FOOTBALL
            <br />
            <em>CLOSER TO YOU.</em>
          </h2>

          <p>
            To create a destination where football
            fans can discover their favourite colours,
            celebrate iconic moments and express
            their passion through every jersey.
          </p>

        </section>

        {/* =========================================
            COLLECTIONS SECTION
        ========================================= */}

        <section className="au-collections">

          <div className="au-section-heading">

            <div>

              <span className="au-eyebrow">
                EXPLORE OUR RANGE
              </span>

              <h2>
                WHAT WE <em>OFFER.</em>
              </h2>

            </div>

            <Link
              to="/collections"
              className="au-text-link"
            >
              VIEW ALL COLLECTIONS ↗
            </Link>

          </div>

          {/* COLLECTION CARDS */}

          <div className="au-collection-grid">

            {collections.map((collection) => (

              <Link
                key={collection.number}
                to={collection.path}
                className="au-collection-card"
              >

                <img
                  src={collection.image}
                  alt={collection.title}
                  loading="lazy"
                />

                <div className="au-collection-overlay" />

                <div className="au-collection-content">

                  <span>
                    COLLECTION / {collection.number}
                  </span>

                  <h3>
                    {collection.title}
                  </h3>

                  <p>
                    {collection.description}
                  </p>

                  <strong>
                    EXPLORE COLLECTION ↗
                  </strong>

                </div>

              </Link>

            ))}

          </div>

        </section>

        {/* =========================================
            CUSTOMER EXPERIENCE
        ========================================= */}

        <section className="au-services">

          <div className="au-services-heading">

            <span className="au-eyebrow">
              THE CLUB 7 EXPERIENCE
            </span>

            <h2>
              MORE THAN
              <em> A FOOTBALL STORE.</em>
            </h2>

            <p>
              Designed around the needs of
              football fans.
            </p>

          </div>

          {/* SERVICE CARDS */}

          <div className="au-services-grid">

            {services.map((service) => (

              <article
                className="au-service-card"
                key={service.title}
              >

                <span
                  className="au-service-icon"
                  aria-hidden="true"
                >
                  {service.icon}
                </span>

                <h3>
                  {service.title}
                </h3>

                <p>
                  {service.description}
                </p>

              </article>

            ))}

          </div>

        </section>

        {/* =========================================
            SHOPPING INFORMATION
        ========================================= */}

        <section className="au-shopping">

          <div className="au-shopping-content">

            <span className="au-eyebrow">
              YOUR SHOPPING JOURNEY
            </span>

            <h2>
              FROM THE STORE
              <br />
              <em>TO YOUR DOOR.</em>
            </h2>

            <p>
              Discover your favourite jersey and
              complete your order in a few simple
              steps.
            </p>

            <Link
              to="/collections"
              className="au-gold-button"
            >
              START SHOPPING ↗
            </Link>

          </div>

          {/* SHOPPING STEPS */}

          <div className="au-shopping-steps">

            {/* STEP 01 */}

            <article className="au-shopping-step">

              <span>01</span>

              <div>

                <h3>EXPLORE</h3>

                <p>
                  Browse our football collections
                  and find your favourite jersey.
                </p>

              </div>

            </article>

            {/* STEP 02 */}

            <article className="au-shopping-step">

              <span>02</span>

              <div>

                <h3>SELECT YOUR SIZE</h3>

                <p>
                  Choose your preferred size and
                  add the jersey to your cart.
                </p>

              </div>

            </article>

            {/* STEP 03 */}

            <article className="au-shopping-step">

              <span>03</span>

              <div>

                <h3>PLACE YOUR ORDER</h3>

                <p>
                  Enter your delivery details and
                  complete your checkout.
                </p>

              </div>

            </article>

            {/* STEP 04 */}

            <article className="au-shopping-step">

              <span>04</span>

              <div>

                <h3>WEAR YOUR PASSION</h3>

                <p>
                  Receive your jersey and represent
                  the game you love.
                </p>

              </div>

            </article>

          </div>

        </section>

        {/* =========================================
            FREQUENTLY ASKED QUESTIONS
        ========================================= */}

        <section className="au-faq">

          <div className="au-section-heading">

            <div>

              <span className="au-eyebrow">
                GOOD TO KNOW
              </span>

              <h2>
                FREQUENTLY ASKED
                <em> QUESTIONS.</em>
              </h2>

            </div>

          </div>

          <div className="au-faq-list">

            {/* QUESTION 01 */}

            <details className="au-faq-item">

              <summary>
                What products does Club 7 offer?
              </summary>

              <p>
                We offer club jerseys, national team
                jerseys, retro football kits and
                training and lifestyle apparel.
              </p>

            </details>

            {/* QUESTION 02 */}

            <details className="au-faq-item">

              <summary>
                Where does Club 7 deliver?
              </summary>

              <p>
                Our current checkout supports
                delivery addresses within India.
              </p>

            </details>

            {/* QUESTION 03 */}

            <details className="au-faq-item">

              <summary>
                What are the shipping charges?
              </summary>

              <p>
                Shipping is free for orders above
                ₹7,999. Orders of ₹7,999 or below
                have a shipping charge of ₹99.
              </p>

            </details>

            {/* QUESTION 04 */}

            <details className="au-faq-item">

              <summary>
                What payment methods are available?
              </summary>

              <p>
                Cash on Delivery is currently
                available. Online payment options
                are not yet available.
              </p>

            </details>

            {/* QUESTION 05 */}

            <details className="au-faq-item">

              <summary>
                How do I select my jersey size?
              </summary>

              <p>
                Select your preferred size from
                the options on the product card
                before adding the jersey to your cart.
              </p>

            </details>

            {/* QUESTION 06 */}

            <details className="au-faq-item">

              <summary>
                How do I place an order?
              </summary>

              <p>
                Add your favourite jerseys to the
                shopping cart, proceed to checkout,
                enter your delivery details and
                confirm your order.
              </p>

            </details>

          </div>

        </section>

        {/* =========================================
            FINAL CALL TO ACTION
        ========================================= */}

        <section className="au-join">

          <span className="au-eyebrow">
            WELCOME TO THE CLUB
          </span>

          <h2>
            FIND YOUR KIT.
            <br />
            <em>OWN YOUR GAME.</em>
          </h2>

          <p>
            Your football journey starts here.
          </p>

          <div className="au-join-buttons">

            <Link
              to="/collections"
              className="au-gold-button"
            >
              SHOP ALL JERSEYS ↗
            </Link>

            <Link
              to="/story"
              className="au-outline-button"
            >
              OUR STORY
            </Link>

          </div>

        </section>

      </main>

      {/* =========================================
          GLOBAL FOOTER

          Rendered by CustomerLayout.jsx.
      ========================================= */}

    </div>

  );

}