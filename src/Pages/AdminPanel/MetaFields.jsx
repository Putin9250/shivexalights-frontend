import React from "react";

export const metaFields = [
  ["seoTitle", "Meta title", 120],
  ["seoDescription", "Meta description", 320],
  ["seoKeywords", "Meta keywords", 500],
];

export default function MetaFields({ value, onChange, title = "Search appearance", fallback }) {
  const input = (key, maxLength) => ({
    value: value[key] || "",
    maxLength,
    onChange: (event) => onChange({ ...value, [key]: event.target.value }),
  });
  return <section className="form-section admin-meta-fields">
    <h3>{title}</h3>
    <p className="form-hint">Leave fields blank to use the default metadata.</p>
    {metaFields.map(([key, label, maxLength]) => (
      <label key={key}>{label}
        {key === "seoDescription" ? <textarea rows={3} {...input(key, maxLength)} /> : <input {...input(key, maxLength)} />}
        <small>{(value[key] || "").length}/{maxLength}</small>
      </label>
    ))}
    <div className="admin-search-preview">
      <small>Search preview</small>
      <strong>{value.seoTitle || fallback?.title || "Shivexa Lighting"}</strong>
      <span>{value.seoDescription || fallback?.description || "Explore premium lighting from Shivexa Lighting."}</span>
    </div>
  </section>;
}
