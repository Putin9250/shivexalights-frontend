import React, { useState, useEffect, useLayoutEffect } from "react";
import { Link } from "react-router-dom";
import { useClerk, useUser, UserButton } from "@clerk/clerk-react";
import "./Navbar.scss";

// Icons
import SearchIcon from "@mui/icons-material/Search";
import FavoriteBorderOutlinedIcon from "@mui/icons-material/FavoriteBorderOutlined";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import Cart from "../Cart/Cart";
import Wishlist from "../Wishlist/Wishlist";
import Search from "../Search/Search";
// import BrandLogo from "../../../Images/shivexa-lighting-logo.png";
import BrandLogo from "../../AssetsPhotos/logo2.svg";

import { useSelector } from "react-redux";

const Navbar = ({ settings } = {}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [openCart, setOpenCart] = useState(false);
  const [openCartClosing, setCartClosing] = useState(false);
  const closeCart = () => {
    if (!openCart || openCartClosing) return;
    setCartClosing(true);
    window.setTimeout(() => {
      setOpenCart(false);
      setCartClosing(false);
    }, 300);
  };
  const [openWishlist, setOpenWishlist] = useState(false);
  const [openWishlistClosing, setWishlistClosing] = useState(false);
  const closeWishlist = () => {
    if (!openWishlist || openWishlistClosing) return;
    setWishlistClosing(true);
    window.setTimeout(() => {
      setOpenWishlist(false);
      setWishlistClosing(false);
    }, 300);
  };
  const [openSearch, setOpenSearch] = useState(false);
  const [openSearchClosing, setSearchClosing] = useState(false);
  const closeSearch = () => {
    if (!openSearch || openSearchClosing) return;
    setSearchClosing(true);
    window.setTimeout(() => {
      setOpenSearch(false);
      setSearchClosing(false);
    }, 300);
  };
  const [shopDropdown, setShopDropdown] = useState(false);
  const [taglineVisible, setTaglineVisible] = useState(true);

  const drawerOpen = isMenuOpen || openCart || openWishlist || openSearch;
  useLayoutEffect(() => {
    if (!drawerOpen) return;
    const body = document.body;
    const offset = window.scrollY;
    const path = window.location.pathname;
    const previous = Object.fromEntries(["position", "top", "left", "right"].map(key => [key, body.style[key]]));
    Object.assign(body.style, { position: "fixed", top: "-" + offset + "px", left: "0", right: "0" });
    function close(event) {
      if (event.key !== "Escape") return;
      setIsMenuOpen(false);
      closeCart();
      closeWishlist();
      closeSearch();
    }
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("keydown", close);
      Object.assign(body.style, previous);
      window.scrollTo(0, path === window.location.pathname ? offset : 0);
    };
  }, [drawerOpen]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1025px)");
    const closeMenu = () => { if (desktop.matches) setIsMenuOpen(false); };
    desktop.addEventListener("change", closeMenu);
    return () => desktop.removeEventListener("change", closeMenu);
  }, []);
  const { openSignIn } = useClerk();
  const { user, isSignedIn } = useUser();

  const cartProducts = useSelector((state) => state.cart.products);
  const wishlistProducts = useSelector((state) => state.wishlist.products);
  const cartCount = cartProducts.reduce((total, item) => total + item.quantity, 0);

  const closeMobileMenu = () => setIsMenuOpen(false);

  const handleSearchClick = () => {
    if (isMenuOpen) setIsMenuOpen(false);
    setOpenSearch(true);
  };

  const shopCategories = [
    { name: "Chandeliers", path: "/collection?categories=chandelier" },
    { name: "Hanging Lights", path: "/collection?categories=Hanging%20Light" },
    { name: "Ceiling Lights", path: "/collection?categories=Ceiling%20Light" },
    { name: "Mirror Lights", path: "/collection?categories=LED%20Mirror%20Lights" },
    { name: "Wall Lights", path: "/collection?categories=Wall%20Light" },
    { name: "Floor Lamps", path: "/collection?categories=Floor%20Lamp" },
    { name: "Outdoor Lighting", path: "/collection?categories=Outdoor%20Lighting" },
  ];

  // ===== Tagline Carousel =====
  const taglines = [
    "Lighting that feels like poetry — soft, romantic, and utterly you.",
    "Illuminating your world with elegance and grace.",
    "Where every light tells a story.",
    "Crafted for those who adore the glow.",
  ];
  const [currentTagIndex, setCurrentTagIndex] = useState(0);
  const [tagAnimation, setTagAnimation] = useState(""); // 'out' or 'in'

  useEffect(() => {
    if (settings?.announcement || settings?.showAnnouncement === false) return;
    const interval = setInterval(() => {
      setTagAnimation("out");
      setTimeout(() => {
        setCurrentTagIndex((prev) => (prev + 1) % taglines.length);
        setTagAnimation("in");
        setTimeout(() => setTagAnimation(""), 800);
      }, 500);
    }, 4000);
    return () => clearInterval(interval);
  }, [taglines.length, settings?.announcement, settings?.showAnnouncement]);
// Add this after your existing useEffect hooks
useEffect(() => {
  const handleCloseMobileMenu = () => {
    setIsMenuOpen(false);
  };
  window.addEventListener("closeMobileMenu", handleCloseMobileMenu);
  return () => window.removeEventListener("closeMobileMenu", handleCloseMobileMenu);
}, []);
  return (
    <>
      {/* ===== Top Bar ===== */}
      {settings?.showAnnouncement !== false && (
      <div className={`top-bar ${taglineVisible ? "visible" : "hidden"}`}>
        <div className="wrapper">
          <div className="tagline-carousel">
            <span
              key={settings?.announcement || currentTagIndex}
              className={`tagline ${
                tagAnimation === "out" ? "slide-out-left" : ""
              } ${tagAnimation === "in" ? "slide-in-right" : ""}`}
            >
              {settings?.announcement || taglines[currentTagIndex]}
            </span>
          </div>
          <button
            className="close-tagline"
            onClick={() => setTaglineVisible(false)}
            aria-label="Close tagline"
          >
            <CloseIcon fontSize="small" />
          </button>
        </div>
      </div>
      )}

      {/* ===== Main Navbar ===== */}
      <header className="navbar">
        <div className="wrapper">
          <button
            className="hamburger"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Menu"
          >
            {isMenuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>

          <Link to="/" className="brand" onClick={closeMobileMenu}>
            <img className="brand-logo" src={BrandLogo} alt="Shivexa Lighting" />
          </Link>

          <nav className="nav-links">
            <Link to="/" onClick={closeMobileMenu}>Home</Link>
            <div
              className="shop-dropdown"
              onMouseEnter={() => setShopDropdown(true)}
              onMouseLeave={() => setShopDropdown(false)}
            >
              <span className="shop-trigger">
                Shop <span className="arrow">▾</span>
              </span>
              <div className={`dropdown-menu ${shopDropdown ? "visible" : ""}`}>
                {shopCategories.map((cat) => (
                  <Link
                    key={cat.name}
                    to={cat.path}
                    onClick={() => {
                      setShopDropdown(false);
                      closeMobileMenu();
                    }}
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
            <Link to="/order" onClick={closeMobileMenu}>Orders</Link>
            <Link to="/collection" onClick={closeMobileMenu}>Collection</Link>
            <Link to="/blogs" onClick={closeMobileMenu}>Blogs</Link>
            <Link to="/contact" onClick={closeMobileMenu}>Contact</Link>
          </nav>

          <div className="nav-actions">
            <button className="icon-btn" onClick={handleSearchClick} aria-label="Search">
              <SearchIcon />
            </button>

            <button
              className="icon-btn hide-mobile"
              onClick={() => setOpenWishlist(!openWishlist)}
            >
              <FavoriteBorderOutlinedIcon />
              {wishlistProducts.length > 0 && <span className="wishlist-dot"></span>}
            </button>

            <button
              className="icon-btn cart-btn"
              onClick={() => setOpenCart(!openCart)}
            >
              <ShoppingCartOutlinedIcon />
              <span className="cart-badge">{cartCount}</span>
            </button>

            {isSignedIn ? (
              <div className="user-avatar hide-mobile">
                <UserButton afterSignOutUrl="/" />
              </div>
            ) : (
              <button
                className="icon-btn hide-mobile"
                onClick={() => openSignIn()}
              >
                <PersonOutlineOutlinedIcon />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ===== Mobile Menu ===== */}
      {isMenuOpen && (
        <div className="mobile-overlay" onClick={closeMobileMenu}></div>
      )}
      <div className={`mobile-menu ${isMenuOpen ? "open" : ""}`}>
        <div className="mobile-header">
          <img className="mobile-brand-logo" src={BrandLogo} alt="Shivexa Lighting" />
          <button className="close-btn" onClick={closeMobileMenu}>
            <CloseIcon />
          </button>
        </div>
        <div className="mobile-body">
          <div className="mobile-section">
            <h4>Shop by Category</h4>
            {shopCategories.map((cat) => (
              <Link key={cat.name} to={cat.path} onClick={closeMobileMenu}>
                {cat.name}
              </Link>
            ))}
          </div>
          <div className="mobile-section">
            <h4>Navigate</h4>
            <Link to="/" onClick={closeMobileMenu}>Home</Link>
            <Link to="/collection" onClick={closeMobileMenu}>Collection</Link>
            
            <Link to="/blogs" onClick={closeMobileMenu}>Blogs</Link>

            <Link to="/about" onClick={closeMobileMenu}>About</Link>

            <Link to="/contact" onClick={closeMobileMenu}>Contact</Link>
          </div>
          <div className="mobile-section">
            <h4>Account</h4>
            <button
              className="mobile-link-btn"
              onClick={() => {
                setOpenWishlist(true);
                closeMobileMenu();
              }}
            >
              My Wishlist
            </button>
            <button
              className="mobile-link-btn"
              onClick={() => {
                setOpenCart(true);
                closeMobileMenu();
              }}
            >
              My Cart
            </button>
          </div>
        </div>
      </div>

      {(openCart || openCartClosing) && <Cart onClose={closeCart} closing={openCartClosing} />}
      {(openWishlist || openWishlistClosing) && <Wishlist onClose={closeWishlist} closing={openWishlistClosing} />}
      {(openSearch || openSearchClosing) && <Search onClose={closeSearch} closing={openSearchClosing} />}
    </>
  );
};

export default Navbar;
