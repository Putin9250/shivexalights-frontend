import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import useFetch from "../../Hooks/useFetch";
import "./Blog.scss";

const formatBrandName = (value) => String(value || "Shivexa Lighting Team")
  .replace(/\bShivExa(?:\s+Lights|\s+Lighting)?\b/g, "Shivexa Lighting")
  .replace(/\bShiv Exa(?:\s+Lights|\s+Lighting)?\b/g, "Shivexa Lighting")
  .replace(/\bShiv exa(?:\s+Lights|\s+Lighting)?\b/g, "Shivexa Lighting");

const Blog = () => {
  const { data: blogs, loading, error } = useFetch("/blogs");

  const [draftQuery, setDraftQuery] = useState("");
  const [query, setQuery] = useState("");
  const displayBlogs = Array.isArray(blogs) ? blogs : [];
  const filteredBlogs = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return displayBlogs;
    return displayBlogs.filter(article =>
      [article.title, article.excerpt, article.author, ...(article.tags || [])]
        .some(value => String(value || "").toLocaleLowerCase().includes(term))
    );
  }, [displayBlogs, query]);

  return (
    <div className="blog-page">
      <div className="blog-hero">
        <span className="eyebrow">Shivexa Lighting Editorial</span>
        <h1>Illumination Insights & Stories</h1>
        <p>Discover expert guidance, interior styling tips, and the latest trends in luxury lighting.</p>
        {!loading && !error && displayBlogs.length > 0 && (
          <form className="blog-search" role="search" aria-label="Blog search" onSubmit={event => {
            event.preventDefault();
            setQuery(draftQuery.trim());
          }}>
            <input
              type="search"
              aria-label="Search articles"
              placeholder="Search articles"
              value={draftQuery}
              onChange={event => {
                const value = event.target.value;
                setDraftQuery(value);
                if (!value) setQuery("");
              }}
            />
            <button type="submit">Search</button>
          </form>
        )}
      </div>

      <div className="blog-container">
        {loading && <div className="blog-loading">Loading articles...</div>}
        {error && <div className="blog-error">Unable to load stories.</div>}

        {!loading && !error && !displayBlogs.length && <p>No articles published yet.</p>}
        {!loading && !error && displayBlogs.length > 0 && !filteredBlogs.length && <p className="blog-no-results">No articles match “{query}”. Try another search.</p>}
        <div className="blog-grid">
          {filteredBlogs.map((article) => (
            <article key={article._id} className="blog-card">
              <div className="card-image">
                <Link to={`/blog/${article.slug || article._id}`} className="read-more">
                <img
                  src={article.coverImg || "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=800"}
                  alt={article.title}
                  loading="lazy"
                />
                </Link>
                {article.tags?.[0] && <span className="card-tag">{article.tags[0]}</span>}
              </div>
              <div className="card-content">
                <div className="card-meta">
                  <span>{new Date(article.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                  <span>•</span>
                  <span>{formatBrandName(article.author)}</span>
                </div>
                <Link to={`/blog/${article.slug || article._id}`} className="read-more">
                <h2>{article.title}</h2></Link>
                <p>{article.excerpt}</p>
                <Link to={`/blog/${article.slug || article._id}`} className="read-more">
                  Read Article
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Blog;
