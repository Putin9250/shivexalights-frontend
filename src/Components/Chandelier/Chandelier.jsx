import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import useFetch from "../../Hooks/useFetch";
import "./chandelier.scss";

const MAX_ITEMS = 8;
const formatPrice = (price) => Number(price).toLocaleString("en-IN");

function getVisibleCards() {
  const width = window.innerWidth;
  if (width >= 1440) return 6;
  if (width >= 1100) return 5;
  if (width >= 768) return 3;
  if (width >= 480) return 2;
  return 1;
}

const Chandelier = () => {
  const { data } = useFetch("/products?category=chandelier&limit=12");
  const chandeliers = (data?.products ?? []).slice(0, MAX_ITEMS);
  const [visibleCards, setVisibleCards] = useState(getVisibleCards);
  const [page, setPage] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const touchStart = useRef(null);

  const pageCount = Math.max(1, Math.ceil(chandeliers.length / visibleCards));
  const currentPage = Math.min(page, pageCount - 1);
  const firstVisible = Math.min(currentPage * visibleCards, Math.max(0, chandeliers.length - visibleCards));

  useEffect(() => {
    function resize() {
      setVisibleCards(getVisibleCards());
    }
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  useEffect(() => {
    if (page !== currentPage) setPage(currentPage);
  }, [page, currentPage]);

  useEffect(() => {
    if (hovered || focused || pageCount < 2) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setInterval(() => {
      if (!reducedMotion.matches && !document.hidden) setPage((value) => (value + 1) % pageCount);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [hovered, focused, pageCount]);

  function move(direction) {
    setPage((currentPage + direction + pageCount) % pageCount);
  }

  function endSwipe(event) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const end = event.changedTouches[0];
    const horizontal = start.clientX - end.clientX;
    const vertical = start.clientY - end.clientY;
    if (Math.abs(horizontal) > 50 && Math.abs(horizontal) > Math.abs(vertical)) {
      move(horizontal > 0 ? 1 : -1);
    }
  }

  if (!chandeliers.length) return null;

  return (
    <section className="ch-section" aria-labelledby="chandelier-heading">
      <div className="ch-gold-rule" aria-hidden="true" />
      <div className="ch-inner"
        onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
        <header className="ch-header">
          <div className="ch-eyebrow">
            <span className="ch-eyebrow__line" />
            <span className="ch-eyebrow__text">Exclusive Collection</span>
            <span className="ch-eyebrow__line ch-eyebrow__line--flip" />
          </div>
          <h2 className="ch-heading" id="chandelier-heading">Italian Chandeliers</h2>
          <p className="ch-sub">Where glass meets emotion, and light becomes sculpture</p>
        </header>

        <div className="ch-carousel"
          onTouchStart={(event) => { touchStart.current = event.touches[0]; }}
          onTouchEnd={endSwipe}
          onTouchCancel={() => { touchStart.current = null; }}>
          <div className="ch-track-wrap">
            <div className="ch-track" style={{ "--ch-columns": visibleCards, "--ch-first": firstVisible }}>
              {chandeliers.map((item, index) => {
                const visible = index >= firstVisible && index < firstVisible + visibleCards;
                return (
                  <Link key={item._id} to={"/product/" + item._id} className="ch-card"
                    tabIndex={visible ? undefined : -1} aria-hidden={visible ? undefined : true}>
                    <div className="ch-card__img-wrap">
                      <span className="ch-card__image-placeholder" aria-hidden="true">No photo</span>
                      {item.img && <img src={item.img} alt="" width="300" height="400" loading="lazy"
                        onError={(event) => { event.currentTarget.hidden = true; }} />}
                      <div className="ch-card__overlay" aria-hidden="true">
                        <span className="ch-card__cta">View Piece</span>
                      </div>
                    </div>
                    <div className="ch-card__body">
                      <span className="ch-card__tag">Chandelier</span>
                      <h3 className="ch-card__name">{item.title}</h3>
                      <div className="ch-card__price-row">
                        <span className="ch-card__price">₹ {formatPrice(item.price)}</span>
                        {item.oldPrice > item.price && <del className="ch-card__old">₹ {formatPrice(item.oldPrice)}</del>}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {pageCount > 1 && [-1, 1].map((direction) => (
            <button key={direction} type="button" className={direction < 0 ? "ch-arrow ch-arrow--prev" : "ch-arrow ch-arrow--next"}
              aria-label={direction < 0 ? "Previous chandeliers" : "Next chandeliers"} onClick={() => move(direction)}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <polyline points={direction < 0 ? "15 18 9 12 15 6" : "9 18 15 12 9 6"} />
              </svg>
            </button>
          ))}
        </div>

        {pageCount > 1 && (
          <nav className="ch-dots" aria-label="Chandelier pages">
            {Array.from({ length: pageCount }, (_, index) => (
              <button key={index} type="button" className={index === currentPage ? "ch-dot active" : "ch-dot"}
                aria-label={"Page " + (index + 1)} aria-current={index === currentPage ? "true" : undefined}
                onClick={() => setPage(index)} />
            ))}
          </nav>
        )}

        <div className="ch-footer">
          <Link to="/collection?categories=chandelier">View All Chandeliers</Link>
        </div>
      </div>
    </section>
  );
};

export default Chandelier;
