import React, { useEffect, useState } from "react";
import "./Product.scss";
import { applyPageMeta } from "../../Components/SEO/SEO";
import { Link, useLocation, useParams } from "react-router-dom";
import useFetch from "../../Hooks/useFetch";
import Alert from "@mui/material/Alert";
import Snackbar from "@mui/material/Snackbar";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import { useDispatch, useSelector } from "react-redux";
import { addToCart } from "../../redux/cartReducer";
import { FiZoomIn } from "react-icons/fi";
import ProductPhotoViewer from "./ProductPhotoViewer";
import ShareIcon from "@mui/icons-material/Share";
import ShoppingCartCheckoutIcon from "@mui/icons-material/ShoppingCartCheckout";
import { toggleWishlist } from "../../redux/wishlistReducer";
import RandomProducts from "../../Components/RandomProducts/RandomProducts";
import { API_UPLOAD_URL } from "../../config/api";

const ProductImage = ({ src, fallback, skeletonClassName, alt, loading }) => {
  const [loaded, setLoaded] = useState(false);

  const handleImageNode = (node) => {
    if (node?.complete) setLoaded(true);
  };

  const handleError = (event) => {
    if (event.currentTarget.src !== fallback) event.currentTarget.src = fallback;
    setLoaded(true);
  };

  return (
    <>
      {!loaded && <div className={skeletonClassName} />}
      <img
        ref={handleImageNode}
        src={src || fallback}
        alt={alt}
        loading={loading}
        onLoad={() => setLoaded(true)}
        onError={handleError}
      />
    </>
  );
};

const RelatedProductArticles = ({ productId }) => {
  const { data: blogs, error } = useFetch("/blogs");
  if (error || !Array.isArray(blogs)) return null;

  const articles = blogs.filter((article) => (article.relatedProducts || []).some(
    (reference) => String(reference?._id ?? reference) === String(productId),
  )).slice(0, 3);
  if (!articles.length) return null;

  return (
    <section className="product-articles" aria-labelledby="product-articles-heading">
      <h2 id="product-articles-heading">Related articles</h2>
      <ul>
        {articles.map((article) => (
          <li key={article._id}>
            <Link to={"/blog/" + (article.slug || article._id)}>
              {article.coverImg && (
                <img src={article.coverImg} alt="" loading="lazy" onError={(event) => { event.currentTarget.hidden = true; }} />
              )}
              <span>{article.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

const Product = () => {
  const { id } = useParams();
  const { search } = useLocation();
  const dispatch = useDispatch();
  const [selectedImg, setSelectedImg] = useState(0);
  const [photoViewerOpen, setPhotoViewerOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [notice, setNotice] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);

  const { data, loading, error } = useFetch(`/products/${id}`);
  const wishlist = useSelector((state) => state.wishlist.products);

  const product = data;
  const sizes = Array.isArray(product?.sizes)
    ? product.sizes.filter((size) => size?.name && Number.isFinite(Number(size.price)))
    : [];
  const hasSizes = sizes.length > 0;

  useEffect(() => {
    setSelectedImg(0);
    setPhotoViewerOpen(false);
    setQuantity(1);
    const firstAvailableSize = sizes.find((size) => {
      const sizeStock = Number.isFinite(Number(size.stock)) ? Number(size.stock) : Number(product?.stock ?? 0);
      return sizeStock > 0;
    });
    setSelectedSize(firstAvailableSize || sizes[0] || null);
  }, [id, product?._id, product?.updatedAt]);

  useEffect(() => {
    if (!product || String(product._id) !== id) return;
    applyPageMeta({
      title: product.seoTitle || `${product.title} | Shivexa Lighting`,
      description: product.seoDescription || product.description?.slice(0, 320) || "Explore premium lighting from Shivexa Lighting.",
      keywords: product.seoKeywords || (product.categories || []).join(", "),
    });
  }, [id, product, search]);

  useEffect(() => {
    if (!product) return undefined;
    const schemaId = "shivexa-product-schema";
    document.getElementById(schemaId)?.remove();
    const script = document.createElement("script");
    script.id = schemaId;
    script.type = "application/ld+json";
    script.text = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.title,
      description: product.description || undefined,
      image: [product.img, product.img2, product.img3, product.img4].filter(Boolean).map((image) => typeof image === "string" ? image : image.url),
      offers: {
        "@type": "Offer",
        priceCurrency: "INR",
        price: selectedSize?.price || product.price,
        availability: Number(product.stock ?? 0) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      },
    });
    document.head.appendChild(script);
    return () => script.remove();
  }, [product, selectedSize]);

  if (loading)
    return <div className="product-skeleton">Loading product...</div>;
  if (error) return <p>Error loading product.</p>;
  if (!product) return <p>Product not found.</p>;

  const isInWishlist = wishlist.some((item) => item._id === product._id);
  const baseUrl = API_UPLOAD_URL;

  const getImageUrl = (imgField) => {
    if (!imgField) return "";
    if (typeof imgField === "string") return imgField;
    if (imgField.url) return baseUrl + imgField.url;
    return "";
  };

  const allImages = [
    getImageUrl(product.img),
    getImageUrl(product.img2),
    getImageUrl(product.img3),
    getImageUrl(product.img4),
  ].filter(Boolean);

  const images = allImages.length ? allImages : [getImageUrl(product.img)];
  const fallbackImage =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='400' viewBox='0 0 300 400'%3E%3Crect width='300' height='400' fill='%23f0f0f0'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='Arial' font-size='16' fill='%23999'%3ENo Image%3C/text%3E%3C/svg%3E";

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: product.title,
          text: "Check out this product",
          url,
        });
      } catch (err) {
        console.log("Share cancelled");
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        setNotice({ severity: "success", message: "Product link copied." });
      } catch {
        setNotice({ severity: "error", message: "Couldn’t copy the link. You can copy it from your address bar." });
      }
    }
  };

  const currentPrice = selectedSize ? selectedSize.price : product.price;
  const variantStock = selectedSize?.stock;
  const stockLimit = Number.isFinite(Number(variantStock))
    ? Number(variantStock)
    : Number(product.stock ?? 0);
  const isOutOfStock = stockLimit === 0;

  const selectSize = (size) => {
    setSelectedSize(size);
    const nextStock = Number.isFinite(Number(size.stock)) ? Number(size.stock) : Number(product.stock ?? 0);
    setQuantity((previous) => Math.max(1, Math.min(previous, nextStock || 1)));
  };

  const handleAddToCart = () => {
    if (isOutOfStock) {
      setNotice({ severity: "warning", message: "This product is out of stock." });
      return;
    }
    if (hasSizes && !selectedSize) {
      setNotice({ severity: "info", message: "Select a size before adding the product to your cart." });
      return;
    }
    dispatch(
      addToCart({
        _id: product._id,
        title: product.title,
        price: currentPrice,
        img: getImageUrl(product.img),
        quantity,
        size: selectedSize ? selectedSize.name : null,
        stock: stockLimit,
      }),
    );
  };

  const description = product.description?.trim();

  return (
    <>
      <div className="product">
        <div className="left">
          {images.length > 1 && <div className="images">
            {images.map((img, index) => (
              <button
                key={img + index}
                type="button"
                className="thumbnail-wrapper"
                aria-label={"View product image " + (index + 1)}
                aria-pressed={selectedImg === index}
                onClick={() => setSelectedImg(index)}
              >
                <ProductImage
                  key={img}
                  src={img}
                  fallback={fallbackImage}
                  skeletonClassName="thumbnail-skeleton"
                  alt=""
                  loading="lazy"
                />
              </button>
            ))}
          </div>}
          <div className="mainImg">
            <ProductImage
              key={images[selectedImg] || fallbackImage}
              src={images[selectedImg]}
              fallback={fallbackImage}
              skeletonClassName="main-image-skeleton"
              alt={product.title}
              loading="eager"
            />
            {images[selectedImg] && (
              <button
                className="product-photo-open"
                type="button"
                aria-haspopup="dialog"
                onClick={() => setPhotoViewerOpen(true)}
              >
                <span><FiZoomIn aria-hidden="true" /> Zoom photo</span>
              </button>
            )}
          </div>
        </div>

        <div className="right">
          <h1>{product.title}</h1>
          <div className="price">
            {product.oldPrice && (
              <span className="oldPrice">₹{product.oldPrice}</span>
            )}
            <span className="currentPrice">₹{currentPrice}/-</span>
            {product.oldPrice && (
              <span className="discount">
                {Math.round(
                  ((product.oldPrice - currentPrice) / product.oldPrice) * 100,
                )}
                % OFF
              </span>
            )}
          </div>
          {description && <p>{description}</p>}

          {hasSizes && (
            <div className="size-selector">
              <span className="size-label">Select Size: <strong>{selectedSize?.name}</strong></span>
              <div className="size-options">
                {sizes.map((size, idx) => {
                  const sizeStock = Number.isFinite(Number(size.stock)) ? Number(size.stock) : Number(product.stock ?? 0);
                  const unavailable = sizeStock === 0;
                  return (
                  <button
                    key={idx}
                    type="button"
                    disabled={unavailable}
                    className={`size-btn ${selectedSize?.name === size.name ? "active" : ""} ${unavailable ? "unavailable" : ""}`}
                    onClick={() => selectSize(size)}
                  >
                    <span>{size.name}</span><small>₹{Number(size.price).toLocaleString("en-IN")}</small>
                  </button>
                  );
                })}
              </div>
              {selectedSize && <p className={`variant-stock ${isOutOfStock ? "out" : ""}`}>{isOutOfStock ? `${selectedSize.name} is out of stock` : `${stockLimit} available in ${selectedSize.name}`}</p>}
            </div>
          )}

          <div className="quantity">
            <button
              onClick={() => setQuantity((prev) => (prev === 1 ? 1 : prev - 1))}
              disabled={isOutOfStock}
            >
              -
            </button>
            <span>{quantity}</span>
            <button
              onClick={() => setQuantity((prev) => (stockLimit > 0 ? Math.min(prev + 1, stockLimit) : prev))}
              disabled={isOutOfStock || quantity >= stockLimit}
            >
              +
            </button>
            {isOutOfStock && (
              <div className="stock-warning out">
                ❌ Out of Stock
              </div>
            )}
            {!isOutOfStock && stockLimit > 0 && stockLimit <= 5 && (
              <div className="stock-warning">
                ⚡ Only {stockLimit} left – order soon!
              </div>
            )}
            {!isOutOfStock && quantity >= stockLimit && stockLimit > 0 && (
              <div className="stock-warning">
                ℹ️ Max quantity reached ({stockLimit} in stock)
              </div>
            )}
          </div>

          <div className="actions">
            <button
              className={`wishlist ${isInWishlist ? "active" : ""}`}
              onClick={() =>
                dispatch(
                  toggleWishlist({
                    _id: product._id,
                    description: product.description || "",
                    title: product.title,
                    price: currentPrice,
                    img: getImageUrl(product.img),
                    size: selectedSize ? selectedSize.name : null,
                  }),
                )
              }
            >
              <FavoriteBorderIcon />
            </button>
            <button className={`add ${isOutOfStock ? "disabled" : ""}`} onClick={handleAddToCart} disabled={isOutOfStock}>
              <ShoppingCartCheckoutIcon /> {isOutOfStock ? "Out of Stock" : "Add to Cart"}
            </button>
            <button className="shareBtn" onClick={handleShare} title="Share">
              <ShareIcon />
            </button>
          </div>

          <div className="links">
            <div className="item">🚚 Free shipping</div>
            <div className="item">📦 Delivery in 3–5 days</div>
            <div className="item">↩ 7-day return policy</div>
          </div>
          <p className="delivery-note">
            Delivery is available in New Delhi only. For other locations, please <Link to="/contact">contact us</Link>.
          </p>
        </div>
      </div>
      {photoViewerOpen && images[selectedImg] && (
        <ProductPhotoViewer
          images={images}
          initialIndex={selectedImg}
          title={product.title}
          fallback={fallbackImage}
          onClose={() => setPhotoViewerOpen(false)}
        />
      )}
      {notice && <Snackbar open autoHideDuration={5000} anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        onClose={(_, reason) => { if (reason !== "clickaway") setNotice(null); }}>
        <Alert variant="filled" severity={notice.severity} onClose={() => setNotice(null)}>{notice.message}</Alert>
      </Snackbar>}
      <RelatedProductArticles productId={product._id} />
      <RandomProducts count={8} currentProductId={product._id} selectedProducts={product.recommendedProducts} />
    </>
  );
};

export default Product;
