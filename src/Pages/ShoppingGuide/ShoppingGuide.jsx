import React from "react";
import { Link } from "react-router-dom";
import guides from "../../config/shoppingGuides.json";
import "./ShoppingGuide.scss";

export default function ShoppingGuide({ slug }) {
  const guide = guides[slug];
  return <main className="shopping-guide">
    <header><h1>{guide.title}</h1><p>{guide.description}</p></header>
    <div className="guide-layout"><article>{guide.sections.map(([heading, body]) =>
      <section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}</article>
      <aside><h2>Shopping help</h2>{Object.entries(guides).filter(([key]) => key !== slug).map(([key, item]) =>
        <Link key={key} to={"/" + key}>{item.title}</Link>)}
        <Link to="/order">My orders</Link><Link to="/contact">Contact the showroom</Link>
      </aside>
    </div>
  </main>;
}
