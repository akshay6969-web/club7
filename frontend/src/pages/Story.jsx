import React from "react";
import { Link } from "react-router-dom";
import "../style/Story.css";

/* =========================================
   CLUB 7 CORE VALUES
========================================= */

const values = [
  {
    number: "01",
    title: "PASSION FIRST.",
    description:
      "Football is more than a sport. It is an emotion that connects generations, communities and cultures.",
  },
  {
    number: "02",
    title: "HONOUR THE GAME.",
    description:
      "From legendary retro kits to modern matchday colours, every jersey carries a story worth celebrating.",
  },
  {
    number: "03",
    title: "WEAR YOUR IDENTITY.",
    description:
      "Your jersey represents your club, your memories and the moments that made you fall in love with football.",
  },
];

/* =========================================
   STORY PAGE

   Global Header and Footer are rendered
   by CustomerLayout.jsx.
========================================= */

export default function Story() {

  return (

    <div className="st-page">

      <main>

        {/* =========================================
            HERO SECTION
        ========================================= */}

        <section className="st-hero">

          <div className="st-hero-overlay" />

          <div className="st-hero-content">

            {/* BREADCRUMB */}

            <div className="st-breadcrumb">

              <Link to="/home">

                HOME

              </Link>

              <span>/</span>

              <span>OUR STORY</span>

            </div>

            <span className="st-eyebrow">

              THE STORY BEHIND THE SEVEN

            </span>

            <h1>

              MORE THAN

              <br />

              A GAME.

              <br />

              <em>MORE THAN A KIT.</em>

            </h1>

            <p>

              Built around the passion, history and
              culture of the beautiful game.
              This is Club 7.

            </p>

            <Link
              to="/story#st-origin"
              className="st-gold-button"
            >

              DISCOVER OUR STORY ↓

            </Link>

          </div>

          <span
            className="st-hero-seven"
            aria-hidden="true"
          >

            7

          </span>

        </section>

        {/* =========================================
            BRAND INTRODUCTION
        ========================================= */}

        <section
          className="st-origin"
          id="st-origin"
        >

          {/* ORIGIN IMAGE */}

          <div className="st-origin-image">

            <img
              src="https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=1200&q=85"
              alt="Football stadium"
              loading="lazy"
            />

            <div className="st-image-caption">

              <span>

                01 / THE ORIGIN

              </span>

              <strong>

                FOR THE LOVE OF FOOTBALL.

              </strong>

            </div>

          </div>

          {/* ORIGIN CONTENT */}

          <div className="st-origin-content">

            <span className="st-eyebrow">

              THIS IS CLUB 7

            </span>

            <h2>

              NOT JUST A KIT.

              <br />

              <em>A CONNECTION.</em>

            </h2>

            <p>

              To your club. To your heroes.
              To the strangers celebrating beside you.
              Football brings us together, and the
              right jersey says it all.

            </p>

            <p>

              Club 7 is built around a simple idea:
              football jerseys are more than fabric.
              They represent identity, loyalty,
              unforgettable moments and a passion
              that never fades.

            </p>

            <p>

              From classic retro designs to modern
              club and international kits, we celebrate
              the stories that make football special.

            </p>

            <Link
              to="/collections"
              className="st-text-link"
            >

              EXPLORE THE COLLECTION ↗

            </Link>

          </div>

        </section>

        {/* =========================================
            BRAND STATEMENT
        ========================================= */}

        <section className="st-statement">

          <span className="st-eyebrow">

            THE CLUB 7 PHILOSOPHY

          </span>

          <h2>

            THE MATCH MAY END.

            <br />

            <em>THE PASSION NEVER DOES.</em>

          </h2>

          <p>

            Ninety minutes. A lifetime of memories.
            One beautiful game.

          </p>

        </section>

        {/* =========================================
            CORE VALUES
        ========================================= */}

        <section className="st-values">

          <div className="st-section-heading">

            <span className="st-eyebrow">

              WHAT WE STAND FOR

            </span>

            <h2>

              OUR GAME.

              <em> OUR VALUES.</em>

            </h2>

          </div>

          <div className="st-values-grid">

            {values.map((value) => (

              <article
                className="st-value-card"
                key={value.number}
              >

                <span className="st-value-number">

                  {value.number}

                </span>

                <div className="st-value-line" />

                <h3>

                  {value.title}

                </h3>

                <p>

                  {value.description}

                </p>

              </article>

            ))}

          </div>

        </section>

        {/* =========================================
            FOOTBALL HERITAGE
        ========================================= */}

        <section className="st-heritage">

          <div className="st-heritage-content">

            <span className="st-eyebrow">

              FOOTBALL HERITAGE

            </span>

            <h2>

              LEGENDS

              <br />

              <em>NEVER FADE.</em>

            </h2>

            <p>

              The shirts that defined generations.
              The colours that witnessed history.
              The memories that stay with us forever.

            </p>

            <p>

              Rediscover the spirit of football's
              iconic eras through our Retro Collection.

            </p>

            <Link
              to="/retro-collection"
              className="st-gold-button"
            >

              EXPLORE RETRO KITS ↗

            </Link>

          </div>

          <div className="st-heritage-image">

            <img
              src="https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=1200&q=85"
              alt="Football culture and matchday passion"
              loading="lazy"
            />

          </div>

        </section>

        {/* =========================================
            FINAL CALL TO ACTION
        ========================================= */}

        <section className="st-join">

          <span className="st-eyebrow">

            YOUR CLUB. YOUR COLOURS. YOUR STORY.

          </span>

          <h2>

            WEAR YOUR

            <br />

            <em>PASSION.</em>

          </h2>

          <p>

            Find the jersey that tells your story.

          </p>

          <div className="st-join-buttons">

            <Link
              to="/collections"
              className="st-gold-button"
            >

              SHOP ALL JERSEYS ↗

            </Link>

            <Link
              to="/home"
              className="st-outline-button"
            >

              BACK TO HOME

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