import React from "react";
import { Link } from "react-router-dom";
import useFetch from "../../Hooks/useFetch";
import "./chandelier.scss";

const MAX_ITEMS = 8;
const formatPrice = (price) => Number(price).toLocaleString("en-IN");

const Chandelier = () => {
  const { data } = useFetch("/products?category=chandelier&limit=12");
  const chandeliers = (data?.products ?? []).slice(0, MAX_ITEMS);

  if (!chandeliers.length) return null;

  return (
    <section className="ch-section" aria-labelledby="chandelier-heading">
      <div className="ch-gold-rule" aria-hidden="true" />
      <div className="ch-inner">
        <header className="ch-header">
          <div className="ch-eyebrow">
            <span className="ch-eyebrow__line" />
            <span className="ch-eyebrow__text">Exclusive Collection</span>
            <span className="ch-eyebrow__line ch-eyebrow__line--flip" />
          </div>
          <h2 className="ch-heading" id="chandelier-heading">Italian Chandeliers</h2>
          <p className="ch-sub">Where glass meets emotion, and light becomes sculpture</p>
        </header>

        <ul className="ch-products" role="list">
          {chandeliers.map((item) => (
            <li key={item._id}>
              <Link to={"/product/" + item._id} className="ch-card">
                <div className="ch-card__img-wrap">
                  <span className="ch-card__image-placeholder" aria-hidden="true">No photo</span>
                  {item.img && (
                    <img
                      src={item.img}
                      alt=""
                      width="300"
                      height="400"
                      loading="lazy"
                      onError={(event) => { event.currentTarget.hidden = true; }}
                    />
                  )}
                </div>
                <div className="ch-card__body">
                  <span className="ch-card__tag">Chandelier</span>
                  <h3 className="ch-card__name">{item.title}</h3>
                  <div className="ch-card__price-row">
                    <span className="ch-card__price">₹ {formatPrice(item.price)}</span>
                    {item.oldPrice > item.price && (
                      <del className="ch-card__old">₹ {formatPrice(item.oldPrice)}</del>
                    )}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        {chandeliers.length > 2 && <p className="ch-swipe-hint">Swipe to see more</p>}
        <div className="ch-footer">
          <Link to="/collection?categories=chandelier">View All Chandeliers</Link>
        </div>
      </div>
    </section>
  );
};

export default Chandelier;
