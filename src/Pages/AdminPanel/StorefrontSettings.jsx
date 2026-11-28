import React, { useEffect, useState } from "react";
import makeRequest from "../../makeRequest";
import MetaFields, { metaFields } from "./MetaFields";
import { contactDefaults } from "../../config/storeContact";

const copyFields = [
  { key: "announcement", label: "Announcement text", limit: 180 },
  { key: "heroTitle", label: "Hero headline", limit: 100 },
  { key: "heroSubtitle", label: "Hero subtitle", limit: 280 },
  { key: "heroImage", label: "Desktop hero image URL · slide 1", limit: 2048 },
  { key: "heroMobileImage", label: "Phone hero image URL · slide 1", limit: 2048 },
  { key: "heroMobileImage2", label: "Phone hero image URL · slide 2", limit: 2048 },
  { key: "heroMobileImage3", label: "Phone hero image URL · slide 3", limit: 2048 },
];
const contactFields = [
  ["contactPhone", "Public phone", 24],
  ["contactWhatsApp", "WhatsApp number", 24],
  ["contactEmail", "Public email", 254],
  ["contactAddress", "Studio address", 300],
  ["contactMapUrl", "Google Maps link", 2048],
  ["contactMapEmbed", "Google Maps embed URL", 2048],
];
const visibilityFields = [
  ["showAnnouncement", "Announcement bar"],
  ["showFeatured", "Featured products"],
  ["showTrending", "Trending products"],
  ["showTestimonials", "Testimonials"],
  ["showNewsletter", "Newsletter signup"],
];
const defaults = Object.fromEntries([
  ...metaFields.map(([key]) => [key, ""]),
  ...copyFields.map(({ key }) => [key, ""]),
  ...contactFields.map(([key]) => [key, ""]),
  ...visibilityFields.map(([key]) => [key, true]),
]);

export default function StorefrontSettings({ seo = false }) {
  const [draft, setDraft] = useState(defaults);
  const [accessKey, setAccessKey] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [categories, setCategories] = useState([]);
  const [categoryError, setCategoryError] = useState("");
  const [categorySearch, setCategorySearch] = useState("");
  const [selection, setSelection] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    makeRequest.get("/storefront-settings", { signal: controller.signal })
      .then(({ data }) => {
        setDraft({ ...defaults, ...data });
        setSelection(Array.isArray(data.filterCategories) ? data.filterCategories : null);
        setLoaded(true);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setMessage(error.response?.status === 404
          ? "The connected backend is missing the settings API. Start the updated Express server and try again."
          : error.response?.data?.error || "Could not reach the settings API. Check that Express is running.");
      });
    return () => controller.abort();
  }, [loadAttempt]);

  useEffect(() => {
    if (seo) return;
    const controller = new AbortController();
    async function loadCategories() {
      try {
        const found = new Set();
        let page = 1;
        let totalPages = 1;
        do {
          const { data } = await makeRequest.get(`/products?limit=100&page=${page}`, { signal: controller.signal });
          (data.products || []).forEach((product) => (product.categories || []).forEach((category) => {
            if (typeof category === "string" && category.trim()) found.add(category.trim());
          }));
          totalPages = data.totalPages || 1;
          page += 1;
        } while (page <= totalPages);
        setCategories([...found].sort((a, b) => a.localeCompare(b)));
      } catch {
        if (!controller.signal.aborted) setCategoryError("Could not load product categories. Refresh to try again.");
      }
    }
    loadCategories();
    return () => controller.abort();
  }, [seo]);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const keys = seo ? metaFields.map(([key]) => key) :
        [...copyFields.map(({ key }) => key), ...visibilityFields.map(([key]) => key),
          ...contactFields.map(([key]) => key)];
      const payload = Object.fromEntries(keys.map((key) => [key, draft[key]]));
      if (!seo && selection !== null) payload.filterCategories = selection;
      const { data } = await makeRequest.put("/storefront-settings", payload, {
        headers: { Authorization: `Bearer ${accessKey.trim()}` },
      });
      setDraft({ ...defaults, ...data });
      setSelection(Array.isArray(data.filterCategories) ? data.filterCategories : null);
      setAccessKey("");
      setMessage("Storefront settings saved.");
    } catch (error) {
      setMessage(error.response?.data?.error || "Could not save storefront settings.");
    } finally {
      setSaving(false);
    }
  }

  if (!loaded) {
    return <div className="admin-settings-card">
      <p role="status">{message || "Loading storefront settings…"}</p>
      {message && <button className="btn-secondary" onClick={() => {
        setMessage("");
        setLoadAttempt((attempt) => attempt + 1);
      }}>Try again</button>}
    </div>;
  }

  return <form className="admin-settings" onSubmit={save}>
    {seo ? <div className="admin-settings-card admin-settings-save">
      <MetaFields value={draft} onChange={setDraft} title="Homepage metadata" fallback={{
        title: "Shivexa Lighting – Premium Lighting in Delhi",
        description: "Shivexa Lighting offers premium chandeliers, hanging lights, LED mirror lights, wall lights, and decorative lighting in Delhi.",
      }} />
    </div> : <>
    <section className="admin-settings-card">
      <h3>Announcement and homepage hero</h3>
      <p>Phone images are used below 768px. Use HTTPS image links and leave a field blank to use the default.</p>
      {copyFields.map(({ key, label, limit }) => <label key={key}>
        {label}
        <input maxLength={limit} value={draft[key]} onChange={(event) =>
          setDraft({ ...draft, [key]: event.target.value })} />
      </label>)}
    </section>
    <section className="admin-settings-card">
      <h3>Contact details</h3>
      <p>Published in the footer, Contact page, and Locate Us section. Include the country code for phone and WhatsApp.</p>
      {contactFields.map(([key, label, limit]) => <label key={key}>
        {label}
        <input maxLength={limit} value={draft[key]} placeholder={key === "contactMapEmbed" ? "https://www.google.com/maps/embed?…" : contactDefaults[key]}
          onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />
      </label>)}
    </section>
    <section className="admin-settings-card">
      <h3>Section visibility</h3>
      {visibilityFields.map(([key, label]) => <label className="admin-visibility" key={key}>
        <span>{label}</span>
        <input type="checkbox" checked={draft[key]} onChange={(event) =>
          setDraft({ ...draft, [key]: event.target.checked })} />
      </label>)}
    </section>
    <section className="admin-settings-card">
      <h3>Collection filter categories</h3>
      <p>Choose which categories customers see. Product categories and direct category links stay unchanged.</p>
      {categoryError && <p role="alert">{categoryError}</p>}
      <label>Search categories
        <input type="search" value={categorySearch} onChange={(event) => setCategorySearch(event.target.value)} />
      </label>
      <div className="category-selection-actions">
        <button type="button" className="btn-secondary" onClick={() => setSelection(categories)}>Select all</button>
        <button type="button" className="btn-secondary" onClick={() => setSelection([])}>Clear all</button>
      </div>
      <div className="category-selection-list">
        {[...new Set([...categories, ...(selection || [])])].filter((category) =>
          category.toLowerCase().includes(categorySearch.toLowerCase())).map((category) =>
          <label key={category} className="admin-visibility">
            <span>{category}</span>
            <input type="checkbox" checked={selection === null || selection.includes(category)}
              onChange={(event) => {
                const current = selection === null ? categories : selection;
                setSelection(event.target.checked ? [...current, category] : current.filter((item) => item !== category));
              }} />
          </label>)}
      </div>
      <p>{selection === null ? "All categories currently shown." : `${selection.length} categories selected.`}</p>
    </section>
    </>}
    <div className="admin-settings-card admin-settings-save">
      <label>Storefront settings key
        <input type="password" required value={accessKey} onChange={(event) => setAccessKey(event.target.value)} />
      </label>
      <button className="btn-primary" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
      {message && <p role="status">{message}</p>}
    </div>
  </form>;
}
