import React, { useEffect, useState } from "react";
import makeRequest from "../../makeRequest";
import defaultGuides from "../../config/shoppingGuides.json";
import "./ShoppingGuideEditor.scss";

const linkPages = {
  "/contact": "Contact",
  "/order": "My orders",
  "/collection": "Collection",
  ...Object.fromEntries(Object.entries(defaultGuides).map(([slug, guide]) => ["/" + slug, guide.title])),
};

function makeDraft(guide) {
  return {
    ...guide,
    sections: guide.sections.map((section) => ({
      ...section,
      body: section.body ?? "",
      itemsText: (section.items ?? []).join("\n"),
    })),
  };
}

export default function ShoppingGuideEditor() {
  const [slug, setSlug] = useState("delivery");
  const [drafts, setDrafts] = useState(null);
  const [accessKey, setAccessKey] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);
  const draft = drafts?.[slug];

  useEffect(() => {
    const controller = new AbortController();
    makeRequest.get("/storefront-settings", { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setDrafts(Object.fromEntries(Object.entries(defaultGuides).map(([key, guide]) =>
          [key, makeDraft(data.shoppingGuides?.[key] ?? guide)])));
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus({ error: "Could not load the shopping guides. Check that the backend is running." });
      });
    return () => controller.abort();
  }, [attempt]);

  function updateDraft(update) {
    setDrafts((previous) => ({ ...previous, [slug]: { ...previous[slug], ...update } }));
    setStatus(null);
  }

  function updateSection(index, update) {
    updateDraft({
      sections: draft.sections.map((section, position) =>
        position === index ? { ...section, ...update } : section),
    });
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;

    const sections = draft.sections.map(({ title, body, itemsText, link }) => ({
      title,
      body,
      items: itemsText.split("\n").map((item) => item.trim()).filter(Boolean),
      ...(link?.to && { link }),
    }));
    if (sections.some((section) => !section.body.trim() && !section.items.length)) {
      setStatus({ error: "Every section needs a paragraph or a list item." });
      return;
    }
    if (sections.some(({ items }) => items.length > 10 || items.some((item) => item.length > 240))) {
      setStatus({ error: "Each section can have up to 10 list items with 240 characters per item." });
      return;
    }

    setSaving(true);
    setStatus(null);
    try {
      const { data } = await makeRequest.put("/storefront-settings", {
        shoppingGuides: { [slug]: { title: draft.title, description: draft.description, sections } },
      }, { headers: { Authorization: "Bearer " + accessKey.trim() } });
      const savedGuide = data.shoppingGuides?.[slug];
      if (!savedGuide) throw new Error("The connected backend does not support saving shopping guides yet.");
      setDrafts((previous) => ({ ...previous, [slug]: makeDraft(savedGuide) }));
      setAccessKey("");
      setStatus({ message: "Guide saved to the storefront." });
    } catch (error) {
      const detail = error.response?.data?.error;
      setStatus({ error: detail === "No settings were provided."
        ? "The connected backend does not support saving shopping guides yet."
        : detail || error.message || "Could not save the guide." });
    } finally {
      setSaving(false);
    }
  }

  if (!draft) return (
    <section className="admin-settings-card">
      <p role={status?.error ? "alert" : "status"}>{status?.error || "Loading shopping guides…"}</p>
      {status?.error && <button type="button" className="btn-secondary" onClick={() => {
        setStatus(null);
        setAttempt((previous) => previous + 1);
      }}>Try again</button>}
    </section>
  );

  return (
    <form className="admin-settings shopping-guide-editor" onSubmit={save}>
      <fieldset className="admin-settings-card" disabled={saving}>
        <label>Page
          <select value={slug} onChange={(event) => {
            setSlug(event.target.value);
            setStatus(null);
          }}>
            {Object.entries(defaultGuides).map(([key, guide]) => <option key={key} value={key}>{guide.title}</option>)}
          </select>
        </label>
        <a className="btn-secondary guide-editor-preview" href={"/" + slug} target="_blank" rel="noreferrer">
          Open storefront page
        </a>
        <label className="guide-editor-wide">Page title
          <input maxLength={120} required value={draft.title} onChange={(event) => updateDraft({ title: event.target.value })} />
        </label>
        <label className="guide-editor-wide">Introduction
          <textarea maxLength={320} required rows={3} value={draft.description}
            onChange={(event) => updateDraft({ description: event.target.value })} />
        </label>
      </fieldset>

      {draft.sections.map((section, index) => (
        <fieldset className="admin-settings-card" key={slug + index} disabled={saving}>
          <div className="guide-editor-section-heading guide-editor-wide">
            <h3>Section {index + 1}</h3>
            {draft.sections.length > 1 && <button type="button" className="btn-secondary"
              aria-label={"Remove section " + (index + 1)}
              onClick={() => updateDraft({ sections: draft.sections.filter((_, position) => position !== index) })}>
              Remove
            </button>}
          </div>
          <label className="guide-editor-wide">Heading
            <input maxLength={120} required value={section.title}
              onChange={(event) => updateSection(index, { title: event.target.value })} />
          </label>
          <label className="guide-editor-wide">Paragraph
            <textarea maxLength={1800} rows={4} value={section.body}
              onChange={(event) => updateSection(index, { body: event.target.value })} />
          </label>
          <label className="guide-editor-wide">List items (optional, one per line)
            <textarea maxLength={2409} rows={3} value={section.itemsText}
              onChange={(event) => updateSection(index, { itemsText: event.target.value })} />
          </label>
          <label>Link destination (optional)
            <select value={section.link?.to ?? ""} onChange={(event) => {
              const to = event.target.value;
              updateSection(index, { link: to ? { to, label: section.link?.label || linkPages[to] } : null });
            }}>
              <option value="">No link</option>
              {Object.entries(linkPages).map(([path, title]) => <option key={path} value={path}>{title}</option>)}
            </select>
          </label>
          {section.link?.to && <label>Link text
            <input maxLength={70} required value={section.link.label}
              onChange={(event) => updateSection(index, { link: { ...section.link, label: event.target.value } })} />
          </label>}
        </fieldset>
      ))}

      <fieldset className="admin-settings-card admin-settings-save" disabled={saving}>
        <button type="button" className="btn-secondary" disabled={draft.sections.length >= 8}
          onClick={() => updateDraft({ sections: [...draft.sections, { title: "", body: "", itemsText: "" }] })}>
          Add section
        </button>
        <label>Storefront settings key
          <input type="password" required autoComplete="off" value={accessKey}
            onChange={(event) => setAccessKey(event.target.value)} />
        </label>
        <button className="btn-primary" type="submit">{saving ? "Saving…" : "Save guide"}</button>
        {status && <p role={status.error ? "alert" : "status"}>{status.error || status.message}</p>}
      </fieldset>
    </form>
  );
}
