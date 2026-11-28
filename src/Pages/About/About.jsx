import React from "react";
import { Link, useOutletContext } from "react-router-dom";
import { storeContact } from "../../config/storeContact";
import "./About.scss";

const About = () => {
  const { contactAddress, contactMapUrl, contactMapEmbed, contactPhone, phoneHref } =
    storeContact(useOutletContext());

  return (
    <main className="about-page">
      <div className="about-layout">
        <div className="about-store">
          <h1>About Shivexa Lighting</h1>
          <p>
            We’re a lighting store in New Delhi. We stock chandeliers, pendant and wall lights,
            ceiling fixtures, and LED mirrors for homes and commercial spaces.
          </p>

          <section className="about-visit" aria-labelledby="about-visit-heading">
            <h2 id="about-visit-heading">Visit the store</h2>
            <address>{contactAddress}</address>
            <p>Call ahead if you’d like to see a particular fixture.</p>
            <div className="about-visit-links">
              <a href={phoneHref}>{contactPhone}</a>
              <a href={contactMapUrl} target="_blank" rel="noreferrer">Get directions</a>
            </div>
          </section>
        </div>

        {contactMapEmbed && (
          <iframe
            className="about-map"
            title="Google Maps location for Shivexa Lighting"
            src={contactMapEmbed}
            loading="lazy"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        )}
      </div>

      <nav className="about-links" aria-label="Shopping help">
        <Link to="/collection">Browse lighting</Link>
        <Link to="/lighting-size-guide">Lighting size guide</Link>
        <Link to="/delivery">Shipping and delivery</Link>
        <Link to="/contact">Contact us</Link>
      </nav>
    </main>
  );
};

export default About;
