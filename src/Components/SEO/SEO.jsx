import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { storeContact } from "../../config/storeContact";

import guides from "../../config/shoppingGuides.json";

const pageMeta = {
  ...Object.fromEntries(Object.entries(guides).map(([slug, guide]) => ["/" + slug, { title: guide.title + " | Shivexa Lighting", description: guide.description }])),
  "/": { title: "Shivexa Lighting – Premium Lighting in Delhi", description: "Shivexa Lighting offers premium chandeliers, hanging lights, LED mirror lights, wall lights, and decorative lighting in Delhi." },
  "/collection": { title: "Lighting Collection | Shivexa Lighting", description: "Explore chandeliers, hanging lights, ceiling lights, mirror lights, wall lights, and floor lamps." },
  "/products": { title: "Lighting Collection | Shivexa Lighting", description: "Explore chandeliers, hanging lights, ceiling lights, mirror lights, wall lights, and floor lamps." },
  "/about": { title: "About Shivexa Lighting", description: "Learn about Shivexa Lighting and our curated collection of decorative lighting." },
  "/contact": { title: "Contact Shivexa Lighting", description: "Contact Shivexa Lighting for product enquiries, support, and lighting assistance." },
  "/blogs": { title: "Lighting Journal | Shivexa Lighting", description: "Lighting inspiration, styling ideas, and guides from Shivexa Lighting." },
  "/order": { title: "My Orders | Shivexa Lighting", description: "Review your Shivexa Lighting orders." },
  "/checkout": { title: "Checkout | Shivexa Lighting", description: "Complete your Shivexa Lighting order securely." },
};

const setMeta = (selector, attribute, value) => {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = document.createElement("meta");
    const [name, key] = attribute;
    element.setAttribute(name, key);
    document.head.appendChild(element);
  }
  element.setAttribute("content", value);
};

export function applyPageMeta({ title, description, keywords }) {
  document.title = title;
  setMeta('meta[name="description"]', ["name", "description"], description);
  setMeta('meta[property="og:title"]', ["property", "og:title"], title);
  setMeta('meta[property="og:description"]', ["property", "og:description"], description);
  setMeta('meta[name="twitter:title"]', ["name", "twitter:title"], title);
  setMeta('meta[name="twitter:description"]', ["name", "twitter:description"], description);
  if (keywords !== undefined) setMeta('meta[name="keywords"]', ["name", "keywords"], keywords);
}

const SEO = ({ noIndex = false, settings }) => {
  const location = useLocation();
  const isHome = location.pathname === "/";
  const guideSlug = location.pathname.split("/").filter(Boolean).join("/");
  const publishedGuide = Object.hasOwn(guides, guideSlug) ? settings?.shoppingGuides?.[guideSlug] : null;
  const customTitle = isHome ? settings?.seoTitle : publishedGuide?.title && publishedGuide.title + " | Shivexa Lighting";
  const customDescription = isHome ? settings?.seoDescription : publishedGuide?.description;
  const customKeywords = isHome ? settings?.seoKeywords : "";
  const { contactEmail, contactPhone, contactAddress, contactMapUrl } = storeContact(settings);

  useLayoutEffect(() => {
    const isProduct = location.pathname.startsWith("/product/");
    const isProductsPage = location.pathname.startsWith("/products/");
    const isCollectionPage = location.pathname.startsWith("/collection/");
    const isBlog = location.pathname.startsWith("/blog/");
    const meta = pageMeta[location.pathname.replace(/\/+$/, "") || "/"] || (isCollectionPage
      ? pageMeta["/collection"]
      : isProductsPage
      ? pageMeta["/products"]
      : isProduct
      ? { title: "Product | Shivexa Lighting", description: "Explore premium lighting from Shivexa Lighting." }
      : isBlog
        ? { title: "Lighting Article | Shivexa Lighting", description: "Read the latest lighting inspiration from Shivexa Lighting." }
        : pageMeta["/"]);
    const siteUrl = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, "");
    const routePath = location.pathname.replace(/\/+$/, "") || "/";
    const canonicalUrl = `${siteUrl}${routePath}${location.search}`;
    const keywords = "Shivexa Lighting, chandeliers in Delhi, decorative lighting, hanging lights, LED mirror lights";

    applyPageMeta({
      title: noIndex ? "Shivexa Lighting Admin" : customTitle || meta.title,
      description: customDescription || meta.description,
      keywords: customKeywords || keywords,
    });
    setMeta('meta[property="og:url"]', ["property", "og:url"], canonicalUrl);
    setMeta('meta[name="twitter:card"]', ["name", "twitter:card"], "summary");
    setMeta('meta[name="robots"]', ["name", "robots"], noIndex ? "noindex, nofollow" : "index, follow");
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", canonicalUrl);
  }, [location.pathname, location.search, noIndex, customTitle, customDescription, customKeywords]);

  useLayoutEffect(() => {
    const siteUrl = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, "");
    const structuredDataId = "shivexa-local-business-schema";
    document.getElementById(structuredDataId)?.remove();
    if (!noIndex) {
      const structuredData = document.createElement("script");
      structuredData.id = structuredDataId;
      structuredData.type = "application/ld+json";
      structuredData.text = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "HomeAndConstructionBusiness",
        name: "Shivexa Lighting",
        url: siteUrl,
        logo: `${siteUrl}/shivexa-lighting-logo.png`,
        image: `${siteUrl}/shivexa-lighting-logo.png`,
        email: contactEmail,
        telephone: contactPhone,
        address: {
          "@type": "PostalAddress",
          streetAddress: contactAddress,
          addressCountry: "IN",
        },
        hasMap: contactMapUrl,
        description: "Premium chandeliers, hanging lights, LED mirror lights, wall lights, and decorative lighting in Delhi.",
      });
      document.head.appendChild(structuredData);
    }
  }, [noIndex, contactEmail, contactPhone, contactAddress, contactMapUrl]);

  return null;
};

export default SEO;
