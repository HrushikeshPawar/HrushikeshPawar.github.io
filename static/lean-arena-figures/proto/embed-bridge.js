(function () {
  'use strict';
  var root = document.documentElement;
  var inIframe = false;
  try {
    inIframe = window.self !== window.top;
  } catch (e) {
    inIframe = true;
  }
  if (inIframe) {
    root.classList.add('in-iframe');
  }

  function applyTheme(theme, crt) {
    if (theme === 'light') {
      root.setAttribute('data-theme', 'light');
    } else {
      root.setAttribute('data-theme', 'dark');
    }
    if (crt === 'on') {
      root.setAttribute('data-crt', 'on');
    } else {
      root.removeAttribute('data-crt');
    }
    // Sync any per-figure button states if present
    var darkBtn = document.getElementById('btn-dark');
    var lightBtn = document.getElementById('btn-light');
    if (darkBtn && lightBtn) {
      darkBtn.setAttribute('aria-pressed', theme !== 'light' ? 'true' : 'false');
      lightBtn.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
    }
    var crtToggle = document.getElementById('crt-toggle') || document.getElementById('btn-crt');
    if (crtToggle) {
      crtToggle.setAttribute('aria-pressed', crt === 'on' ? 'true' : 'false');
    }
  }

  window.addEventListener('message', function (ev) {
    var d = ev && ev.data;
    if (d && d.type === 'site-theme') {
      applyTheme(d.theme, d.crt);
    }
  });

  if (inIframe && window.parent) {
    try {
      window.parent.postMessage({ type: 'fig-ready' }, '*');
    } catch (e) {}
  }

  var params = new URLSearchParams(window.location.search);
  var figId = params.get('figId');
  var figNum = params.get('num');
  if (inIframe && figNum) {
    var titleEl = document.querySelector('h1.fig-title, .kicker');
    if (titleEl) {
      titleEl.textContent = titleEl.textContent.replace(/^F\d+\s*[·•]\s*/, figNum + ' · ');
    }
  }
  var lastHeight = 0;

  function sendHeight() {
    if (!inIframe || figId === null || !window.parent) return;
    var h = Math.max(
      document.body ? document.body.scrollHeight : 0,
      document.documentElement ? document.documentElement.scrollHeight : 0
    );
    if (h > 0 && Math.abs(h - lastHeight) > 1) {
      lastHeight = h;
      window.parent.postMessage({ type: 'fig-height', id: figId, height: Math.ceil(h) }, '*');
    }
  }

  if (inIframe && figId !== null) {
    if (typeof ResizeObserver !== 'undefined' && document.body) {
      var ro = new ResizeObserver(function () {
        sendHeight();
      });
      ro.observe(document.body);
    }
    window.addEventListener('load', function () {
      sendHeight();
      setTimeout(sendHeight, 150);
      setTimeout(sendHeight, 600);
    });
    if (document.readyState === 'complete' || document.readyState === 'interactive') {
      setTimeout(sendHeight, 50);
      setTimeout(sendHeight, 300);
    }
  }
})();
