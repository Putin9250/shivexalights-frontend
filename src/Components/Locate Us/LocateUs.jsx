import React, { useEffect, useRef, useState } from "react";
import "./LocateUs.scss";
import { storeContact } from "../../config/storeContact";

const LocateUs = ({ settings }) => {
  const contact = storeContact(settings);
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -10% 0px" }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="locate-us" ref={sectionRef}>
      <div className="locate-container">
        {/* Left side – editorial text */}
        <div className={`locate-text ${isVisible ? "animate" : ""}`}>
          <div className="text-inner">
            <span className="label">Visit Our Studio</span>
            <h2 className="title">Find Our Space</h2>
            <p className="description">
              Experience the interplay of light and shadow in person. Our doors are open
              for design consultations, private viewings, and immersive installations.
            </p>
            <div className="contact-details">
              <div className="detail">
                <span className="detail-label">Address</span>
                <p><a href={contact.contactMapUrl} target="_blank" rel="noopener noreferrer">{contact.contactAddress}</a></p>
              </div>
              <div className="detail">
                <span className="detail-label">Phone</span>
                <p><a href={contact.phoneHref}>{contact.contactPhone}</a></p>
              </div>
              <div className="detail">
                <span className="detail-label">Email</span>
                <p><a href={`mailto:${contact.contactEmail}`}>{contact.contactEmail}</a></p>
              </div>
            </div>
          </div>
        </div>

        {/* Right side – Google Map embed */}
        <div className={`locate-map ${isVisible ? "animate" : ""}`}>
          <div className="map-wrapper">
            {contact.contactMapEmbed ? <iframe
              title="Shivexa Lighting Studio Location"
              src={contact.contactMapEmbed}
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
            /> : <a href={contact.contactMapUrl} target="_blank" rel="noreferrer">Open in Google Maps</a>}
          </div>
        </div>
      </div>
    </section>
  );
};

export default LocateUs;
