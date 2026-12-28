import React, { useId, useState } from "react";
import "./GenlockeSetup.css";

// Collapse only the presentation, never unmount forms or wheels.
export default function GenlockeSection({ id, title, defaultOpen = false, style, children }) {
  const contentId = useId();
  const storageKey = "genlocke-ui-section-v1:" + id;
  const [open, setOpen] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === "true" || saved === "false") return saved === "true";
    } catch { /* Storage is optional. */ }
    return defaultOpen;
  });

  function toggle() {
    const next = !open;
    setOpen(next);
    try {
      localStorage.setItem(storageKey, String(next));
    } catch { /* The section still works without storage. */ }
  }

  return (
    <section style={{ ...style, padding: 0, minWidth: 0 }}>
      <h2 className="genlocke-section-heading">
        <button type="button" className="genlocke-section-toggle"
          aria-expanded={open} aria-controls={contentId} onClick={toggle}>
          <span>{title}</span>
          <span className="genlocke-section-chevron" aria-hidden="true" />
        </button>
      </h2>
      <div id={contentId} className="genlocke-section-content" hidden={!open}>
        {children}
      </div>
    </section>
  );
}
