// Printable itinerary (print / save as PDF from the browser).
// Uses ONLY itinerary fields: trip title, location, dates, and each day's theme,
// description and items (time, title, text, address). Ledger, advances, repayment
// details, vouchers/tickets, media and every URL are left out, so the printout is
// safe to hand to friends who are not logged in.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.VoyageItineraryPrint = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const ROOT_ID = "voyage-print-root";
  const STYLE_ID = "voyage-print-style";

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  // Links (tickets, bookings, maps) never appear on paper.
  function stripLinks(text) {
    return String(text ?? "")
      .replace(/\b(?:https?:\/\/|www\.)\S+/giu, "")
      .replace(/[ \t]+\n/gu, "\n")
      .replace(/\n{3,}/gu, "\n\n")
      .trim();
  }

  function buildPrintableItinerary(trip, { printedAt = new Date() } = {}) {
    const source = trip || {};
    const days = Array.isArray(source.itinerary?.days) ? source.itinerary.days : [];
    const dates = source.dateRange || source.itinerary?.dates || source.date || "";
    const dayHtml = days.map((day, index) => {
      const items = Array.isArray(day?.items) ? day.items : [];
      const rows = items.map(item => {
        const text = stripLinks(item?.content);
        const address = stripLinks(item?.address);
        return `
          <tr>
            <td class="vp-time">${escapeHtml(item?.time || "")}</td>
            <td>
              <strong>${escapeHtml(stripLinks(item?.title) || "未命名行程")}</strong>
              ${text ? `<div class="vp-text">${escapeHtml(text).replaceAll("\n", "<br>")}</div>` : ""}
              ${address ? `<div class="vp-address">📍 ${escapeHtml(address)}</div>` : ""}
            </td>
          </tr>`;
      }).join("");
      return `
        <section class="vp-day">
          <h2>DAY ${escapeHtml(day?.dayNum || index + 1)}${day?.date ? `<span class="vp-date">${escapeHtml(day.date)}</span>` : ""}${day?.theme ? `　${escapeHtml(stripLinks(day.theme))}` : ""}</h2>
          ${day?.desc ? `<p class="vp-desc">${escapeHtml(stripLinks(day.desc))}</p>` : ""}
          ${rows ? `<table><tbody>${rows}</tbody></table>` : `<p class="vp-desc">這一天尚未安排行程。</p>`}
        </section>`;
    }).join("");
    const stamp = printedAt instanceof Date && !Number.isNaN(printedAt.getTime())
      ? printedAt.toLocaleDateString("zh-TW") : "";
    return `
      <article class="vp-sheet">
        <div class="vp-header">
          <h1>${escapeHtml(source.title || "旅程行程表")}</h1>
          <p>${[source.location, dates].filter(Boolean).map(escapeHtml).join("　")}</p>
        </div>
        ${dayHtml || '<p class="vp-desc">目前尚未安排行程。</p>'}
        <div class="vp-footer">悠遊小本本・行程表${stamp ? `・列印於 ${escapeHtml(stamp)}` : ""}</div>
      </article>`;
  }

  const PRINT_CSS = `
    #${ROOT_ID} { display: none; }
    @media print {
      @page { size: A4; margin: 14mm 12mm; }
      body.voyage-printing > *:not(#${ROOT_ID}) { display: none !important; }
      body.voyage-printing { background: #fff !important; }
      /* Must outrank the guest page rule body.guest-readonly-active > :not(#a):not(#b). */
      html body.voyage-printing > div#${ROOT_ID}#${ROOT_ID} { display: block !important; color: #1f1f1f; font: 11pt/1.55 "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif; }
      #${ROOT_ID} .vp-header { border-bottom: 2px solid #1f1f1f; margin-bottom: 10pt; padding-bottom: 6pt; }
      #${ROOT_ID} h1 { font-size: 20pt; margin: 0 0 2pt; }
      #${ROOT_ID} .vp-header p { margin: 0; color: #444; }
      #${ROOT_ID} .vp-day { break-inside: auto; margin: 0 0 12pt; }
      #${ROOT_ID} h2 { font-size: 13pt; margin: 0 0 4pt; padding: 3pt 6pt; background: #f1ede6; break-after: avoid; }
      #${ROOT_ID} .vp-date { font-weight: 400; margin-left: 8pt; font-size: 10pt; }
      #${ROOT_ID} .vp-desc { margin: 0 0 4pt; color: #444; break-after: avoid; }
      #${ROOT_ID} table { width: 100%; border-collapse: collapse; }
      #${ROOT_ID} tr { break-inside: avoid; }
      #${ROOT_ID} td { vertical-align: top; padding: 4pt 6pt; border-bottom: 1px solid #ddd; overflow-wrap: anywhere; }
      #${ROOT_ID} .vp-time { width: 52pt; white-space: nowrap; font-variant-numeric: tabular-nums; color: #333; }
      #${ROOT_ID} .vp-text, #${ROOT_ID} .vp-address { color: #444; font-size: 10pt; }
      #${ROOT_ID} .vp-footer { margin-top: 12pt; font-size: 9pt; color: #777; }
    }`;

  function ensureStyle(doc) {
    if (doc.getElementById(STYLE_ID)) return;
    const style = doc.createElement("style");
    style.id = STYLE_ID;
    style.textContent = PRINT_CSS;
    doc.head.append(style);
  }

  function preparePrint(trip, doc = document) {
    ensureStyle(doc);
    let rootEl = doc.getElementById(ROOT_ID);
    if (!rootEl) {
      rootEl = doc.createElement("div");
      rootEl.id = ROOT_ID;
      doc.body.append(rootEl);
    }
    rootEl.innerHTML = buildPrintableItinerary(trip);
    doc.body.classList.add("voyage-printing");
    return rootEl;
  }

  function cleanupPrint(doc = document) {
    doc.body.classList.remove("voyage-printing");
    doc.getElementById(ROOT_ID)?.remove();
  }

  function printItinerary(trip, win = window) {
    const doc = win.document;
    preparePrint(trip, doc);
    win.addEventListener("afterprint", () => cleanupPrint(doc), { once: true });
    win.print();
  }

  return { buildPrintableItinerary, preparePrint, cleanupPrint, printItinerary, stripLinks };
});
