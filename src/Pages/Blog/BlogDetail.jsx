import React, { useEffect } from "react";
import Newsletter from '../../Components/Contact/Contact';
import { useParams, useOutletContext, Link } from "react-router-dom";
import useFetch from "../../Hooks/useFetch";
import { FiArrowUpRight, FiImage } from "react-icons/fi";
import "./Blog.scss";

const formatBrandName = (value) => String(value || "Shivexa Lighting Editorial")
  .replace(/\bShivExa(?:\s+Lights|\s+Lighting)?\b/g, "Shivexa Lighting")
  .replace(/\bShiv Exa(?:\s+Lights|\s+Lighting)?\b/g, "Shivexa Lighting")
  .replace(/\bShiv exa(?:\s+Lights|\s+Lighting)?\b/g, "Shivexa Lighting");

const BlogDetail = () => {
  const { id } = useParams();
  const settings = useOutletContext();
const { data: blog, loading, error } = useFetch(`/blogs/${id}`);

useEffect(() => {
  if (!blog?.title) return;

  const seoTitle = blog.seoTitle?.trim() || blog.title;

  const fallbackDescription =
    blog.excerpt ||
    blog.content?.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() ||
    blog.title;

  const seoDescription = (
    blog.seoDescription?.trim() || fallbackDescription
  ).slice(0, 160);

  document.title = seoTitle;

  const updateMeta = (selector, attribute, key, value) => {
    let element = document.head.querySelector(selector);

    if (!element) {
      element = document.createElement("meta");
      element.setAttribute(attribute, key);
      document.head.appendChild(element);
    }

    element.setAttribute("content", value);
  };

  updateMeta(
    'meta[name="description"]',
    "name",
    "description",
    seoDescription
  );

  updateMeta(
    'meta[property="og:title"]',
    "property",
    "og:title",
    seoTitle
  );

  updateMeta(
    'meta[property="og:description"]',
    "property",
    "og:description",
    seoDescription
  );

  updateMeta(
    'meta[name="twitter:title"]',
    "name",
    "twitter:title",
    seoTitle
  );

  updateMeta(
    'meta[name="twitter:description"]',
    "name",
    "twitter:description",
    seoDescription
  );
}, [blog]);

  if (loading) return <div className="blog-loading">Loading article...</div>;

  if (error || !blog?.title) return <p className="blog-loading">This article is unavailable.</p>;
  const article = blog;
  const products = (article.relatedProducts || []).filter(product => product?.title);
  const latest = article.latestBlogs || [];
  const hasSidebar = products.length > 0 || latest.length > 0;
  return (
    <>
    <div className="blog-detail-page">
      <div className={`detail-container ${hasSidebar ? "with-sidebar" : ""}`}>
        <article>
        <header className="article-header">
          {article.tags?.[0] && <span className="detail-tag">{article.tags[0]}</span>}
          <h1>{article.title}</h1>
          <div className="article-meta">
            <span>By {formatBrandName(article.author)}</span>
            <span>•</span>
            <span>{new Date(article.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</span>
          </div>
        </header>

        {article.coverImg && (
          <div className="detail-cover">
            <img src={article.coverImg} alt={article.title} />
          </div>
        )}

        <div className="article-body">
          {article.content?.split("\n\n").map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
        </article>
        {hasSidebar && <aside className="article-sidebar">
          {latest.length > 0 && <section><header><h2>Latest articles</h2><Link to="/blogs">View all</Link></header>
            {latest.map(post => <Link key={post._id} className="article-side-row" to={`/blog/${post.slug || post._id}`}>
              {post.coverImg && <img loading="lazy" alt="" src={post.coverImg} />}
              <span><strong>{post.title}</strong><small>{new Date(post.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</small></span>
            </Link>)}
          </section>}
          {products.length > 0 && <section><header><h2>Related products</h2></header>
            {products.map(product => {
              const prices = (product.sizes || []).map(size => size.price).filter(Number.isFinite);
              const price = prices.length ? Math.min(...prices) : product.price;
              return <Link className="article-side-row journal-product" key={product._id} to={`/product/${product._id}`}>
                <span className="journal-product-photo" aria-hidden="true"><FiImage />
                  {product.img && <img key={product.img} loading="lazy" alt="" src={product.img}
                    onError={event => { event.currentTarget.hidden = true; }} />}</span>
                <span><strong>{product.title}</strong>{Number.isFinite(price) && <small>{prices.length ? "From " : ""}₹{price.toLocaleString("en-IN")}</small>}</span><FiArrowUpRight aria-hidden="true" />
              </Link>;
            })}
          </section>}
        </aside>}
      </div>
    </div>
    {settings?.showNewsletter !== false && <Newsletter />}
    </>
  );
};

export default BlogDetail;