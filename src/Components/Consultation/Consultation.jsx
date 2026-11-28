import React from "react";
import { Link } from "react-router-dom";
import "./Consultation.scss";

const Consultation = () => {
  return (
    <section className="lux-section">
      <div className="lux-container">

        {/* LEFT IMAGE */}
        <div className="lux-image">
          <div className="img-wrap">
            <img
              src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1200"
              alt="Pendant lights over a kitchen island"
              loading="lazy"
            />
          </div>
        </div>

        {/* RIGHT CONTENT */}
        <div className="lux-content">
          <h2>Lighting consultation</h2>
          <p>
            Bring your room dimensions, ceiling height, and a few photos. We’ll help you
            choose fixtures and work out where to place them.
          </p>

          <Link to="/contact" className="btn">
            Book Consultation
          </Link>
        </div>

      </div>
    </section>
  );
};

export default Consultation;
