import React from "react";
import { Link, useOutletContext } from "react-router-dom";
import guides from "../../config/shoppingGuides.json";
import "./ShoppingGuide.scss";

export default function ShoppingGuide({ slug }) {
  const settings = useOutletContext();
  const publishedGuides = settings?.shoppingGuides;
  const guide = publishedGuides?.[slug] ?? guides[slug];

  return (
    <main className="shopping-guide">
      <header className="guide-header">
        <h1>{guide.title}</h1>
        <p>{guide.description}</p>
      </header>

      <div className="guide-layout">
        <article>
          {guide.sections.map(({ title, body, items, link }, index) => (
            <section key={title + index}>
              <h2>{title}</h2>
              {body && <p>{body}</p>}
              {items && <ul>{items.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}</ul>}
              {link && <Link className="guide-action" to={link.to}>{link.label}</Link>}
            </section>
          ))}
        </article>

        <nav className="guide-nav" aria-label="Shopping help">
          <h2>Shopping help</h2>
          {Object.entries(guides).filter(([key]) => key !== slug).map(([key, item]) => (
            <Link key={key} to={"/" + key}>{publishedGuides?.[key]?.title ?? item.title}</Link>
          ))}
          <Link to="/order">My orders</Link>
          <Link to="/contact">Contact the store</Link>
        </nav>
      </div>
    </main>
  );
}
