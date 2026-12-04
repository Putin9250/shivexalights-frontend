import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, NavLink, Outlet, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { FiArrowUpRight, FiGrid, FiHeart, FiMenu, FiSearch, FiShoppingBag, FiX } from "react-icons/fi";
import { addToCart, getCartLineKey, removeItem, resetCart, updateQuantity } from "../redux/cartReducer";
import { toggleWishlist } from "../redux/wishlistReducer";
import { brand, catalog, categories, heroPhoto, money } from "./catalog";
import "./storefront.css";

const checkoutKey = "form-field-demo-orders";
const getOrders = () => JSON.parse(localStorage.getItem(checkoutKey) || "[]");
const total = (items) => items.reduce((sum, item) => sum + item.price * item.quantity, 0);
const collections = [
  { name: categories[1], image: catalog[0].img },
  { name: categories[2], image: catalog[1].img },
  { name: categories[3], image: catalog[2].img },
  { name: categories[4], image: catalog[4].img },
];
const categoryLink = (category) => "/collection?category=" + encodeURIComponent(category);

export function Layout() {
  const [search, setSearch] = useState("");
  const [navOpen, setNavOpen] = useState(false);
  const count = useSelector((state) => state.cart.products.reduce((sum, item) => sum + item.quantity, 0));
  const navigate = useNavigate();
  function submitSearch(event) {
    event.preventDefault();
    navigate("/collection?q=" + encodeURIComponent(search.trim()));
    setNavOpen(false);
  }
  return <>
    <header className="ff-header">
      <div className="ff-shell ff-head">
        <button className="ff-icon ff-menu" aria-label={navOpen ? "Close menu" : "Open menu"} aria-expanded={navOpen} onClick={() => setNavOpen(!navOpen)}>{navOpen ? <FiX /> : <FiMenu />}</button>
        <Link className="ff-logo" to="/" onClick={() => setNavOpen(false)}>{brand.name}<span>.</span></Link>
        <nav className={navOpen ? "ff-nav is-open" : "ff-nav"} aria-label="Main">
          <NavLink to="/collection" onClick={() => setNavOpen(false)}>Shop</NavLink>
          <NavLink to="/about" onClick={() => setNavOpen(false)}>About</NavLink>
          <NavLink to="/support" onClick={() => setNavOpen(false)}>Help</NavLink>
        </nav>
        <form className="ff-search" onSubmit={submitSearch} role="search">
          <input aria-label="Search products" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products" />
          <button aria-label="Search"><FiSearch /></button>
        </form>
        <div className="ff-actions">
          <Link className="ff-icon" to="/saved" aria-label="Saved products"><FiHeart /></Link>
          <Link className="ff-icon" to="/cart" aria-label={"Bag, " + count + " items"}><FiShoppingBag /><span>{count}</span></Link>
        </div>
      </div>
    </header>
    <main id="main-content"><Outlet /></main>
    <footer className="ff-footer">
      <div className="ff-shell ff-foot-grid">
        <div><Link className="ff-logo" to="/">{brand.name}<span>.</span></Link><p>Lighting and fixtures for everyday spaces.</p></div>
        <div><h2>Shop</h2>{collections.map(({name}) => <Link key={name} to={categoryLink(name)}>{name}</Link>)}</div>
        <div><h2>Help</h2><Link to="/support">Shopping help</Link><Link to="/orders">Demo orders</Link><Link to="/about">About the brand</Link></div>
        <div><h2>Get in touch</h2><p>Store contact details will be added when the brand launches.</p></div>
      </div>
      <div className="ff-shell ff-foot-note">© {new Date().getFullYear()} {brand.name} · Demonstration store</div>
    </footer>
  </>;
}
function Card({ product }) {
  const dispatch = useDispatch();
  const saved = useSelector((state) => state.wishlist.products.some((item) => item._id === product._id));
  return <article className="ff-card">
    <div className="ff-card-media">
      <Link to={"/product/" + product._id}><img src={product.img} alt={product.title} loading="lazy" /></Link>
      <button className="ff-icon ff-save" aria-label={(saved ? "Remove " : "Save ") + product.title} aria-pressed={saved} onClick={() => dispatch(toggleWishlist(product))}><FiHeart fill={saved ? "currentColor" : "none"} /></button>
    </div>
    <div className="ff-card-body">
      <p className="ff-muted">{product.category}</p>
      <h3><Link to={"/product/" + product._id}>{product.title}</Link></h3>
      <p className="ff-price">{money(product.price)} {product.oldPrice && <del>{money(product.oldPrice)}</del>}</p>
      <Link className="ff-card-link" to={"/product/" + product._id}>View product <FiArrowUpRight /></Link>
    </div>
  </article>;
}
const Grid = ({ products }) => <div className="ff-grid">{products.map((product) => <Card key={product._id} product={product} />)}</div>;
export function Home() {
  return <div className="ff-shell">
    <section className="ff-hero">
      <div className="ff-hero-copy">
        <p className="ff-kicker">Lighting collection</p>
        <h1>Find the right light for your room.</h1>
        <p>Ceiling fixtures, timber fans and illuminated mirrors for the spaces you use every day.</p>
        <Link className="ff-button" to="/collection">Shop collection <FiArrowUpRight /></Link>
      </div>
      <img src={heroPhoto} alt="A living room with layered blue and warm lighting" fetchPriority="high" />
    </section>
    <section className="ff-section">
      <div className="ff-section-head"><h2>Shop by category</h2><Link to="/collection">View all <FiArrowUpRight /></Link></div>
      <div className="ff-categories">{collections.map(({name, image}) => <Link key={name} to={categoryLink(name)}><img src={image} alt="" loading="lazy" /><span>{name}<FiArrowUpRight /></span></Link>)}</div>
    </section>
    <section className="ff-section">
      <div className="ff-section-head"><h2>Featured products</h2><Link to="/collection">Shop all <FiArrowUpRight /></Link></div>
      <Grid products={catalog.slice(0, 4)} />
    </section>
    <section className="ff-promo">
      <img src={catalog[2].img} alt="Illuminated rectangular mirror" loading="lazy" />
      <div><h2>Light around the mirror</h2><p>Even lighting for getting ready, with a frame that keeps the wall clear.</p><Link className="ff-button" to={categoryLink(categories[3])}>Explore mirror lights <FiArrowUpRight /></Link></div>
    </section>
  </div>;
}
export function Collection() {
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || "All";
  const query = (params.get("q") || "").trim().toLowerCase();
  const sort = params.get("sort") || "featured";
  const products = catalog.filter((p) => (category === "All" || p.category === category) && (p.title + " " + p.category + " " + p.finish).toLowerCase().includes(query));
  if (sort !== "featured") products.sort((a,b) => sort === "price-up" ? a.price - b.price : b.price - a.price);
  function change(key, value) {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      if (value) next.set(key, value); else next.delete(key);
      return next;
    });
  }
  return <section className="ff-shell ff-page">
    <h1>Shop collection</h1>
    <div className="ff-collection">
      <aside className="ff-filters"><h2><FiGrid /> Categories</h2>{categories.map((name) => <button key={name} aria-pressed={name === category} onClick={() => change("category", name === "All" ? "" : name)}>{name}</button>)}</aside>
      <div><div className="ff-toolbar">
        <p>{products.length} {products.length === 1 ? "product" : "products"}{query && <> matching “{params.get("q")}” <button className="ff-inline" onClick={() => change("q", "")}>Clear search</button></>}</p>
        <select aria-label="Sort products" value={sort} onChange={(e) => change("sort", e.target.value === "featured" ? "" : e.target.value)}><option value="featured">Featured</option><option value="price-up">Price low to high</option><option value="price-down">Price high to low</option></select>
      </div>
      {products.length ? <Grid products={products} /> : <div className="ff-empty">No products match these filters. <Link to="/collection">Clear filters</Link></div>}</div>
    </div>
  </section>;
}
export function Product() {
  const { id } = useParams();
  const product = catalog.find((item) => item._id === id);
  return product ? <ProductDetails key={id} product={product} /> : <NotFound />;
}
function ProductDetails({ product }) {
  const dispatch = useDispatch();
  const [quantity, setQuantity] = useState(1);
  const [zoom, setZoom] = useState(false);
  const [added, setAdded] = useState(false);
  const saved = useSelector((state) => state.wishlist.products.some((item) => item._id === product._id));
  return <div className="ff-shell ff-page">
    <Link className="ff-back" to={categoryLink(product.category)}>{product.category}</Link>
    <section className="ff-product">
      <button className={"ff-gallery" + (zoom ? " is-zoomed" : "")} aria-label={zoom ? "Zoom out" : "Zoom in"} aria-pressed={zoom} onClick={() => setZoom(!zoom)}><img src={product.img} alt={product.title} /><span>{zoom ? "−" : "+"}</span></button>
      <div className="ff-product-info"><h1>{product.title}</h1>
        <p className="ff-price ff-price-large">{money(product.price)} {product.oldPrice && <del>{money(product.oldPrice)}</del>}</p>
        <p>{product.description}</p>
        <dl className="ff-specs"><div><dt>Finish</dt><dd>{product.finish}</dd></div><div><dt>Dimensions</dt><dd>{product.dimensions}</dd></div><div><dt>Availability</dt><dd>{product.stock ? "In stock" : "Sold out"}</dd></div></dl>
        <div className="ff-buy"><label>Quantity<input type="number" min="1" max={product.stock} value={quantity} onChange={(e) => setQuantity(Math.min(product.stock, Math.max(1, Number(e.target.value) || 1)))} /></label>
          <button className="ff-button" disabled={!product.stock} onClick={() => { dispatch(addToCart({ ...product, quantity })); setAdded(true); }}>Add to bag <FiShoppingBag /></button>
          <button className="ff-icon ff-outline" aria-label="Save product" aria-pressed={saved} onClick={() => dispatch(toggleWishlist(product))}><FiHeart fill={saved ? "currentColor" : "none"} /></button>
        </div>
        {added && <p role="status">Added to your bag. <Link to="/cart">View bag</Link></p>}
      </div>
    </section>
    <section className="ff-section"><div className="ff-section-head"><h2>You may also like</h2></div><Grid products={catalog.filter((p) => p._id !== product._id).slice(0,4)} /></section>
  </div>;
}
export function Saved() {
  const items = useSelector((state) => state.wishlist.products);
  return <section className="ff-shell ff-page"><h1>Saved products</h1>{items.length ? <Grid products={items} /> : <Empty>Save the products you want to revisit.</Empty>}</section>;
}
function Empty({ children }) {
  return <div className="ff-empty"><p>{children}</p><Link className="ff-button" to="/collection">Browse products</Link></div>;
}
export function Cart() {
  const items = useSelector((state) => state.cart.products);
  const dispatch = useDispatch();
  return <section className="ff-shell ff-page"><h1>Shopping bag</h1>
    {items.length ? <div className="ff-cart-layout"><div>{items.map((item) => <article className="ff-line" key={getCartLineKey(item)}>
      <img src={item.img} alt="" /><div><Link to={"/product/" + item._id}>{item.title}</Link><p>{money(item.price)} each</p><button className="ff-inline" onClick={() => dispatch(removeItem(item._id))}>Remove</button></div>
      <label><span>Quantity</span><input aria-label={"Quantity of " + item.title} type="number" min="1" max={item.stock} value={item.quantity} onChange={(e) => dispatch(updateQuantity({ _id: item._id, size: item.size, quantity: e.target.value }))} /></label>
      <strong>{money(item.price * item.quantity)}</strong>
    </article>)}</div><Summary items={items}><Link className="ff-button" to="/checkout">Continue to checkout</Link></Summary></div> : <Empty>Your bag is empty.</Empty>}
  </section>;
}
function Summary({ items, children }) {
  return <aside className="ff-summary"><h2>Order summary</h2>{items.map((item) => <div key={getCartLineKey(item)}><span>{item.title} × {item.quantity}</span><strong>{money(item.price * item.quantity)}</strong></div>)}<div className="ff-total"><span>Subtotal</span><strong>{money(total(items))}</strong></div>{children}</aside>;
}
export function Checkout() {
  const items = useSelector((state) => state.cart.products);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  function placeOrder() {
    const order = { id: crypto.randomUUID().slice(0,8).toUpperCase(), items, total: total(items), date: new Date().toISOString() };
    localStorage.setItem(checkoutKey, JSON.stringify([order, ...getOrders()]));
    dispatch(resetCart());
    navigate("/orders", { replace: true });
  }
  return <section className="ff-shell ff-page"><h1>Checkout</h1>{items.length ? <div className="ff-cart-layout"><div className="ff-checkout"><h2>Demo order</h2><p>Review your bag and place a sample order. This checkout records the order in this browser.</p><p>Sample delivery and payment details will appear when a store is configured.</p><Link to="/cart">Edit bag</Link></div><Summary items={items}><button className="ff-button" onClick={placeOrder}>Place demo order</button></Summary></div> : <Empty>Add a product to try checkout.</Empty>}</section>;
}
export function Orders() {
  const orders = getOrders();
  return <section className="ff-shell ff-page"><h1>Demo orders</h1>{orders.length ? <div className="ff-order-list">{orders.map((order) => <details className="ff-checkout" key={order.id}><summary><strong>Order {order.id}</strong><span>{new Date(order.date).toLocaleDateString("en-IN")}</span><strong>{money(order.total)}</strong></summary><ul>{order.items.map((item) => <li key={item._id}>{item.title} × {item.quantity}</li>)}</ul></details>)}</div> : <Empty>Sample orders placed in this browser will appear here.</Empty>}</section>;
}
export function About() {
  return <div className="ff-shell ff-page"><section className="ff-promo"><img src={heroPhoto} alt="Living room with warm and cool lighting" /><div><h1>About Form & Field</h1><p>Form & Field is a storefront concept for home lighting and fixtures. Browse by fixture type, check dimensions and save pieces while you plan a room.</p><Link className="ff-button" to="/collection">Explore the collection</Link></div></section></div>;
}
export function Support() {
  return <section className="ff-shell ff-page ff-reading"><h1>Shopping help</h1>
    <details open><summary>Choosing a fixture</summary><p>Check the dimensions on each product page against the available space. For a ceiling fan, measure the full blade span and consult your installer about clearance.</p></details>
    <details><summary>Delivery and returns</summary><p>Delivery areas, fees and returns terms will be published when the store opens.</p></details>
    <details><summary>Contact</summary><p>Contact details will be published when the store opens.</p></details>
    <details><summary>Where is my demo order?</summary><p>You can see sample orders placed in this browser on the <Link to="/orders">Demo orders</Link> page.</p></details>
  </section>;
}
export function NotFound() {
  return <section className="ff-shell ff-page"><h1>Page unavailable</h1><Empty>Browse the collection to find what you’re looking for.</Empty></section>;
}

export function ScrollOnNavigation({ path }) {
  useEffect(() => { window.scrollTo(0, 0); }, [path]);
  return null;
}
