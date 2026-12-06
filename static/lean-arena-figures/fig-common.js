// Shared helpers for the F1-F8 figure pages. Load after embed-bridge.js, before figure scripts.
// Theme handling lives only in embed-bridge.js; this file does not touch data-theme or data-crt.
window.FigCommon = (() => {
  "use strict";

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Positions a tooltip element beside the pointer, keeping it inside the viewport.
  function showTip(tipEl, event, html) {
    tipEl.innerHTML = html;
    tipEl.style.display = "block";
    const pad = 14;
    const rect = tipEl.getBoundingClientRect();
    let x = event.clientX + pad;
    let y = event.clientY - rect.height / 2;
    if (x + rect.width > window.innerWidth - 10) {
      x = event.clientX - rect.width - pad;
    }
    if (y < 8) y = 8;
    if (y + rect.height > window.innerHeight - 8) {
      y = window.innerHeight - rect.height - 8;
    }
    tipEl.style.left = `${x}px`;
    tipEl.style.top = `${y}px`;
  }

  function hideTip(tipEl) {
    tipEl.style.display = "none";
  }

  // Replaces el's content with a styled error line. url is optional and only labels the message.
  function showLoadError(el, err, url) {
    const p = document.createElement("p");
    p.className = "fig-load-error";
    p.textContent = "Failed to load " + (url || "data") + ": " + err.message;
    el.replaceChildren(p);
  }

  const reducedMotion = Boolean(window.matchMedia) &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return { escapeHtml, showTip, hideTip, showLoadError, reducedMotion };
})();
