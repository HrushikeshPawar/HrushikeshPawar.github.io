// The only theme code in the figures. Load it in <head>, before the figure script.
// Embedded: mirror the parent page's data-theme / data-crt (figures are same-origin with the site).
// Standalone: start from the site's saved choice (localStorage keys 'theme' and 'crt', written by
// assets/js/site.js) and wire [data-theme-btn="dark|light"] and [data-crt-btn] controls.
// Figures that bake colours at draw time listen for the 'figthemechange' event on window.
(function () {
  'use strict';
  var root = document.documentElement;
  var parentRoot = null;
  try {
    if (window.self !== window.top) parentRoot = window.parent.document.documentElement;
  } catch (e) {}
  if (window.self !== window.top) root.classList.add('in-iframe');

  function syncControls(theme, crt) {
    var themeBtns = document.querySelectorAll('[data-theme-btn]');
    for (var i = 0; i < themeBtns.length; i++) {
      themeBtns[i].setAttribute('aria-pressed', String(themeBtns[i].getAttribute('data-theme-btn') === theme));
    }
    var crtBtns = document.querySelectorAll('[data-crt-btn]');
    for (var j = 0; j < crtBtns.length; j++) crtBtns[j].setAttribute('aria-pressed', String(crt));
  }

  function apply(theme, crt) {
    theme = theme === 'light' ? 'light' : 'dark';
    crt = crt === true;
    var changed = root.getAttribute('data-theme') !== theme || (root.getAttribute('data-crt') === 'on') !== crt;
    root.setAttribute('data-theme', theme);
    if (crt) root.setAttribute('data-crt', 'on');
    else root.removeAttribute('data-crt');
    syncControls(theme, crt);
    if (changed) window.dispatchEvent(new CustomEvent('figthemechange', { detail: { theme: theme, crt: crt } }));
  }

  function store(key, value) {
    try { localStorage.setItem(key, value); } catch (e) {}
  }

  function stored(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  if (parentRoot) {
    var mirror = function () {
      apply(parentRoot.getAttribute('data-theme'), parentRoot.getAttribute('data-crt') === 'on');
    };
    mirror();
    new MutationObserver(mirror).observe(parentRoot, { attributes: true, attributeFilter: ['data-theme', 'data-crt'] });
  } else {
    apply(stored('theme'), stored('crt') === 'on');
  }

  document.addEventListener('DOMContentLoaded', function () {
    syncControls(root.getAttribute('data-theme'), root.getAttribute('data-crt') === 'on');
    document.addEventListener('click', function (ev) {
      var btn = ev.target.closest && ev.target.closest('[data-theme-btn], [data-crt-btn]');
      if (!btn) return;
      var theme = root.getAttribute('data-theme');
      var crt = root.getAttribute('data-crt') === 'on';
      if (btn.hasAttribute('data-theme-btn')) theme = btn.getAttribute('data-theme-btn');
      else crt = !crt;
      apply(theme, crt);
      store('theme', theme);
      store('crt', crt ? 'on' : 'off');
    });
  });
})();
