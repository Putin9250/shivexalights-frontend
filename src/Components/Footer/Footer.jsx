import React from "react";
import "./Footer.scss";
import Newsletter from "../Contact/Contact";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
// import BrandLogo from "../../../Images/shivexa-lighting-logo.png";
import BrandLogo from "../../AssetsPhotos/logo2.svg";

import { Link } from "react-router-dom";
import guides from "../../config/shoppingGuides.json";
import { storeContact } from "../../config/storeContact";

const Footer = ({ settings }) => {
  const contact = storeContact(settings);
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      {settings?.showNewsletter !== false && <Newsletter />}
      <div className="footer-main">
        <div className="footer-section">
          <h3 className="footer-title">Shop lighting</h3>
          <ul className="footer-links">
            <li><Link className="link" to="/collection?categories=chandelier">Chandeliers</Link></li>
            <li><Link className="link" to="/collection?categories=Hanging%20Light">Hanging Lights</Link></li>
            <li><Link className="link" to="/collection?categories=Ceiling%20Light">Ceiling Lights</Link></li>
            <li><Link className="link" to="/collection?categories=LED%20Mirror%20Lights">Mirror Lights</Link></li>
            <li><Link className="link" to="/collection?categories=Wall%20Light">Wall Lights</Link></li>
            <li><Link className="link" to="/collection?categories=Floor%20Lamp">Floor Lamps</Link></li>
          </ul>
        </div>

        <div className="footer-section">
          <h3 className="footer-title">Quick Links</h3>
          <ul className="footer-links">
            <li><Link to="/">Home</Link></li>
            <li><Link to="/collection">Collection</Link></li>
            <li><Link to="/order">My orders</Link></li>
            <li><Link to="/blogs">Blogs</Link></li>
            <li><Link to="/about">About</Link></li>
            <li><Link to="/contact">Contact</Link></li>
          </ul>
        </div>

        <div className="footer-section">
          <h3 className="footer-title">Shopping help</h3>
          <ul className="footer-links">{Object.entries(guides).map(([slug, guide]) =>
            <li key={slug}><Link to={"/" + slug}>{settings?.shoppingGuides?.[slug]?.title ?? guide.title}</Link></li>)}</ul>
        </div>

        <div className="footer-section">
          <h3 className="footer-title">Contact Us</h3>
          <div className="contact-info">
            <div className="contact-item">
              <LocationOnOutlinedIcon className="contact-icon" />
              <a href={contact.contactMapUrl} target="_blank" rel="noopener noreferrer">{contact.contactAddress}</a>
            </div>
            <div className="contact-item">
              <PhoneOutlinedIcon className="contact-icon" />
              <a href={contact.phoneHref}>{contact.contactPhone}</a>
            </div>
            <div className="contact-item">
              <EmailOutlinedIcon className="contact-icon" />
              <a href={`mailto:${contact.contactEmail}`}>{contact.contactEmail}</a>
            </div>
          </div>
        </div>

        <div className="footer-brand">
          <img src={BrandLogo} alt="Shivexa Lighting" loading="lazy" />
        </div>
      </div>

      {/* <div className="footer-bottom">
        <div className="footer-bottom-content">
          <div className="copyright-section">
            <img className="footer-logo-image" src={BrandLogo} alt="Shivexa Lighting" />
            <span className="copyright">
              © {currentYear} Shivexa Lighting. All rights reserved.
            </span>
            <div className="legal-links"><Link to="/about">About</Link><Link to="/contact">Support</Link></div>
          </div>

          
        </div>
      </div> */}
    </footer>
  );
};

export default Footer;
