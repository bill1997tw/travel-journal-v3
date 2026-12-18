(function (global) {
  "use strict";

  const COLOR_COUNT = 6;

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function colorIndex(tag) {
    return [...String(tag || "")]
      .reduce((total, character) => total + character.codePointAt(0), 0) % COLOR_COUNT;
  }

  function render(tags, { removable = false, removeAttribute = "data-favorite-tag-remove" } = {}) {
    return (Array.isArray(tags) ? tags : []).map(tag => {
      const safeTag = escapeHtml(tag);
      const removeButton = removable
        ? `<button type="button" ${removeAttribute}="${safeTag}" aria-label="移除標籤 ${safeTag}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>`
        : "";
      return `<span class="favorite-tag favorite-tag-color-${colorIndex(tag)}">${safeTag}${removeButton}</span>`;
    }).join("");
  }

  global.VoyageTagChips = Object.freeze({ colorIndex, render });
})(typeof window === "undefined" ? globalThis : window);
